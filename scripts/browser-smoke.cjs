const assert = require('node:assert/strict');
const path = require('node:path');
const { randomBytes } = require('node:crypto');
const { chromium } = require(path.resolve(process.env.PLAYWRIGHT_PACKAGE || '.submission-verification/node_modules/playwright-core'));

const origin = process.env.EVENTHUB_TEST_ORIGIN || 'http://localhost:18080';
const api = process.env.EVENTHUB_TEST_API || 'http://localhost:15000';
const organizer = process.env.DEMO_ORGANIZER_EMAIL || 'organizer@eventhub.demo';
const organizerPassword = process.env.DEMO_ORGANIZER_PASSWORD;
const title = 'Browser assessment ' + randomBytes(4).toString('hex');
const customer = randomBytes(6).toString('hex') + '@example.test';
const password = randomBytes(18).toString('hex');
const executablePath = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';

function button(page, name) { return page.getByRole('button', { name, exact: true }); }
function heading(page, name) { return page.getByRole('heading', { name, exact: true }).waitFor(); }
async function fill(page, values) {
  for (const [label, value] of Object.entries(values)) await page.getByLabel(label, { exact: true }).fill(value);
}
async function go(page, route) {
  await page.goto(origin + '/#' + route);
  await page.waitForURL(url => url.hash === '#' + route);
}
async function live(page) { await page.getByText('LIVE UPDATES CONNECTED', { exact: true }).waitFor(); }
async function stock(page, count) {
  await page.waitForFunction(expected => {
    const counts = [...document.querySelectorAll('.inventory-summary dd')].map(node => Number(node.textContent));
    return counts.length === 3 && counts[0] === 3 && counts[1] === 3 - expected && counts[2] === expected;
  }, count);
}
async function doBooking(page, route, seat) {
  await go(page, route);
  await button(page, 'Continue to booking').click();
  await button(page, `Seat ${seat}, Available`).click();
  await button(page, 'Continue').click();
  await button(page, 'Continue').click();
  await button(page, 'Confirm demo booking').click();
  await heading(page, 'Your digital ticket.');
  await page.locator('.qr-square svg').waitFor();
  await page.getByText(new RegExp('Seats:\\s*' + seat)).waitFor();
  const reference = await page.locator('.qr-right b').textContent();
  assert.match(reference, /^EH-[A-F0-9]{32}$/);
  return reference;
}

async function run() {
  assert.ok(organizerPassword, 'Set DEMO_ORGANIZER_PASSWORD for the isolated test stack.');
  assert.ok(/^(localhost|127\.0\.0\.1)$/.test(new URL(origin).hostname));
  assert.ok(/^(localhost|127\.0\.0\.1)$/.test(new URL(api).hostname));
  assert.deepEqual(await (await fetch(api + '/api/health')).json(), { ok: true, database: 'ready' });
  const browser = await chromium.launch({ executablePath, headless: true });
  const pageErrors = [];
  try {
    const pages = [];
    for (const settings of [{}, { viewport: { width: 390, height: 844 } }, {}]) {
      const context = await browser.newContext({ ...settings, reducedMotion: 'reduce' });
      await context.route('**/*', route => [origin, api].some(url => route.request().url().startsWith(url + '/'))
        ? route.continue() : route.abort());
      await context.addInitScript(() => {
        const WebSocketBase = window.WebSocket;
        window.testSocketCount = 0;
        window.WebSocket = class extends WebSocketBase {
          constructor(...parameters) {
            super(...parameters);
            window.lastEventHubSocket = this;
            window.testSocketCount++;
          }
        };
      });
      const page = await context.newPage();
      page.setDefaultTimeout(12000);
      page.on('pageerror', error => pageErrors.push(error.message));
      page.on('dialog', dialog => dialog.accept());
      pages.push(page);
    }
    const [staff, client, observer] = pages;
    await staff.goto(origin);
    await button(staff, 'Add Event').click();
    await heading(staff, 'Organiser sign in.');
    await fill(staff, { 'Email address': organizer, Password: organizerPassword });
    await staff.locator('form').getByRole('button', { name: 'Sign in', exact: true }).click();
    await heading(staff, 'Create your event.');
    await fill(staff, { 'Event title': title, 'Event description': 'A reserved-seating event created through the assessment browser.' });
    await button(staff, 'Continue').click();
    await fill(staff, { 'Venue name': 'Assessment Hall', 'Event date': '2027-01-23', 'End time': '20:00' });
    await button(staff, 'Continue').click();
    await fill(staff, { 'Total event capacity': '3' });
    await staff.getByLabel('Seating mode').selectOption('reserved');
    const tierQuantities = staff.getByLabel('Seat allocation', { exact: true });
    for (const [index, value] of ['3', '0', '0'].entries()) await tierQuantities.nth(index).fill(value);
    await button(staff, 'Continue').click();
    await button(staff, 'Publish event').click();
    await staff.getByRole('heading', { name: /Manage events/ }).waitFor();
    const event = (await (await fetch(api + '/api/events')).json()).find(row => row.title === title);
    assert.ok(event?.id);
    const eventRoute = '/event/' + event.id;
    console.log('PASS Docker health, organiser login, event creation and publication via browser');

    await go(staff, '/organizer/bookings');
    await live(staff);
    await go(observer, eventRoute);
    await live(observer);
    await stock(observer, 3);
    await go(client, '/register');
    await heading(client, 'Create your account.');
    await fill(client, { 'Full name': 'Browser Customer', 'Email address': customer, Password: password, 'Confirm password': password });
    await client.locator('form').getByRole('button', { name: 'Create account', exact: true }).click();
    await client.waitForURL(url => url.hash === '#/');
    const firstReference = await doBooking(client, eventRoute, 'A1');
    await stock(observer, 2);
    await staff.getByRole('row').filter({ hasText: firstReference }).waitFor();
    await go(client, eventRoute);
    await button(client, 'Continue to booking').click();
    assert.equal(await button(client, 'Seat A1, Booked').isDisabled(), true);
    await go(client, '/tickets');
    await button(client, 'Cancel booking').click();
    await stock(observer, 3);
    await staff.getByRole('row').filter({ hasText: firstReference }).getByText('cancelled', { exact: true }).waitFor();
    console.log('PASS separate browser contexts, live seat visibility, blocked duplicate choice, QR rendering, cancellation and organiser refresh');

    const count = await observer.evaluate(() => {
      window.lastEventHubSocket.close(4000, 'browser test disconnect');
      return window.testSocketCount;
    });
    await observer.waitForFunction(previous => window.testSocketCount > previous, count);
    await live(observer);
    const secondReference = await doBooking(client, eventRoute, 'A1');
    await stock(observer, 2);
    await go(staff, '/organizer/checkin');
    await fill(staff, { 'Ticket reference': secondReference });
    await button(staff, 'Verify & check in').click();
    await staff.getByText('Checked in 1 ticket for ' + title + '.', { exact: true }).waitFor();
    await fill(staff, { 'Ticket reference': secondReference });
    await button(staff, 'Verify & check in').click();
    await staff.getByRole('alert').filter({ hasText: 'Ticket already checked in' }).waitFor();
    assert.deepEqual(pageErrors, []);
    console.log('PASS genuine socket reconnect, fresh post-reconnect update, check-in and reused-ticket rejection');
  } finally {
    await browser.close();
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
