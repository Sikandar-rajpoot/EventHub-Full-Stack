const { createHash, randomBytes } = require('node:crypto');
const mongoose = require('mongoose');
const { Booking, Event } = require('./models');
const { HttpError, seatsForTier, ticketTotal } = require('./validation');

const activeBookings = ['confirmed', 'checked-in'];
const eventFields = ['title', 'date', 'time', 'city', 'venue', 'image'];
const ownsEvent = (event, user) => user.role === 'admin' || String(event.organizer) === String(user._id);
const transaction = work => mongoose.connection.transaction(work, { writeConcern: { w: 'majority' } });

function serializeEvent(value) {
  const event = value.toObject ? value.toObject() : value;
  return { ...event, id: String(event._id), seatingMode: event.seatingMode ?? 'general' };
}

function serializeBooking(value, event) {
  const booking = value.toObject ? value.toObject() : value;
  const { requestId: _idempotencyKey, requestHash: _hash, eventSnapshot, ...result } = booking;
  return { ...result, id: String(booking._id), event: event ?? booking.event ?? eventSnapshot };
}

async function migrateInventory() {
  const ids = await Event.find({ ticketTypes: { $elemMatch: { quantityTotal: { $exists: false } } } }).distinct('_id');
  for (const id of ids) {
    await transaction(async session => {
      const event = await Event.findById(id).session(session);
      if (!event || event.ticketTypes.every(tier => tier.quantityTotal != null)) return;
      const bookings = await Booking.find({ event: id, status: { $in: activeBookings } }).select('tierId quantity').session(session).lean();
      for (const tier of event.ticketTypes) {
        if (tier.quantityTotal == null) {
          tier.quantityTotal = tier.quantityAvailable + bookings.reduce((sum, row) => sum + (row.tierId === tier.id ? row.quantity : 0), 0);
        }
      }
      event.capacity = event.ticketTypes.reduce((sum, tier) => sum + tier.quantityTotal, 0);
      await event.save({ session });
    });
  }
}

async function reserve(input, user) {
  const { eventId, tierId, quantity, paymentMethod, seatIds, requestId, attendee } = input;
  const requestHash = createHash('sha256').update(JSON.stringify(input)).digest('hex');
  return transaction(async session => {
    if (requestId) {
      const existing = await Booking.findOne({ user: user._id, requestId }).session(session);
      if (existing) {
        if (existing.requestHash !== requestHash) throw new HttpError(409, 'This booking reference was already used for a different request.');
        return { booking: serializeBooking(existing, existing.eventSnapshot), created: false };
      }
    }
    const event = await Event.findOne({ _id: eventId, status: 'published' }).session(session);
    if (!event) throw new HttpError(404, 'Event not found.');
    const tier = event.ticketTypes.find(item => item.id === tierId);
    if (!tier) throw new HttpError(400, 'Ticket category not found.');
    if (!tier.salesOpen || tier.quantityAvailable < quantity) throw new HttpError(409, 'Not enough tickets available in this category.');
    if (event.seatingMode === 'reserved') {
      const allowed = new Set(seatsForTier(event.ticketTypes, tierId));
      if (seatIds.length !== quantity || seatIds.some(id => !allowed.has(id))) throw new HttpError(400, 'Choose one numbered seat per ticket from this category.');
      if (seatIds.some(id => event.bookedSeats.includes(id))) throw new HttpError(409, 'A selected seat is already booked.');
    } else if (seatIds.length) {
      throw new HttpError(400, 'This event uses general admission.');
    }
    tier.quantityAvailable -= quantity;
    event.bookedSeats.push(...seatIds);
    await event.save({ session });
    const booking = new Booking({
      user: user._id, event: event._id, tierId, tierName: tier.name, quantity, seatIds, requestId,
      requestHash: requestId ? requestHash : undefined, attendee: attendee ?? { name: user.name, email: user.email },
      eventSnapshot: Object.fromEntries(eventFields.map(key => [key, event[key]])),
      unitPrice: tier.price, total: ticketTotal(tier.price, quantity),
      code: 'EH-' + randomBytes(16).toString('hex').toUpperCase(), paymentMethod,
      paymentStatus: paymentMethod === 'Reservation' ? 'unpaid' : 'simulated'
    });
    await booking.save({ session });
    return { booking: serializeBooking(booking, serializeEvent(event)), event: serializeEvent(event), created: true };
  });
}

async function cancel(id, user, administrator = false) {
  return transaction(async session => {
    const booking = await Booking.findOne({ _id: id, ...(administrator && user.role === 'admin' ? {} : { user: user._id }) }).session(session);
    if (!booking) throw new HttpError(404, 'Booking not found.');
    if (booking.status !== 'confirmed') throw new HttpError(409, 'Booking cannot be cancelled.');
    const event = await Event.findById(booking.event).session(session);
    const tier = event?.ticketTypes.find(item => item.id === booking.tierId);
    if (!tier || tier.quantityAvailable + booking.quantity > tier.quantityTotal) throw new HttpError(409, 'Inventory needs review before cancellation.');
    tier.quantityAvailable += booking.quantity;
    event.bookedSeats = event.bookedSeats.filter(id => !booking.seatIds.includes(id));
    booking.status = 'cancelled';
    await event.save({ session });
    await booking.save({ session });
    return serializeEvent(event);
  });
}

async function checkIn(code, user) {
  const booking = await Booking.findOne({ code }).lean();
  if (!booking) throw new HttpError(404, 'Ticket not found.');
  const event = await Event.findById(booking.event).lean();
  if (!event || !ownsEvent(event, user)) throw new HttpError(403, 'This ticket does not belong to your event.');
  const result = await Booking.findOneAndUpdate({ _id: booking._id, status: 'confirmed' }, {
    $set: { status: 'checked-in', checkedInAt: new Date() }
  }, { returnDocument: 'after' });
  if (!result) throw new HttpError(409, 'Ticket already checked in or cancelled.');
  return { event: serializeEvent(event), quantity: result.quantity };
}

module.exports = { activeBookings, cancel, checkIn, migrateInventory, ownsEvent, reserve, serializeBooking, serializeEvent, transaction };
