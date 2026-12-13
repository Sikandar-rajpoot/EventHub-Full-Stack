const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createApp } = require('../index');
const { ContactMessage } = require('../models');

test('contact returns an error with no reference if MongoDB rejects the write', async t => {
  const save = t.mock.method(ContactMessage.prototype, 'save', async () => {
    throw new Error('Synthetic database error for the contact test');
  });
  const { app } = createApp({ secret: 'contact-test-only', origins: [] });
  const server = await new Promise(resolve => {
    const listener = app.listen(0, '127.0.0.1', () => resolve(listener));
  });
  t.after(() => new Promise(resolve => server.close(resolve)));

  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Contact Tester', email: 'tester@example.test',
      subject: 'Database verification', message: 'This message should not be confirmed.'
    })
  });

  assert.equal(response.status, 500);
  assert.deepEqual(await response.json(), { error: 'Unexpected server error.' });
  assert.deepEqual(save.mock.calls[0].arguments, [{ w: 'majority' }]);
});
