const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const { once } = require('node:events');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const sharp = require('sharp');
const { WebSocket } = require('ws');
const { start } = require('../index');
const { User, Booking, ContactMessage } = require('../models');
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
      if (!temporary && mongoose.connection.db.databaseName === databaseName) await mongoose.connection.dropDatabase();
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

  await t.test('contact form validates, stores privately, and limits submissions', async () => {
    const message = { name: ' Local Tester ', email: 'tester@example.test', subject: 'Booking question', message: 'What does my ticket reference mean?\nThank you.', status: 'delivered', reference: 'f'.repeat(24) };
    assert.equal((await post('/contact', null, { ...message, email: 'invalid' })).status, 400);
    assert.equal((await post('/contact', null, { ...message, email: 'invalid\u0000@example.test' })).status, 400);
    assert.equal((await post('/contact', null, { ...message, message: ' '.repeat(11) })).status, 400);
    assert.equal((await post('/contact', null, { ...message, subject: 'Invalid\u0000 subject' })).status, 400);
    assert.equal(await ContactMessage.countDocuments(), 0);
    const saved = await post('/contact', null, message);
    assert.equal(saved.status, 201);
    assert.deepEqual(Object.keys(saved.body), ['reference']);
    const record = await ContactMessage.findOne({ reference: saved.body.reference }).lean();
    assert.equal(record.reference, String(record._id));
    assert.equal(record.name, 'Local Tester');
    assert.equal(record.message, message.message);
    assert.equal(record.status, 'received');
    assert.ok(record.createdAt instanceof Date);
    assert.notEqual(record.reference, message.reference);
    assert.equal((await get('/contact')).status, 404);
    for (let attempt = 0; attempt < 4; attempt++) assert.equal((await post('/contact', null, message)).status, 201);
    assert.equal((await post('/contact', null, message)).status, 429);
    assert.equal(await ContactMessage.countDocuments(), 5);
  });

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

  await t.test('organiser signup validates application details and grants no staff privileges until an admin approves', async () => {
    const email = 'pending-organiser@example.test';
    const fields = { name: 'Applicant', email, password, confirmPassword: password, organizationName: 'Applicant Events',
      phone: '+92 300 000 0000', city: 'Lahore', accountType: 'organizer', role: 'admin', organizerStatus: 'approved' };
    for (const invalid of [{ confirmPassword: 'wrong' }, { phone: 'letters only' }, { city: ' ' }, { organizationName: 'Unsafe\u0000 Name' }]) {
      assert.equal((await post('/auth/register', null, { ...fields, ...invalid })).status, 400);
    }
    const created = await post('/auth/register', null, { ...fields, email: email.toUpperCase() });
    assert.equal(created.status, 201);
    assert.equal(created.body.token, undefined);
    assert.equal(created.body.user.email, email);
    assert.equal(created.body.user.organizerStatus, 'pending');
    assert.equal(created.body.user.role, 'customer');
    assert.equal(created.body.user.passwordHash, undefined);
    const id = created.body.user.id;
    const record = await User.findById(id).select('+passwordHash').lean();
    assert.equal(record.organizationName, fields.organizationName);
    assert.equal(record.phone, fields.phone);
    assert.equal(record.city, fields.city);
    assert.ok(record.organizerRequestedAt instanceof Date);
    assert.equal(await bcrypt.compare(password, record.passwordHash), true);
    assert.equal((await post('/auth/register', null, fields)).status, 409);
    const staffLogin = () => post('/auth/login', null, { email, password, accountType: 'organizer' });
    const pending = await staffLogin();
    assert.equal(pending.status, 403);
    assert.match(pending.body.error, /Awaiting Admin Approval/);
    const applicant = await login(email);
    assert.equal((await get('/organizer/events', applicant)).status, 403);
    assert.equal((await post('/organizer/events', applicant, fixture('Not yet approved'))).status, 403);
    const decision = '/admin/users/' + id + '/organizer-application';
    assert.equal((await http('PATCH', decision, null, { status: 'approved' })).status, 401);
    assert.equal((await http('PATCH', decision, applicant, { status: 'approved' })).status, 403);
    assert.equal((await http('PATCH', decision, organizer, { status: 'rejected' })).status, 403);
    assert.equal((await http('PATCH', decision, admin, { status: 'admin' })).status, 400);
    assert.equal((await http('PATCH', '/admin/users/' + customerId + '/organizer-application', admin, { status: 'approved' })).status, 409);
    assert.ok((await get('/admin/users', admin)).body.some(user => user.id === id && user.organizerStatus === 'pending'));
    const approved = await http('PATCH', decision, admin, { status: 'approved' });
    assert.equal(approved.status, 200);
    assert.equal(approved.body.organizerStatus, 'approved');
    assert.equal((await User.findById(id).lean()).organizerReviewedAt instanceof Date, true);
    const signedIn = await staffLogin();
    assert.equal(signedIn.status, 200);
    assert.equal(signedIn.body.user.role, 'organizer');
    assert.equal((await get('/organizer/events', signedIn.body.token)).status, 200);
    assert.equal((await post('/organizer/events', signedIn.body.token, { ...fixture('Approved organiser draft'), status: 'draft' })).status, 201);
    assert.equal((await http('PATCH', decision, admin, { status: 'rejected' })).status, 409);
  });

  await t.test('concurrent reviews cannot change a decided application and rejection preserves customer access', async () => {
    const email = 'rejected-organiser@example.test';
    const created = await post('/auth/register', null, { name: 'Other Applicant', email, password, confirmPassword: password,
      organizationName: 'Other Events', phone: '03000000000', city: 'Karachi', accountType: 'organizer' });
    assert.equal(created.status, 201);
    const id = created.body.user.id;
    const decision = '/admin/users/' + id + '/organizer-application';
    const results = await Promise.all(Array.from({ length: 2 }, () => http('PATCH', decision, admin, { status: 'rejected' })));
    assert.deepEqual(results.map(result => result.status).sort(), [200, 409]);
    assert.equal(results.find(result => result.status === 200).body.role, 'customer');
    assert.equal((await post('/admin/users/' + id + '/activate-organizer', admin)).status, 409);
    const rejected = await post('/auth/login', null, { email, password, accountType: 'organizer' });
    assert.equal(rejected.status, 403);
    assert.match(rejected.body.error, /rejected/);
    const session = await login(email);
    assert.equal((await get('/me', session)).body.organizerStatus, 'rejected');
    assert.equal((await get('/organizer/events', session)).status, 403);
  });

  await t.test('image uploads decode safely, protect ownership and archive only unused media', async () => {
    async function upload(token, type, bytes) {
      return fetch(base + '/api/organizer/media', {
        method: 'POST', headers: { 'Content-Type': type, ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: bytes
      });
    }
    assert.equal((await upload(null, 'image/png', Buffer.from('unused'))).status, 401);
    assert.equal((await upload(customer, 'image/png', Buffer.from('unused'))).status, 403);
    assert.equal((await upload(organizer, 'image/png', Buffer.from('<svg></svg>'))).status, 415);
    assert.equal((await upload(organizer, 'image/png', Buffer.alloc(5 * 1024 * 1024 + 1))).status, 413);
    const bytes = await sharp({ create: { width: 640, height: 320, channels: 3, background: '#426faa' } }).png().toBuffer();
    const uploaded = await upload(organizer, 'image/png', bytes);
    assert.equal(uploaded.status, 201);
    const { url } = await uploaded.json();
    const downloaded = await fetch(base + url);
    assert.equal(downloaded.status, 200);
    assert.equal(downloaded.headers.get('content-type'), 'image/webp');
    assert.equal((await sharp(Buffer.from(await downloaded.arrayBuffer())).metadata()).width, 640);
    const thumbnail = await fetch(base + url + '?w=320');
    assert.equal(thumbnail.status, 200);
    assert.equal((await sharp(Buffer.from(await thumbnail.arrayBuffer())).metadata()).width, 320);
    const legacy = await User.create({ name: 'Media Host', email: 'mediahost@example.test', passwordHash: await bcrypt.hash(password, 8),
      organizerRequestedAt: new Date() });
    const activated = await post('/admin/users/' + legacy.id + '/activate-organizer', admin);
    assert.equal(activated.status, 200);
    assert.equal(activated.body.organizerStatus, 'approved');
    const anotherHost = await login('mediahost@example.test');
    assert.equal((await post('/organizer/events', anotherHost, { ...fixture('Wrong owner media'), image: base + url })).status, 400);
    const gallery = (await (await upload(organizer, 'image/png', bytes)).json()).url;
    const created = await post('/organizer/events', organizer, { ...fixture('Media evidence'), image: url, gallery: [gallery] });
    assert.equal(created.status, 201);
    const listing = (await get('/events/' + created.body.id)).body;
    assert.equal(listing.image, url);
    assert.deepEqual(listing.gallery, [gallery]);
    const remove = '/organizer/media/' + url.split('/').at(-1);
    assert.equal((await http('DELETE', remove, anotherHost)).status, 404);
    assert.equal((await http('DELETE', remove, organizer)).status, 409);
    const replacement = await http('PUT', '/organizer/events/' + created.body.id, organizer,
      { ...fixture('Media replaced'), image: gallery });
    assert.equal(replacement.status, 200);
    assert.equal(replacement.body.image, gallery);
    assert.deepEqual(replacement.body.gallery, []);
    const removed = await fetch(base + '/api' + remove, { method: 'DELETE', headers: { Authorization: 'Bearer ' + organizer } });
    assert.equal(removed.status, 204);
    assert.equal((await fetch(base + url)).status, 404);
  });

  await t.test('contact inbox is admin-only and persists valid status transitions', async () => {
    assert.equal((await get('/admin/contact', organizer)).status, 403);
    const result = await get('/admin/contact', admin);
    assert.equal(result.status, 200);
    const message = result.body.messages[0];
    assert.equal(message.status, 'received');
    assert.equal((await http('PATCH', '/admin/contact/' + message._id, admin, { status: 'delivered' })).status, 400);
    assert.equal((await http('PATCH', '/admin/contact/' + message._id, admin, { status: 'reviewed' })).status, 200);
    assert.equal((await ContactMessage.findById(message._id).lean()).status, 'reviewed');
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

  await t.test('public catalogue receives publications and archives while drafts stay private', async () => {
    const catalog = await subscribe({ catalog: true });
    assert.equal(catalog.result, 'subscribed');
    const draft = await post('/organizer/events', organizer, { ...fixture('Catalogue listing'), status: 'draft' });
    assert.equal(draft.status, 201);
    assert.equal(catalog.messages.length, 1);
    const route = '/organizer/events/' + draft.body.id;
    const publication = once(catalog.socket, 'message', { signal: AbortSignal.timeout(5000) });
    assert.equal((await http('PUT', route, organizer, fixture('Catalogue listing'))).status, 200);
    assert.deepEqual(JSON.parse((await publication)[0]), { type: 'catalog-changed', eventId: draft.body.id, action: 'updated' });
    const archived = once(catalog.socket, 'message', { signal: AbortSignal.timeout(5000) });
    assert.equal((await http('DELETE', route, organizer)).status, 200);
    assert.deepEqual(JSON.parse((await archived)[0]), { type: 'catalog-changed', eventId: draft.body.id, action: 'deleted' });
    assert.equal((await get('/events/' + draft.body.id)).status, 404);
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
    const cancellation = '/admin/bookings/' + orders.find(result => result.status === 201).body.id + '/cancel';
    assert.equal((await post(cancellation, organizer)).status, 403);
    assert.equal((await post(cancellation, admin)).status, 200);
    assert.equal((await post(cancellation, admin)).status, 409);
    assert.equal((await get('/events/' + eventId)).body.ticketTypes[0].quantityAvailable, 4);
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
    await User.updateOne({ _id: customerId }, { organizerRequestedAt: new Date() });
    assert.equal((await post('/admin/users/' + customerId + '/activate-organizer', admin)).body.role, 'organizer');
    assert.equal((await get('/me', customer)).body.role, 'organizer');
    assert.equal((await http('PUT', '/organizer/events/' + event.id, customer, fixture('Wrong owner'))).status, 404);
  });
});
