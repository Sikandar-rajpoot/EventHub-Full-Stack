import assert from 'node:assert/strict';
import test from 'node:test';
import { inventory, seatMap } from '../src/lib/ticketing.js';

test('legacy ticket inventory reconstructs capacity from remaining and active reservations', () => {
  const event = { id: 'concert', ticketTypes: [
    { id: 'general', quantityAvailable: 7 },
    { id: 'vip', quantityAvailable: 2 }
  ] };
  const bookings = [
    { eventId: 'concert', tierId: 'general', quantity: 2, status: 'confirmed' },
    { event: { _id: 'concert' }, tierId: 'general', quantity: 1, status: 'checked-in' },
    { eventId: 'concert', tierId: 'general', quantity: 4, status: 'cancelled' },
    { eventId: 'other-event', tierId: 'vip', quantity: 5, status: 'confirmed' }
  ];
  const { total, available, booked, tiers } = inventory(event, bookings);
  assert.deepEqual({ total, available, booked }, { total: 12, available: 9, booked: 3 });
  assert.deepEqual(tiers.map(tier => [tier.id, tier.total]), [['general', 10], ['vip', 2]]);
});

test('public API inventory exposes remaining tickets when it has no booking counts', () => {
  const { total, booked, available } = inventory({ id: 'concert', ticketTypes: [{ id: 'general', quantityAvailable: 7 }] });
  assert.deepEqual({ total, booked, available }, { total: null, booked: null, available: 7 });
});

test('numbered seats keep stable IDs across tiers and reflect booked and paused sales', () => {
  const event = { ticketTypes: [
    { id: 'general', name: 'General', quantityTotal: 8 },
    { id: 'vip', name: 'VIP', quantityTotal: 2 },
    { id: 'premium', name: 'Premium', quantityTotal: 2, salesOpen: false }
  ], bookedSeats: ['A1', 'B1'] };
  const general = seatMap(event, 'general');
  const vip = seatMap(event, 'vip');
  const premium = seatMap(event, 'premium');
  assert.deepEqual(general.slice(0, 2).map(seat => [seat.id, seat.state]), [['A1', 'booked'], ['A2', 'available']]);
  assert.deepEqual(vip.slice(8, 10).map(seat => [seat.id, seat.state]), [['B1', 'booked'], ['B2', 'available']]);
  assert.equal(general.find(seat => seat.id === 'B2').state, 'unavailable');
  assert.equal(premium.find(seat => seat.id === 'B3').state, 'unavailable');
  assert.equal(seatMap({ ...event, bookedSeats: ['B1'] }, 'general')[0].state, 'available');
});
