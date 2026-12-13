const bcrypt = require('../server/node_modules/bcryptjs');
const mongoose = require('../server/node_modules/mongoose');
const { databaseConfig, DatabaseConfigError } = require('../server/database-config');
const { User } = require('../server/models');
const { isEmail, hasControl, validPassword } = require('../server/validation');

class SetupError extends Error {}

async function bootstrap() {
  const name = process.env.EVENTHUB_BOOTSTRAP_ADMIN_NAME?.trim();
  const email = process.env.EVENTHUB_BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.EVENTHUB_BOOTSTRAP_ADMIN_PASSWORD;
  if (!name || name.length < 2 || name.length > 100 || hasControl(name) || !isEmail(email) || hasControl(email)
    || !validPassword(password) || password.length < 16) {
    throw new SetupError('Enter a valid admin name, email and a strong password of at least 16 characters and at most 72 UTF-8 bytes.');
  }
  const { uri, options, mode } = databaseConfig(process.env);
  try {
    await mongoose.connect(uri, options);
    await User.init();
    if (await User.exists({ role: 'admin' })) throw new SetupError('An admin already exists in the selected database. No account was changed.');
    if (await User.exists({ email })) throw new SetupError('The email is already in use. No account was changed.');
    const passwordHash = await bcrypt.hash(password, 12);
    await new User({ name, email, passwordHash, role: 'admin' }).save({ w: 'majority' });
    console.log(`First administrator created in the ${mode} eventhub database.`);
  } finally {
    await mongoose.disconnect();
  }
}

bootstrap().catch(error => {
  if (error instanceof SetupError || error instanceof DatabaseConfigError) console.error(error.message);
  else if (error.code === 11000) console.error('The email is already in use. No account was changed.');
  else console.error('Administrator setup failed. Check the selected database and connection permissions.');
  process.exitCode = 1;
});
