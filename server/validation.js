const BOOKING_LIMIT = 10;
const SEATING_LIMIT = 240;
const PAYMENT_METHODS = ['Demo Card', 'Demo Easypaisa', 'Demo JazzCash'];
const isEmail = value => typeof value === 'string' && value.length <= 160 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const isId = value => typeof value === 'string' && /^[a-f\d]{24}$/i.test(value);
const validPassword = value => typeof value === 'string' && value.length >= 8 && Buffer.byteLength(value) <= 72;
const validTime = value => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
const clean = value => typeof value === 'string' ? value.trim() : '';
const hasControl = (value, multiline = false) => [...value].some(character => {
  const code = character.codePointAt(0);
  return (code < 32 && !(multiline && [9, 10, 13].includes(code))) || (code >= 127 && code <= 159);
});

function parseOrganizerApplication(body) {
  const organizationName = clean(body.organizationName);
  const city = clean(body.city);
  const phone = clean(body.phone);
  if (organizationName.length < 2 || organizationName.length > 120 || hasControl(organizationName)) {
    throw new HttpError(400, 'Enter an organisation name between 2 and 120 characters.');
  }
  if (city.length < 2 || city.length > 60 || hasControl(city)) throw new HttpError(400, 'Enter a valid city.');
  if (phone.length > 30 || !/^\+?[0-9][0-9 ().-]*$/.test(phone) || !/^\d{7,15}$/.test(phone.replace(/\D/g, ''))) {
    throw new HttpError(400, 'Enter a valid phone number with 7 to 15 digits.');
  }
  if (body.password !== body.confirmPassword) throw new HttpError(400, 'Passwords do not match.');
  return { organizationName, phone, city, organizerStatus: 'pending', organizerRequestedAt: new Date() };
}
const eventMediaPath = /^\/api\/media\/([a-f0-9]{24})\.webp$/;
const imageUrl = value => eventMediaPath.test(value) || webUrl(value);
function canonicalImage(value) {
  if (!webUrl(value)) return value;
  const { pathname } = new URL(value);
  return eventMediaPath.test(pathname) ? pathname : value;
}

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function webUrl(value) {
  try {
    return /^https?:$/.test(new URL(value).protocol);
  } catch {
    return false;
  }
}

function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function parseEvent(input) {
  const limits = { title: 140, description: 3000, category: 60, city: 60, venue: 160,
    organizerName: 100, image: 2000, address: 200, location: 2000, date: 10, time: 5, endTime: 5 };
  const result = Object.fromEntries(Object.keys(limits).map(key => [key, clean(input[key])]));
  const invalid = () => { throw new HttpError(400, 'Check event details, ticket prices and capacity.'); };
  if (Object.entries(limits).some(([key, limit]) => result[key].length > limit)) invalid();
  result.status = input.status ?? 'published';
  result.seatingMode = input.seatingMode ?? 'general';
  result.featured = input.featured === true;
  result.gallery = input.gallery ?? [];
  if (!['draft', 'published'].includes(result.status) || !['general', 'reserved'].includes(result.seatingMode)) invalid();
  if (result.title.length < 3 || (result.image && !imageUrl(result.image)) || (result.location && !webUrl(result.location))) invalid();
  if (!Array.isArray(result.gallery) || result.gallery.length > 6 || result.gallery.some(url => typeof url !== 'string' || url.length > 2000 || !imageUrl(url))) invalid();
  result.image = canonicalImage(result.image);
  result.gallery = result.gallery.map(canonicalImage);
  if (result.status === 'published' && (result.description.length < 8 || !result.category || !result.city || !result.venue || !result.date || !result.time)) invalid();
  if ((result.date && !validDate(result.date)) || (result.time && !validTime(result.time))
    || (result.endTime && (!validTime(result.endTime) || !result.time || result.endTime <= result.time))) invalid();
  if (!Array.isArray(input.ticketTypes) || !input.ticketTypes.length || input.ticketTypes.length > 12) invalid();
  result.ticketTypes = input.ticketTypes.map(tier => {
    const id = clean(tier?.id);
    const name = clean(tier?.name);
    const price = tier?.price;
    const quantity = tier?.quantityTotal ?? tier?.quantityAvailable;
    if (!/^[\w-]{1,40}$/.test(id) || !name || name.length > 80 || !Number.isFinite(price) || price < 0 || price > 1000000
      || !Number.isSafeInteger(quantity) || quantity < 0 || quantity > 100000) invalid();
    return { id, name, price: Math.round(price * 100) / 100, quantityAvailable: quantity, quantityTotal: quantity, salesOpen: tier.salesOpen !== false };
  });
  const total = result.ticketTypes.reduce((sum, tier) => sum + tier.quantityTotal, 0);
  if (new Set(result.ticketTypes.map(tier => tier.id)).size !== result.ticketTypes.length
    || (input.capacity !== undefined && input.capacity !== total)
    || (result.seatingMode === 'reserved' && total > SEATING_LIMIT)) invalid();
  result.capacity = total;
  return result;
}

function parseBooking(input) {
  const { eventId, tierId, quantity, paymentMethod = 'Reservation', seatIds = [], requestId, attendee } = input;
  if (!isId(eventId) || typeof tierId !== 'string' || !/^[\w-]{1,40}$/.test(tierId)
    || !Number.isInteger(quantity) || quantity < 1 || quantity > BOOKING_LIMIT
    || (paymentMethod !== 'Reservation' && !PAYMENT_METHODS.includes(paymentMethod))) throw new HttpError(400, 'Choose a valid ticket category and 1 to 10 tickets.');
  if (!Array.isArray(seatIds) || seatIds.length > BOOKING_LIMIT || new Set(seatIds).size !== seatIds.length
    || seatIds.some(id => typeof id !== 'string' || !/^[A-Z]{1,2}[1-8]$/.test(id))) throw new HttpError(400, 'Choose distinct numbered seats.');
  if (requestId !== undefined && (typeof requestId !== 'string' || !/^[a-z\d-]{16,64}$/i.test(requestId))) throw new HttpError(400, 'Invalid booking request reference.');
  const contact = attendee ? { name: clean(attendee.name), email: clean(attendee.email) } : null;
  if (contact && (contact.name.length < 2 || contact.name.length > 100 || !isEmail(contact.email))) throw new HttpError(400, 'Enter valid attendee details.');
  return { eventId, tierId, quantity, paymentMethod, seatIds: [...seatIds].sort(), requestId, attendee: contact };
}

function seatsForTier(tiers, tierId) {
  let offset = 0;
  for (const tier of tiers) {
    if (tier.id === tierId) return Array.from({ length: tier.quantityTotal }, (_, index) => {
      const seat = index + offset;
      const row = Math.floor(seat / 8);
      return (row >= 26 ? 'A' : '') + String.fromCharCode(65 + row % 26) + (seat % 8 + 1);
    });
    offset += tier.quantityTotal;
  }
  return [];
}

function parseContact(input) {
  const name = clean(input.name);
  const email = clean(input.email);
  const subject = clean(input.subject);
  const message = clean(input.message);
  if (name.length < 2 || name.length > 100) throw new HttpError(400, 'Enter a name between 2 and 100 characters.');
  if (!isEmail(email)) throw new HttpError(400, 'Enter a valid email address.');
  if (subject.length < 3 || subject.length > 120) throw new HttpError(400, 'Enter a subject between 3 and 120 characters.');
  if (message.length < 10 || message.length > 2000) throw new HttpError(400, 'Enter a message between 10 and 2,000 characters.');
  if (hasControl(name) || hasControl(email) || hasControl(subject) || hasControl(message, true)) {
    throw new HttpError(400, 'Remove unsupported control characters from your message details.');
  }
  return { name, email, subject, message };
}

const ticketTotal = (unitPrice, quantity) => Math.round(unitPrice * 100) * quantity / 100;
module.exports = { HttpError, isEmail, isId, validPassword, hasControl, parseOrganizerApplication, parseEvent, parseBooking, parseContact, seatsForTier, ticketTotal, eventMediaPath };
