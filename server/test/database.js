const fs = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { createServer } = require('node:net');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { setTimeout: wait } = require('node:timers/promises');
const { MongoClient } = require('mongoose').mongo;

async function freshPort() {
  const server = createServer();
  await new Promise((resolve, reject) => server.listen(0, '127.0.0.1', resolve).once('error', reject));
  const { port } = server.address();
  await new Promise(resolve => server.close(resolve));
  return port;
}

async function withClient(uri, work) {
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 700 });
  try {
    return await work(client.db('admin'));
  } finally {
    await client.close();
  }
}

async function retry(work) {
  let last;
  for (let attempt = 0; attempt < 40; attempt++) {
    try { return await work(); } catch (error) { last = error; await wait(250); }
  }
  throw last;
}

async function launchTestMongo(binary) {
  const directory = await fs.mkdtemp(join(tmpdir(), 'eventhub-test-'));
  const port = await freshPort();
  const process = spawn(binary, ['--dbpath', directory, '--replSet', 'eventhubtest', '--port', String(port),
    '--bind_ip', '127.0.0.1', '--logpath', join(directory, 'mongo.log')], { windowsHide: true, stdio: 'ignore' });
  const close = async () => {
    if (process.pid && process.exitCode === null && process.signalCode === null) {
      const exited = once(process, 'exit');
      process.kill();
      await exited;
    }
    await fs.rm(directory, { recursive: true, force: true });
  };
  let launchError;
  process.once('error', error => { launchError = error; });
  const address = '127.0.0.1:' + port;
  const direct = 'mongodb://' + address + '/?directConnection=true';
  try {
    await retry(async () => {
      if (launchError) throw launchError;
      await withClient(direct, database => database.command({ replSetInitiate: { _id: 'eventhubtest', members: [{ _id: 0, host: address }] } }));
    });
    await retry(() => withClient(direct, async database => {
      if (!(await database.command({ hello: 1 })).isWritablePrimary) throw new Error('Waiting for test replica-set primary.');
    }));
    return { uri: 'mongodb://' + address + '/?replicaSet=eventhubtest', close };
  } catch (error) {
    await close();
    throw error;
  }
}

module.exports = { launchTestMongo };
