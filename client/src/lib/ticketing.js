export const BOOKING_LIMIT = 10;
export const SEATING_LIMIT = 240;
export const PAYMENT_METHODS = ['Demo Card', 'Demo Easypaisa', 'Demo JazzCash'];
export const isStaff = user => ['organizer', 'admin'].includes(user?.role);
export const holdsTickets = booking => ['confirmed', 'checked-in'].includes(booking.status);
export const money = amount => `PKR ${Number(amount ?? 0).toLocaleString('en-PK')}`;

export function dateLabel(value) {
  if (!value) return '';
  const date = new Date(`${value}T12:00:00`);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('en-PK', {
    month: 'short', day: 'numeric', year: 'numeric'
  });
}

export function localDateKey(date = new Date()) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map(part => String(part).padStart(2, '0')).join('-');
}

export function httpUrl(value) {
  try {
    return ['https:', 'http:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

export function inventory(event, bookings) {
  const occupied = new Map();
  for (const booking of bookings ?? []) {
    if (!holdsTickets(booking) || (booking.eventId ?? booking.event?.id ?? booking.event?._id ?? booking.event) !== event.id) continue;
    occupied.set(booking.tierId, (occupied.get(booking.tierId) ?? 0) + booking.quantity);
  }

  const tiers = event.ticketTypes.map(tier => {
    const booked = tier.quantityBooked ?? (bookings ? occupied.get(tier.id) ?? 0 : undefined);
    const total = tier.quantityTotal ?? (booked === undefined ? null : tier.quantityAvailable + booked);
    return { ...tier, booked: booked ?? (total === null ? null : total - tier.quantityAvailable), total };
  });
  return {
    tiers,
    available: tiers.reduce((sum, tier) => sum + tier.quantityAvailable, 0),
    booked: tiers.every(tier => tier.booked !== null) ? tiers.reduce((sum, tier) => sum + tier.booked, 0) : null,
    total: tiers.every(tier => tier.total !== null) ? tiers.reduce((sum, tier) => sum + tier.total, 0) : null
  };
}

export function seatMap(event, tierId) {
  const booked = new Set(event.bookedSeats ?? []);
  const seats = [];
  const columns = 8;
  let index = 0;
  for (const tier of event.ticketTypes) {
    for (let i = 0; i < tier.quantityTotal; i++, index++) {
      const row = Math.floor(index / columns);
      const rowName = (row >= 26 ? 'A' : '') + String.fromCharCode(65 + (row % 26));
      const id = rowName + (index % columns + 1);
      const state = booked.has(id) ? 'booked' : tier.id !== tierId || tier.salesOpen === false ? 'unavailable' : 'available';
      seats.push({ id, state, tierName: tier.name });
    }
  }
  return seats;
}
