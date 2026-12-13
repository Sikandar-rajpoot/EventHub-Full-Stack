const assert = require('node:assert/strict');
const { createHash, randomBytes } = require('node:crypto');
const path = require('node:path');
const { chromium } = require(path.resolve(process.env.PLAYWRIGHT_PACKAGE || '.submission-verification/node_modules/playwright-core'));
const { MongoClient, ObjectId } = require('../server/node_modules/mongoose').mongo;
const sharp = require('../server/node_modules/sharp');

const origin = process.env.EVENTHUB_TEST_ORIGIN || 'http://localhost:18080';
const api = process.env.EVENTHUB_TEST_API || 'http://localhost:15000';
const mongo = process.env.EVENTHUB_TEST_MONGO || 'mongodb://127.0.0.1:27018/eventhub?directConnection=true';
const admin = process.env.DEMO_ADMIN_EMAIL;
const adminPassword = process.env.DEMO_ADMIN_PASSWORD;
const runId = randomBytes(4).toString('hex');
const title = 'LHPK6019 verification event ' + runId;
const customerEmail = 'qa-customer-' + runId + '@example.test';
const hostEmail = 'qa-organiser-' + runId + '@example.test';
const password = randomBytes(18).toString('hex');
const recordIds = {};

const button = (page, name) => page.getByRole('button', { name, exact: true });
const heading = (page, name) => page.getByRole('heading', { name, exact: true }).waitFor();
const live = page => page.getByText('LIVE UPDATES CONNECTED', { exact: true }).waitFor();
async function go(page, route) {
  await page.goto(origin + '/#' + route);
  await page.waitForURL(url => url.hash === '#' + route);
}
async function fill(page, values) {
  for (const [label, value] of Object.entries(values)) await page.getByLabel(label, { exact: true }).fill(value);
}
async function login(page, route, email, secret) {
  await go(page, route);
  await fill(page, { 'Email address': email, Password: secret });
  await page.locator('form').getByRole('button', { name: 'Sign in', exact: true }).click();
}
async function register(page, route, name, email) {
  await go(page, route);
  await fill(page, { 'Full name': name, 'Email address': email, Password: password, 'Confirm password': password });
  await page.locator('form').getByRole('button', { name: 'Create account', exact: true }).click();
}
async function stock(page, expected) {
  await page.waitForFunction(count => {
    const values = [...document.querySelectorAll('.inventory-summary dd')].map(node => Number(node.textContent));
    return values.join(',') === [3, 3 - count, count].join(',');
  }, expected);
}
async function reserve(page, eventRoute, seat) {
  await go(page, eventRoute);
  await button(page, 'Continue to booking').click();
  await button(page, `Seat ${seat}, Available`).click();
  await button(page, 'Continue').click();
  await button(page, 'Continue').click();
  const result = page.waitForResponse(response => response.url() === api + '/api/bookings' && response.status() === 201);
  await button(page, 'Confirm reservation').click();
  await heading(page, 'Your digital ticket.');
  await page.locator('.qr-square svg').waitFor();
  const booking = await (await result).json();
  assert.equal(await page.locator('.qr-right b').textContent(), booking.code);
  return booking;
}

async function main() {
  assert.ok(admin && adminPassword, 'Provide existing local admin credentials in the ignored environment.');
  for (const address of [origin, api, mongo]) assert.ok(['localhost', '127.0.0.1'].includes(new URL(address).hostname));
  const connection = new MongoClient(mongo, { serverSelectionTimeoutMS: 5000 });
  let browser;
  try {
    await connection.connect();
    const db = connection.db();
    const hello = await db.admin().command({ hello: 1 });
    assert.ok(hello.setName);
    assert.equal(hello.isWritablePrimary, true);
    assert.deepEqual(await (await fetch(api + '/api/health')).json(), { ok: true, database: 'ready' });
    browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
    const pages = [];
    const errors = [];
    for (const viewport of [{ width: 1365, height: 960 }, { width: 390, height: 844 }, { width: 1280, height: 900 }]) {
      const context = await browser.newContext({ viewport, reducedMotion: 'reduce' });
      await context.route('**/*', route => route.request().url().startsWith(origin + '/') || route.request().url().startsWith(api + '/')
        ? route.continue() : route.abort());
      const page = await context.newPage();
      page.setDefaultTimeout(15000);
      page.on('pageerror', error => errors.push(error.message));
      page.on('dialog', dialog => dialog.accept());
      pages.push(page);
    }
    const [organiser, customer, observer] = pages;
    await organiser.goto(origin);
    await button(organiser, 'Add Event').click();
    await heading(organiser, 'Organiser sign in.');
    await register(organiser, '/host/register', 'QA Organiser ' + runId, hostEmail);
    await heading(organiser, 'My profile.');
    await organiser.getByText('Organiser approval pending', { exact: true }).waitFor();
    const pending = await db.collection('users').findOne({ email: hostEmail }, { projection: { role: 1, organizerRequestedAt: 1 } });
    assert.equal(pending.role, 'customer');
    assert.ok(pending.organizerRequestedAt);
    recordIds.organiser = String(pending._id);
    await register(customer, '/register', 'QA Customer ' + runId, customerEmail);
    await customer.waitForURL(url => url.hash === '#/');
    const buyer = await db.collection('users').findOne({ email: customerEmail }, { projection: { role: 1 } });
    assert.equal(buyer.role, 'customer');
    recordIds.customer = String(buyer._id);
    await go(customer, '/events');
    await live(customer);

    await login(observer, '/login', admin, adminPassword);
    await observer.waitForURL(url => url.hash === '#/');
    await go(observer, '/organizer/users');
    const approval = observer.getByRole('row').filter({ hasText: hostEmail });
    await button(approval, 'Activate organiser').click();
    await observer.getByRole('status').filter({ hasText: 'Organiser access activated' }).waitFor();
    assert.equal((await db.collection('users').findOne({ _id: pending._id })).role, 'organizer');
    console.log('PASS separate customer signup and organiser request persisted; admin approval stored');

    await login(organiser, '/host', hostEmail, password);
    await heading(organiser, 'Create your event.');
    await fill(organiser, { 'Event title': title, 'Event description': 'Local system verification with numbered tickets and an uploaded cover.' });
    const picture = await sharp({ create: { width: 640, height: 360, channels: 3, background: '#24928e' } }).png().toBuffer();
    await organiser.getByLabel('Cover image (JPEG, PNG or WebP)').setInputFiles({ name: 'assessment-cover.png', mimeType: 'image/png', buffer: picture });
    const preview = organiser.getByRole('img', { name: 'Event cover preview' });
    await preview.waitFor();
    await organiser.waitForFunction(() => document.querySelector('img[alt="Event cover preview"]')?.naturalWidth > 0);
    await organiser.getByLabel('Feature this event on the homepage').check();
    await button(organiser, 'Continue').click();
    const future = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
    await fill(organiser, { 'Venue name': 'Assessment venue', 'Complete address': 'Local QA venue', 'Event date': future, 'End time': '20:00' });
    await button(organiser, 'Continue').click();
    await fill(organiser, { 'Total event capacity': '3' });
    await organiser.getByLabel('Seating mode').selectOption('reserved');
    for (const [index, value] of ['3', '0', '0'].entries()) await organiser.getByLabel('Seat allocation').nth(index).fill(value);
    await button(organiser, 'Continue').click();
    await heading(organiser, 'Preview');
    await button(organiser, 'Publish event').click();
    await organiser.getByRole('heading', { name: /Manage events/ }).waitFor();
    const event = await db.collection('events').findOne({ title });
    assert.equal(event.status, 'published');
    assert.equal(String(event.organizer), recordIds.organiser);
    recordIds.event = String(event._id);
    const mediaId = event.image.match(/^\/api\/media\/([a-f\d]{24})\.webp$/)[1];
    recordIds.media = mediaId;
    assert.equal(String((await db.collection('eventmedia').findOne({ _id: new ObjectId(mediaId) }, { projection: { owner: 1 } })).owner), recordIds.organiser);
    const image = await fetch(api + event.image);
    assert.equal(image.headers.get('content-type'), 'image/webp');
    recordIds.imageSha256 = createHash('sha256').update(Buffer.from(await image.arrayBuffer())).digest('hex');
    await fill(customer, { 'Search events': title });
    const card = customer.locator('.event-card').filter({ has: customer.getByRole('heading', { name: title, exact: true }) });
    await card.locator('img').scrollIntoViewIfNeeded();
    await customer.waitForFunction(eventTitle => [...document.querySelectorAll('.event-card')].some(item =>
      item.innerText.includes(eventTitle) && item.querySelector('img')?.naturalWidth > 0), title);
    console.log('PASS organiser UI published a MongoDB event; uploaded file decoded and displayed on mobile discovery card');

    const eventRoute = '/event/' + recordIds.event;
    await go(organiser, '/organizer/bookings');
    await live(organiser);
    await go(observer, eventRoute);
    await live(observer);
    await stock(observer, 3);
    const booking = await reserve(customer, eventRoute, 'A1');
    recordIds.cancelledBooking = booking.id;
    recordIds.cancelledReference = booking.code;
    assert.equal(booking.total, 1500);
    const stored = await db.collection('bookings').findOne({ _id: new ObjectId(booking.id) });
    assert.equal(String(stored.user), recordIds.customer);
    assert.equal(String(stored.event), recordIds.event);
    assert.equal(stored.paymentStatus, 'unpaid');
    assert.deepEqual(stored.seatIds, ['A1']);
    await stock(observer, 2);
    await organiser.getByRole('row').filter({ hasText: booking.code }).waitFor();
    await customer.reload();
    await customer.locator('.qr-square svg').waitFor();
    assert.equal(await customer.locator('.qr-right b').textContent(), booking.code);
    await go(customer, eventRoute);
    await button(customer, 'Continue to booking').click();
    assert.ok(await button(customer, 'Seat A1, Booked').isDisabled());
    await go(customer, '/tickets');
    await button(customer, 'Cancel booking').click();
    await stock(observer, 3);
    await organiser.getByRole('row').filter({ hasText: booking.code }).getByText('cancelled', { exact: true }).waitFor();
    assert.equal((await db.collection('bookings').findOne({ _id: stored._id })).status, 'cancelled');
    console.log('PASS genuine reservation, QR after reload, blocked duplicate seat and live cancellation across browsers');

    const second = await reserve(customer, eventRoute, 'A2');
    recordIds.checkedInBooking = second.id;
    recordIds.checkedInReference = second.code;
    await stock(observer, 2);
    await go(organiser, '/organizer/checkin');
    await fill(organiser, { 'Ticket reference': second.code });
    await button(organiser, 'Verify & check in').click();
    await organiser.getByText('Checked in 1 ticket for ' + title + '.', { exact: true }).waitFor();
    await fill(organiser, { 'Ticket reference': second.code });
    await button(organiser, 'Verify & check in').click();
    await organiser.getByRole('alert').filter({ hasText: 'Ticket already checked in' }).waitFor();
    assert.equal((await db.collection('bookings').findOne({ _id: new ObjectId(second.id) })).status, 'checked-in');

    await go(customer, '/contact');
    const subject = 'Local verification message ' + runId;
    await fill(customer, { Name: 'QA Customer ' + runId, Email: customerEmail, Subject: subject, Message: 'Contact persistence verification for the LHPK6019 coursework.' });
    await button(customer, 'Save message').click();
    await customer.getByRole('status').filter({ hasText: 'Your message was saved' }).waitFor();
    const contact = await db.collection('contactmessages').findOne({ subject });
    recordIds.contact = contact.reference;
    assert.equal(contact.status, 'received');
    await go(observer, '/organizer/contact');
    const message = observer.locator('.inbox-message').filter({ hasText: subject });
    const update = observer.waitForResponse(response => response.url() === api + '/api/admin/contact/' + contact._id && response.status() === 200);
    await message.getByLabel('Message status').selectOption('reviewed');
    await update;
    await observer.waitForFunction(subjectText => [...document.querySelectorAll('.inbox-message')].some(item =>
      item.innerText.includes(subjectText) && item.querySelector('select')?.value === 'reviewed'), subject);
    assert.equal((await db.collection('contactmessages').findOne({ _id: contact._id })).status, 'reviewed');
    assert.deepEqual(errors, []);
    const counts = {};
    for (const name of ['users', 'events', 'eventmedia', 'bookings', 'contactmessages']) counts[name] = await db.collection(name).countDocuments();
    console.log('PASS server check-in and reuse rejection, MongoDB contact receipt and admin status update');
    console.log(JSON.stringify({ runId, ...recordIds, counts }));
  } finally {
    await browser?.close();
    await connection.close();
  }
}

main().catch(error => { console.error(error.message); console.error(JSON.stringify({ runId, ...recordIds })); process.exitCode = 1; });
