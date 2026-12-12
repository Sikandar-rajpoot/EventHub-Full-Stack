const { test } = require('node:test');
const assert = require('node:assert/strict');
const { parseBooking, parseEvent, seatsForTier, ticketTotal, validPassword } = require('../validation');

test('calculates exact minor-unit ticket totals', () => {
  assert.equal(ticketTotal(19.99, 3), 59.97);
  assert.equal(ticketTotal(0.1, 3), 0.3);
});

test('validates bcrypt byte boundary without truncating passwords', () => {
  assert.equal(validPassword('é'.repeat(36)), true);
  assert.equal(validPassword('é'.repeat(37)), false);
});

test('rejects malformed date, capacity and duplicate ticket tiers', () => {
  const base = { title: 'Draft event', status: 'draft', ticketTypes: [{ id: 'vip', name: 'VIP', price: 20, quantityTotal: 2 }] };
  assert.equal(parseEvent(base).capacity, 2);
  assert.throws(() => parseEvent({ ...base, date: '2026-02-30' }), { status: 400 });
  assert.throws(() => parseEvent({ ...base, ticketTypes: [...base.ticketTypes, ...base.ticketTypes] }), { status: 400 });
  assert.throws(() => parseEvent({ ...base, capacity: 3 }), { status: 400 });
});

test('rejects duplicate seats and out-of-range quantities', () => {
  const base = { eventId: 'a'.repeat(24), tierId: 'vip', quantity: 2, paymentMethod: 'Demo Card' };
  assert.throws(() => parseBooking({ ...base, quantity: 11 }), { status: 400 });
  assert.throws(() => parseBooking({ ...base, seatIds: ['A1', 'A1'] }), { status: 400 });
  assert.deepEqual(parseBooking({ ...base, seatIds: ['B1', 'A8'] }).seatIds, ['A8', 'B1']);
});

test('maps stable consecutive seats across ticket categories', () => {
  assert.deepEqual(seatsForTier([{ id: 'general', quantityTotal: 7 }, { id: 'vip', quantityTotal: 2 }], 'vip'), ['A8', 'B1']);
});
