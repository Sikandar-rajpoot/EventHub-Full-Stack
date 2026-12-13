const DATABASE_NAME = 'eventhub';

class DatabaseConfigError extends Error {}

function databaseConfig(env, mode = env.EVENTHUB_DB_MODE ?? 'local') {
  if (mode !== 'local' && mode !== 'atlas') throw new DatabaseConfigError('Set EVENTHUB_DB_MODE to local or atlas.');
  const key = mode === 'atlas' ? 'MONGODB_ATLAS_URI' : 'MONGODB_URI';
  const uri = env[key]?.trim();
  if (!uri) throw new DatabaseConfigError(`Set ${key} for the selected database mode.`);

  const options = { dbName: DATABASE_NAME, serverSelectionTimeoutMS: 8000 };
  if (mode === 'atlas') {
    let url;
    try { url = new URL(uri); } catch {}
    if (url?.protocol !== 'mongodb+srv:' || !url.username || !url.password || !url.hostname.endsWith('.mongodb.net')
      || uri.includes('<') || uri.includes('>')) {
      throw new DatabaseConfigError('Use the Atlas driver SRV URI with the actual database user credentials.');
    }
    for (const [name, value] of url.searchParams) {
      const key = name.toLowerCase();
      const flag = value.toLowerCase();
      if ((['tls', 'ssl'].includes(key) && flag !== 'true')
        || (['tlsinsecure', 'tlsallowinvalidcertificates', 'tlsallowinvalidhostnames', 'directconnection'].includes(key) && flag !== 'false')) {
        throw new DatabaseConfigError('Atlas requires verified TLS and normal replica-set discovery.');
      }
    }
    options.tls = true;
  } else if (!uri.startsWith('mongodb://') || /\.mongodb\.net(?=[:/,?]|$)/i.test(uri)) {
    throw new DatabaseConfigError('Use the local replica-set URI for MONGODB_URI, or select Atlas mode.');
  }
  return { mode, uri, options };
}

module.exports = { databaseConfig, DatabaseConfigError };
