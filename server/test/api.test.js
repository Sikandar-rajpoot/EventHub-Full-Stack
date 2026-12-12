const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const { once } = require('node:events');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { WebSocket } = require('ws');
const { start } = require('../index');
const { User, Booking } = require('../models');
const { launchTestMongo } = require('./database');

const testOrigin = 'http://localhost:5173';
const makeSecret = () => randomBytes(24).toString('hex');
const configuration = process.env.MONGODB_TEST_URI || process.env.MONGO_TEST_BINARY;

test('EventHub HTTP and WebSocket system with a MongoDB replica set', {
  skip: !configuration && 'Set MONGODB_TEST_URI or MONGO_TEST_BINARY for integration tests.', timeout: 120000
}, async t => {
  const temporary = process.env.MONGO_TEST_BINARY ? await launchTestMongo(process.env.MONGO_TEST_BINARY) : null;
  const address = new URL(temporary?.uri || process.env.MONGODB_TEST_URI);
  const databaseName = 'eventhub_test_' + randomBytes(8).toString('hex');
  address.pathname = '/' + databaseName;
  const runtime = await start({ uri: address.href, host: '127.0.0.1', port: 0, origins: [testOrigin], secret: makeSecret(), seedData: async () => {} })
    .catch(async error => { await temporary?.close(); throw error; });
  const sockets = [];
  t.after(async () => {
    for (const socket of sockets) socket.terminate();
    try {
      if (mongoose.connection.db.databaseName === databaseName) await mongoose.connection.dropDatabase();
    } finally {
      try { await runtime.close(); } finally { await temporary?.close(); }
    }
  });
  const base = 'http://127.0.0.1:' + runtime.server.address().port;
  async function http(method, path, token, body) {
    const response = await fetch(base + '/api' + path, {
      method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(10000)
    });
    return { status: response.status, body: await response.json() };
  }
  const get = (path, token) => http('GET', path, token);
  const post = (path, token, body) => http('POST', path, token, body);
  const password = makeSecret();
  const login = async email => (await post('/auth/login', null, { email, password })).body.token;
  const fixture = title => ({ title, description: 'Reserved seating for the assessment.', category: 'Music', city: 'Lahore',
    venue: 'Test Hall', date: '2027-01-10', time: '18:00', endTime: '20:00', seatingMode: 'reserved',
    capacity: 4, ticketTypes: [{ id: 'general', name: 'General', price: 12.99, quantityTotal: 4 }] });
  let customer, customerId, other, organizer, admin, event, reference, bookingId, retryOrder;

  await t.test('signup, hashing, login, profile validation and authorization', async () => {
    assert.equal((await get('/health')).status, 200);
    assert.equal((await get('/me/bookings')).status, 401);
    const response = await post('/auth/register', null, { name: 'Customer One', email: 'one@example.test', password, role: 'admin' });
    assert.equal(response.status, 201);
    customerId = response.body.user.id;
    assert.equal(response.body.user.role, 'customer');
    const record = await User.findById(customerId).select('+passwordHash');
    assert.notEqual(record.passwordHash, password);
    assert.equal(await bcrypt.compare(password, record.passwordHash), true);
    assert.equal((await post('/auth/login', null, { email: record.email, password: makeSecret() })).status, 401);
    customer = await login(record.email);
    assert.ok(customer);
    assert.equal((await get('/admin/users', customer)).status, 403);
    assert.equal((await http('PATCH', '/me', customer, { phone: 'x'.repeat(31) })).status, 400);
    assert.equal((await post('/auth/register', null, { name: 'Other Customer', email: 'two@example.test', password })).status, 201);
    other = await login('two@example.test');
  });

  await t.test('admin-only activation, organiser ownership, draft/create/edit/delete and favourites', async () => {
    const hash = await bcrypt.hash(password, 8);
    await User.create({ name: 'Admin', email: 'admin@example.test', role: 'admin', passwordHash: hash });
    await User.create({ name: 'Organiser', email: 'org@example.test', role: 'organizer', passwordHash: hash });
    admin = await login('admin@example.test');
    organizer = await login('org@example.test');
    const activation = '/admin/users/' + customerId + '/activate-organizer';
    assert.equal((await post(activation, other)).status, 403);
    const created = await post('/organizer/events', organizer, { ...fixture('Reserved gig'), status: 'draft' });
    assert.equal(created.status, 201);
    event = created.body;
    assert.equal((await get('/events/' + event.id)).status, 404);
    assert.equal((await post('/organizer/events', other, fixture('Forbidden'))).status, 403);
    assert.equal((await http('PUT', '/organizer/events/' + event.id, organizer, { ...fixture('Reserved gig'), date: '2027-02-30' })).status, 400);
    const published = await http('PUT', '/organizer/events/' + event.id, organizer, fixture('Reserved gig published'));
    assert.equal(published.status, 200);
    assert.equal((await get('/events/' + event.id)).body.endTime, '20:00');
    assert.equal((await post('/me/favorites/' + event.id, customer)).body.includes(event.id), true);
    assert.equal((await post('/me/favorites/' + event.id, customer)).body.includes(event.id), false);
    const disposable = await post('/organizer/events', admin, fixture('Disposable event'));
    assert.equal((await http('DELETE', '/organizer/events/' + disposable.body.id, organizer)).status, 404);
    assert.equal((await http('DELETE', '/organizer/events/' + disposable.body.id, admin)).status, 200);
  });

  async function subscribe(payload) {
    const socket = new WebSocket(base.replace('http:', 'ws:') + '/ws', { origin: testOrigin });
    sockets.push(socket);
    const messages = [];
    socket.on('message', bytes => messages.push(JSON.parse(bytes)));
    await once(socket, 'open', { signal: AbortSignal.timeout(4000) });
    const response = Promise.race([
      once(socket, 'message', { signal: AbortSignal.timeout(5000) }).then(() => messages[0].type),
      once(socket, 'close', { signal: AbortSignal.timeout(5000) }).then(([code]) => code)
    ]);
    socket.send(JSON.stringify({ type: 'subscribe', ...payload }));
    return { socket, messages, result: await response };
  }
  function message(receiver, action) {
    return once(receiver.socket, 'message', { signal: AbortSignal.timeout(5000) })
      .then(([bytes]) => {
        const data = JSON.parse(bytes);
        assert.equal(data.action, action);
        assert.deepEqual(Object.keys(data).sort(), ['action', 'eventId', 'type']);
        assert.equal(data.eventId, event.id);
        return data.type;
      });
  }
  let publicClient, secondClient, staffClient, unrelatedStaff;
  await t.test('real WebSocket subscriptions enforce staff and event permissions', async () => {
    assert.equal((await subscribe({ staff: true, token: customer })).result, 1008);
    assert.equal((await subscribe({ eventId: 'a'.repeat(24) })).result, 1008);
    const otherHost = await User.create({ name: 'Other Host', email: 'otherhost@example.test', role: 'organizer', passwordHash: await bcrypt.hash(password, 8) });
    assert.ok(otherHost.id);
    unrelatedStaff = await subscribe({ staff: true, token: await login(otherHost.email) });
    publicClient = await subscribe({ eventId: event.id });
    secondClient = await subscribe({ eventId: event.id });
    staffClient = await subscribe({ staff: true, token: organizer });
    assert.deepEqual([publicClient, secondClient, staffClient, unrelatedStaff].map(client => client.result), Array(4).fill('subscribed'));
  });

  const order = (seatIds, requestId = makeSecret()) => ({
    eventId: event.id, tierId: 'general', quantity: seatIds.length, seatIds, paymentMethod: 'Demo Card',
    requestId, total: 0, attendee: { name: 'Named Guest', email: 'guest@example.test' }
  });
  await t.test('concurrent reservation permits one duplicate-seat request and broadcasts only committed changes', async () => {
    const updates = [message(publicClient, 'booked'), message(secondClient, 'booked'), message(staffClient, 'booked')];
    retryOrder = order(['A1', 'A2']);
    const responses = await Promise.all([post('/bookings', customer, retryOrder), post('/bookings', customer, order(['A1', 'A2']))]);
    assert.deepEqual(responses.map(row => row.status).sort(), [201, 409]);
    assert.deepEqual(await Promise.all(updates), ['event-changed', 'event-changed', 'staff-changed']);
    assert.equal(unrelatedStaff.messages.length, 1);
    const booking = responses.find(row => row.status === 201).body;
    bookingId = booking.id;
    reference = booking.code;
    assert.equal(booking.total, 25.98);
    assert.match(reference, /^EH-[A-F0-9]{32}$/);
    assert.deepEqual(booking.seatIds, ['A1', 'A2']);
    const winner = responses.findIndex(row => row.status === 201);
    if (winner === 0) assert.equal((await post('/bookings', customer, retryOrder)).body.id, bookingId);
    assert.equal(await Booking.countDocuments({ event: event.id }), 1);
    assert.equal((await get('/events/' + event.id)).body.ticketTypes[0].quantityAvailable, 2);
    assert.equal((await post('/bookings', other, order(['A2', 'A3']))).status, 409);
    assert.deepEqual((await get('/me/bookings', other)).body, []);
    assert.equal((await post('/bookings/' + bookingId + '/cancel', other)).status, 404);
    assert.equal((await http('DELETE', '/organizer/events/' + event.id, organizer)).status, 409);
  });
  await t.test('concurrent cancellation releases seats once and broadcasts the restored inventory', async () => {
    const updates = Promise.all([message(publicClient, 'cancelled'), message(staffClient, 'cancelled')]);
    const responses = await Promise.all([1, 2].map(() => post('/bookings/' + bookingId + '/cancel', customer)));
    assert.deepEqual(responses.map(row => row.status).sort(), [200, 409]);
    await updates;
    const updated = (await get('/events/' + event.id)).body;
    assert.equal(updated.ticketTypes[0].quantityAvailable, 4);
    assert.deepEqual(updated.bookedSeats, []);
  });
  await t.test('competing general-admission orders never exceed capacity', async () => {
    const response = await post('/organizer/events', organizer, { ...fixture('Capacity test'), seatingMode: 'general' });
    assert.equal(response.status, 201);
    const eventId = response.body.id;
    const orders = await Promise.all([customer, other].map(token => post('/bookings', token, {
      eventId, tierId: 'general', quantity: 3, paymentMethod: 'Demo Card', requestId: makeSecret()
    })));
    assert.deepEqual(orders.map(result => result.status).sort(), [201, 409]);
    assert.equal((await get('/events/' + eventId)).body.ticketTypes[0].quantityAvailable, 1);
  });
  await t.test('idempotent booking, invalid QR, atomic check-in and customer-to-organiser activation', async () => {
    const request = order(['A1']);
    const responses = await Promise.all([1, 2].map(() => post('/bookings', customer, request)));
    assert.deepEqual(responses.map(row => row.status).sort(), [200, 201]);
    assert.equal(responses[0].body.id, responses[1].body.id);
    assert.equal((await post('/organizer/checkin', organizer, { code: 'invalid' })).status, 400);
    assert.equal((await post('/organizer/checkin', organizer, { code: reference })).status, 409);
    const code = responses[0].body.code;
    const checks = await Promise.all([1, 2].map(() => post('/organizer/checkin', organizer, { code })));
    assert.deepEqual(checks.map(row => row.status).sort(), [200, 409]);
    assert.equal((await post('/bookings/' + responses[0].body.id + '/cancel', customer)).status, 409);
    assert.equal((await post('/admin/users/' + customerId + '/activate-organizer', admin)).body.role, 'organizer');
    assert.equal((await get('/me', customer)).body.role, 'organizer');
    assert.equal((await http('PUT', '/organizer/events/' + event.id, customer, fixture('Wrong owner'))).status, 404);
  });
});
