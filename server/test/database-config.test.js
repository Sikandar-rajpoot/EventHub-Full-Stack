const assert = require('node:assert/strict');
const { test } = require('node:test');
const { databaseConfig, DatabaseConfigError } = require('../database-config');

const local = 'mongodb://127.0.0.1:27017/other?replicaSet=eventhub';
// Validation fixture only. Tests never connect to this address.
const atlas = 'mongodb+srv://fixture:fixture@validation-only.mongodb.net/other?retryWrites=true';

test('database configuration defaults to local and pins the application database name', () => {
  const config = databaseConfig({ MONGODB_URI: local, MONGODB_ATLAS_URI: atlas });
  assert.equal(config.mode, 'local');
  assert.equal(config.uri, local);
  assert.equal(config.options.dbName, 'eventhub');
});

test('Atlas requires an explicit selection and verified TLS', () => {
  const config = databaseConfig({ EVENTHUB_DB_MODE: 'atlas', MONGODB_ATLAS_URI: atlas, MONGODB_URI: local });
  assert.deepEqual(config.options, { dbName: 'eventhub', serverSelectionTimeoutMS: 8000, tls: true });
  for (const option of ['TLS=false', 'ssl=false', 'tlsInsecure=true', 'tlsAllowInvalidCertificates=true', 'tlsAllowInvalidHostnames=true', 'directConnection=true']) {
    assert.throws(() => databaseConfig({ EVENTHUB_DB_MODE: 'atlas', MONGODB_ATLAS_URI: atlas + '&' + option }), DatabaseConfigError);
  }
});

test('Atlas with missing or invalid settings fails without credentials in errors or local fallback', () => {
  assert.throws(() => databaseConfig({ EVENTHUB_DB_MODE: 'atlas', MONGODB_URI: local }), /Set MONGODB_ATLAS_URI/);
  assert.throws(() => databaseConfig({ EVENTHUB_DB_MODE: 'atlas', MONGODB_ATLAS_URI: 'mongodb+srv://fixture:private@wrong.example/' }),
    error => error instanceof DatabaseConfigError && !error.message.includes('private'));
  assert.throws(() => databaseConfig({ EVENTHUB_DB_MODE: 'typo', MONGODB_URI: local }), DatabaseConfigError);
});
