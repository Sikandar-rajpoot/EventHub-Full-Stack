const { randomUUID } = require('node:crypto');
const { MongoClient } = require('../server/node_modules/mongoose').mongo;
const { databaseConfig, DatabaseConfigError } = require('../server/database-config');

async function checkAtlas() {
  const { uri, options } = databaseConfig(process.env, 'atlas');
  const client = new MongoClient(uri, options);
  try {
    await client.connect();
    const database = client.db();
    await database.command({ ping: 1 });
    await database.collection('events').findOne({}, { projection: { _id: 1 } });
    console.log('Atlas connection, database authentication and eventhub read confirmed.');

    const session = client.startSession();
    const checks = database.collection('_eventhub_connection_checks');
    const id = randomUUID();
    try {
      session.startTransaction();
      await checks.insertOne({ _id: id, source: 'atlas-connection-check', createdAt: new Date() }, { session });
      if (!await checks.findOne({ _id: id }, { session })) throw new Error('Write probe was not readable.');
    } finally {
      try {
        if (session.inTransaction()) await session.abortTransaction();
      } finally {
        await session.endSession();
      }
    }
    if (await checks.findOne({ _id: id })) throw new Error('Write probe unexpectedly persisted.');
    console.log('Temporary write and read succeeded. The transaction was aborted and no record was retained.');
  } finally {
    await client.close();
  }
}

checkAtlas().catch(error => {
  if (error instanceof DatabaseConfigError) console.error(error.message);
  else if (error.code === 18) console.error('Atlas authentication failed. Check the database user and password encoding in .env.');
  else if (error.code === 13) console.error('Atlas refused an operation. Check readWrite access to eventhub.');
  else if (error.name === 'MongoServerSelectionError' || error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED') {
    console.error('Atlas is unreachable. Check the cluster status, DNS and project IP access list.');
  } else console.error('Atlas verification failed. Check Atlas activity and your database settings.');
  process.exitCode = 1;
});
