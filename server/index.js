require('dotenv').config({ quiet: true });
const http = require('node:http');
const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const { User, Event, Booking } = require('./models');
const { HttpError, isEmail, isId, validPassword, parseEvent, parseBooking } = require('./validation');
const { activeBookings, reserve, cancel, checkIn, transaction, ownsEvent, migrateInventory, serializeEvent, serializeBooking } = require('./reservations');
const seedEvents = require('./seed/events.json');

const wrap = handler => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
const staffFilter = user => user.role === 'admin' ? {} : { organizer: user._id };
const isStaff = user => ['organizer', 'admin'].includes(user?.role);
const publicUser = user => ({
  id: String(user._id), name: user.name, email: user.email, phone: user.phone, city: user.city,
  role: user.role, favorites: (user.favorites ?? []).map(String)
});
const publicFilter = { status: 'published' };

function createApp({ secret, origins, publish = () => {} }) {
  const app = express();
  app.disable('x-powered-by');
  app.use(cors({ origin: origins }));
  app.use(express.json({ limit: '64kb' }));
  const issue = user => jwt.sign({ id: String(user._id) }, secret, { algorithm: 'HS256', expiresIn: '7d' });
  async function resolveUser(token) {
    if (typeof token !== 'string' || token.length > 4096) return null;
    let payload;
    try { payload = jwt.verify(token, secret, { algorithms: ['HS256'] }); } catch { return null; }
    return isId(payload?.id) ? User.findById(payload.id) : null;
  }
  const auth = wrap(async (req, _res, next) => {
    const token = /^Bearer (\S+)$/i.exec(req.get('authorization') ?? '')?.[1];
    req.user = await resolveUser(token);
    if (!req.user) throw new HttpError(401, 'Please sign in with a valid session.');
    next();
  });
  const staff = (req, _res, next) => next(isStaff(req.user) ? undefined : new HttpError(403, 'Organiser access required.'));
  const admin = (req, _res, next) => next(req.user.role === 'admin' ? undefined : new HttpError(403, 'Admin only.'));
  const jsonBody = (req, _res, next) => next(req.body && typeof req.body === 'object' && !Array.isArray(req.body)
    ? undefined : new HttpError(400, 'Send a JSON object.'));

  app.get('/api/health', wrap(async (_req, res) => {
    const status = await mongoose.connection.db.admin().command({ hello: 1 });
    const ready = Boolean((status.setName && status.isWritablePrimary) || status.msg === 'isdbgrid');
    res.status(ready ? 200 : 503).json({ ok: ready, database: ready ? 'ready' : 'unavailable' });
  }));
  app.post('/api/auth/register', jsonBody, wrap(async (req, res) => {
    const { name, email, password } = req.body;
    const normalized = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 100 || !isEmail(normalized) || !validPassword(password)) {
      throw new HttpError(400, 'Enter a name, valid email and password of 8 to 72 UTF-8 bytes.');
    }
    const user = await User.create({ name: name.trim(), email: normalized, passwordHash: await bcrypt.hash(password, 12), role: 'customer' });
    res.status(201).json({ token: issue(user), user: publicUser(user) });
  }));
  app.post('/api/auth/login', jsonBody, wrap(async (req, res) => {
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = req.body.password;
    const user = isEmail(email) && validPassword(password) ? await User.findOne({ email }).select('+passwordHash') : null;
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) throw new HttpError(401, 'Incorrect email or password.');
    res.json({ token: issue(user), user: publicUser(user) });
  }));
  app.get('/api/me', auth, (req, res) => res.json(publicUser(req.user)));
  app.patch('/api/me', auth, jsonBody, wrap(async (req, res) => {
    for (const [key, max] of Object.entries({ name: 100, phone: 30, city: 60 })) {
      if (req.body[key] === undefined) continue;
      const value = req.body[key];
      if (typeof value !== 'string' || value.trim().length > max || (key === 'name' && value.trim().length < 2)) throw new HttpError(400, 'Check your profile details.');
      req.user[key] = value.trim();
    }
    await req.user.save();
    res.json(publicUser(req.user));
  }));

  app.get('/api/events', wrap(async (req, res) => {
    const filters = Object.fromEntries(Object.entries(req.query).filter(([, value]) => typeof value === 'string'));
    const { q, city, category, sort, minPrice, maxPrice } = filters;
    const price = event => Math.min(...event.ticketTypes.map(tier => tier.price));
    const events = (await Event.find(publicFilter).lean()).filter(event =>
      (!q || [event.title, event.description, event.city, event.venue, event.category].some(value => String(value ?? '').toLowerCase().includes(q.toLowerCase())))
      && (!city || city === 'All' || event.city === city) && (!category || category === 'All' || event.category === category)
      && (minPrice === undefined || price(event) >= Number(minPrice))
      && (maxPrice === undefined || price(event) <= Number(maxPrice)));
    events.sort((a, b) => sort === 'price-low' ? price(a) - price(b) : sort === 'price-high' ? price(b) - price(a)
      : sort === 'popular' ? Number(b.featured) - Number(a.featured) : a.date.localeCompare(b.date));
    res.json(events.map(serializeEvent));
  }));
  app.get('/api/events/:id', wrap(async (req, res) => {
    const event = isId(req.params.id) && await Event.findOne({ _id: req.params.id, ...publicFilter }).lean();
    if (!event) throw new HttpError(404, 'Event not found.');
    res.json(serializeEvent(event));
  }));
  app.get('/api/me/favorites', auth, (req, res) => res.json(req.user.favorites.map(String)));
  app.post('/api/me/favorites/:id', auth, wrap(async (req, res) => {
    const { id } = req.params;
    if (!isId(id) || !await Event.exists({ _id: id, ...publicFilter })) throw new HttpError(404, 'Event not found.');
    const eventId = new mongoose.Types.ObjectId(id);
    const updated = await User.findByIdAndUpdate(req.user._id, [{ $set: { favorites: {
      $cond: [{ $in: [eventId, { $ifNull: ['$favorites', []] }] },
        { $setDifference: ['$favorites', [eventId]] }, { $setUnion: [{ $ifNull: ['$favorites', []] }, [eventId]] }]
    } } }], { updatePipeline: true, returnDocument: 'after' });
    res.json(updated.favorites.map(String));
  }));

  app.post('/api/bookings', auth, jsonBody, wrap(async (req, res) => {
    const result = await reserve(parseBooking(req.body), req.user);
    if (result.created) publish(result.event, 'booked');
    res.status(result.created ? 201 : 200).json(result.booking);
  }));
  app.get('/api/me/bookings', auth, wrap(async (req, res) => {
    const rows = await Booking.find({ user: req.user._id }).sort({ createdAt: -1 })
      .populate('event', 'title date time city venue image').lean();
    res.json(rows.map(row => serializeBooking(row)));
  }));
  app.post('/api/bookings/:id/cancel', auth, wrap(async (req, res) => {
    if (!isId(req.params.id)) throw new HttpError(404, 'Booking not found.');
    publish(await cancel(req.params.id, req.user), 'cancelled');
    res.json({ ok: true });
  }));

  app.get('/api/organizer/events', auth, staff, wrap(async (req, res) => {
    res.json((await Event.find(staffFilter(req.user)).sort({ date: 1 }).lean()).map(serializeEvent));
  }));
  app.post('/api/organizer/events', auth, staff, jsonBody, wrap(async (req, res) => {
    const event = serializeEvent(await Event.create({ ...parseEvent(req.body), organizer: req.user._id }));
    publish(event, 'created');
    res.status(201).json(event);
  }));
  app.put('/api/organizer/events/:id', auth, staff, jsonBody, wrap(async (req, res) => {
    if (!isId(req.params.id)) throw new HttpError(404, 'Event not found.');
    const payload = parseEvent(req.body);
    const { event, wasPublished } = await transaction(async session => {
      const existing = await Event.findById(req.params.id).session(session);
      if (!existing || !ownsEvent(existing, req.user)) throw new HttpError(404, 'Event not found.');
      const changes = { ...payload };
      if (await Booking.exists({ event: existing._id, status: { $in: activeBookings } }).session(session)) {
        const activeLayout = existing.ticketTypes.map(tier => [tier.id, tier.price, tier.quantityTotal]);
        const requestedLayout = payload.ticketTypes.map(tier => [tier.id, tier.price, tier.quantityTotal]);
        if (existing.seatingMode !== payload.seatingMode || payload.status !== existing.status
          || JSON.stringify(activeLayout) !== JSON.stringify(requestedLayout)) throw new HttpError(409, 'Seating, prices, capacity and publication are locked while bookings are active.');
        changes.ticketTypes = existing.ticketTypes.map((tier, index) => ({
          ...tier.toObject(), salesOpen: payload.ticketTypes[index].salesOpen, name: payload.ticketTypes[index].name
        }));
      }
      const wasPublished = existing.status === 'published';
      existing.set(changes);
      await existing.save({ session });
      return { event: serializeEvent(existing), wasPublished };
    });
    publish(event, 'updated', wasPublished);
    res.json(event);
  }));
  app.delete('/api/organizer/events/:id', auth, staff, wrap(async (req, res) => {
    if (!isId(req.params.id)) throw new HttpError(404, 'Event not found.');
    const event = await transaction(async session => {
      const existing = await Event.findById(req.params.id).session(session);
      if (!existing || !ownsEvent(existing, req.user)) throw new HttpError(404, 'Event not found.');
      if (await Booking.exists({ event: existing._id, status: { $in: activeBookings } }).session(session)) throw new HttpError(409, 'Cannot delete an event with active bookings.');
      await existing.deleteOne({ session });
      return serializeEvent(existing);
    });
    publish(event, 'deleted');
    res.json({ ok: true });
  }));
  app.get('/api/organizer/bookings', auth, staff, wrap(async (req, res) => {
    const ids = await Event.find(staffFilter(req.user)).distinct('_id');
    const rows = await Booking.find({ event: { $in: ids } }).populate('event', 'title date city venue')
      .populate('user', 'name email').sort({ createdAt: -1 }).lean();
    res.json(rows.map(row => serializeBooking(row)));
  }));
  app.get('/api/organizer/stats', auth, staff, wrap(async (req, res) => {
    const ids = await Event.find(staffFilter(req.user)).distinct('_id');
    const bookings = await Booking.find({ event: { $in: ids } }).lean();
    const active = bookings.filter(row => activeBookings.includes(row.status));
    res.json({ events: ids.length, bookings: bookings.length, active: active.length,
      revenue: active.reduce((sum, row) => sum + Math.round(row.total * 100), 0) / 100,
      checkedIn: bookings.filter(row => row.status === 'checked-in').length });
  }));
  app.post('/api/organizer/checkin', auth, staff, jsonBody, wrap(async (req, res) => {
    const code = typeof req.body.code === 'string' ? req.body.code.trim().toUpperCase() : '';
    if (!/^EH-[A-F\d]{16,32}$/.test(code)) throw new HttpError(400, 'Enter a valid ticket reference.');
    const result = await checkIn(code, req.user);
    publish(result.event, 'checked-in');
    res.json({ ok: true, code, event: result.event.title, quantity: result.quantity });
  }));
  app.get('/api/admin/users', auth, admin, wrap(async (_req, res) => {
    res.json((await User.find().lean()).map(publicUser));
  }));
  app.post('/api/admin/users/:id/activate-organizer', auth, admin, wrap(async (req, res) => {
    if (!isId(req.params.id)) throw new HttpError(404, 'Customer not found.');
    const user = await User.findOneAndUpdate({ _id: req.params.id, role: 'customer' }, { role: 'organizer' }, { returnDocument: 'after' });
    if (!user) throw new HttpError(404, 'Customer not found.');
    res.json(publicUser(user));
  }));
  app.use((_req, _res, next) => next(new HttpError(404, 'Endpoint not found.')));
  app.use((error, _req, res, next) => {
    if (res.headersSent) return next(error);
    if (error.code === 11000) return res.status(409).json({ error: 'This record already exists.' });
    if (error instanceof HttpError || [400, 413, 415].includes(error.status)) {
      return res.status(error.status).json({ error: error instanceof HttpError ? error.message : 'Invalid request body.' });
    }
    console.error('EventHub request failed:', error.name, error.code ?? '');
    res.status(500).json({ error: 'Unexpected server error.' });
  });
  return { app, resolveUser };
}

async function seed() {
  if (process.env.SEED_DEMO_DATA !== 'true') return;
  const accounts = [
    ['EventHub Organizer', process.env.DEMO_ORGANIZER_EMAIL, process.env.DEMO_ORGANIZER_PASSWORD, 'organizer'],
    ['EventHub Admin', process.env.DEMO_ADMIN_EMAIL, process.env.DEMO_ADMIN_PASSWORD, 'admin'],
    ['Demo Customer', process.env.DEMO_CUSTOMER_EMAIL, process.env.DEMO_CUSTOMER_PASSWORD, 'customer']
  ];
  let organizer;
  for (const [name, rawEmail, password, role] of accounts) {
    const email = rawEmail?.trim().toLowerCase();
    if (!email && !password) continue;
    if (!isEmail(email) || !validPassword(password)) throw new Error('Supply valid local demo credentials through the environment.');
    let user = await User.findOne({ email });
    if (!user) user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 12), role });
    if (role === 'organizer' && user.role === 'organizer') organizer = user;
  }
  if (organizer && !await Event.exists({})) {
    await Event.insertMany(seedEvents.map(item => ({
      ...item, organizer: organizer._id, ticketTypes: item.ticketTypes.map(tier => ({ ...tier, quantityTotal: tier.quantityAvailable })),
      capacity: item.ticketTypes.reduce((sum, tier) => sum + tier.quantityAvailable, 0)
    })));
  }
}

async function start({ uri = process.env.MONGODB_URI, secret = process.env.JWT_SECRET,
  port = Number(process.env.PORT ?? 5000), host = '0.0.0.0',
  origins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173').split(',').map(value => value.trim()).filter(Boolean),
  seedData = seed } = {}) {
  if (!secret || secret.length < 32 || secret.startsWith('REPLACE_')) throw new Error('Configure JWT_SECRET with at least 32 random characters.');
  if (!uri) throw new Error('Configure MONGODB_URI for a MongoDB replica set.');
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
  try {
    const topology = await mongoose.connection.db.admin().command({ hello: 1 });
    if (!topology.setName && topology.msg !== 'isdbgrid') throw new Error('A MongoDB replica set is required for transactional reservations.');
    await Promise.all([User.init(), Event.init(), Booking.init()]);
    await migrateInventory();
    await seedData();
    const { attachRealtime } = require('./realtime');
    const { app, resolveUser } = createApp({ secret, origins, publish: (...args) => realtime.publish(...args) });
    const server = http.createServer(app);
    const realtime = attachRealtime({ server, origins, resolveUser });
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(port, host, resolve);
    }).catch(error => { realtime.close(); throw error; });
    return { server, close: async () => {
      realtime.close();
      await new Promise(resolve => server.close(resolve));
      await mongoose.disconnect();
    } };
  } catch (error) {
    await mongoose.disconnect();
    throw error;
  }
}

if (require.main === module) {
  start().then(({ server, close }) => {
    console.log('EventHub API listening on port', server.address().port);
    for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => close().catch(() => { process.exitCode = 1; }));
  }).catch(error => {
    console.error('Cannot start EventHub API:', error.name === 'Error' ? error.message : error.name);
    process.exitCode = 1;
  });
}

module.exports = { createApp, start };
