require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const crypto = require('crypto');
const seedEvents = require('./seed/events.json');

const app = express();
const PORT = Number(process.env.PORT || 5000);
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error('JWT_SECRET must be set to a random value of at least 32 characters in server/.env');
  process.exit(1);
}
const origins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173').split(',').map(s => s.trim());
app.use(cors({ origin: origins }));
app.use(express.json({ limit: '64kb' }));

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['customer', 'organizer', 'admin'], default: 'customer' },
  phone: { type: String, default: '', maxlength: 30 },
  city: { type: String, default: '', maxlength: 60 },
  favorites: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Event' }]
}, { timestamps: true });
const tierSchema = new mongoose.Schema({
  id: { type: String, required: true }, name: { type: String, required: true },
  price: { type: Number, required: true, min: 0 },
  quantityAvailable: { type: Number, required: true, min: 0 }
}, { _id: false });
const eventSchema = new mongoose.Schema({
  title: { type: String, required: true, maxlength: 140 },
  description: { type: String, required: true, maxlength: 3000 },
  category: { type: String, required: true }, city: { type: String, required: true },
  venue: { type: String, required: true }, date: { type: String, required: true },
  time: { type: String, required: true }, image: { type: String, default: '' },
  featured: { type: Boolean, default: false },
  organizerName: { type: String, default: 'EventHub Organizer' },
  organizer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, enum: ['published', 'draft'], default: 'published' },
  ticketTypes: { type: [tierSchema], required: true },
}, { timestamps: true });
const bookingSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
  tierId: { type: String, required: true }, tierName: { type: String, required: true },
  quantity: { type: Number, required: true, min: 1, max: 10 },
  unitPrice: { type: Number, required: true }, total: { type: Number, required: true },
  code: { type: String, required: true, unique: true },
  paymentMethod: { type: String, enum: ['Demo Card', 'Demo Easypaisa', 'Demo JazzCash'], required: true },
  paymentStatus: { type: String, default: 'simulated' },
  status: { type: String, enum: ['confirmed', 'cancelled', 'checked-in'], default: 'confirmed' },
  checkedInAt: Date
}, { timestamps: true });
const User = mongoose.model('User', userSchema);
const Event = mongoose.model('Event', eventSchema);
const Booking = mongoose.model('Booking', bookingSchema);
const serial = event => ({...event, id: String(event._id), ticketTypes: event.ticketTypes.map(t => ({...t, id: t.id}))});
const publicUser = u => ({ id: String(u._id), name: u.name, email: u.email, phone: u.phone, city: u.city, role: u.role, favorites: (u.favorites || []).map(String) });
const issueToken = u => jwt.sign({ id: String(u._id) }, process.env.JWT_SECRET, { expiresIn: '7d' });
const bad = (res, code, message) => res.status(code).json({ error: message });
const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const isEmail = v => typeof v === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const idOk = id => mongoose.isValidObjectId(id);

const authenticate = wrap(async (req, res, next) => {
  const token = (req.headers.authorization || '').replace(/^Bearer /i, '').trim();
  if (!token) return bad(res, 401, 'Please sign in first.');
  let payload;
  try { payload = jwt.verify(token, process.env.JWT_SECRET); }
  catch { return bad(res, 401, 'Your session expired. Please sign in again.'); }
  const user = await User.findById(payload.id);
  if (!user) return bad(res, 401, 'Account not found.');
  req.user = user; next();
});
const organizerOnly = (req, res, next) => ['organizer', 'admin'].includes(req.user.role) ? next() : bad(res, 403, 'Organizer access required.');
const mine = (event, user) => user.role === 'admin' || String(event.organizer) === String(user._id);

app.get('/api/health', (req, res) => res.json({ ok: true, app: 'EventHub API' }));
app.post('/api/auth/register', wrap(async (req, res) => {
  const { name, email, password } = req.body;
  if (typeof name !== 'string' || name.trim().length < 2 || !isEmail(email) || typeof password !== 'string' || password.length < 8)
    return bad(res, 400, 'Name, valid email and password (minimum 8 characters) are required.');
  const normalized = email.trim().toLowerCase();
  if (await User.exists({ email: normalized })) return bad(res, 409, 'Email is already registered.');
  const user = await User.create({ name: name.trim(), email: normalized, passwordHash: await bcrypt.hash(password, 12), role: 'customer' });
  res.status(201).json({ token: issueToken(user), user: publicUser(user) });
}));
app.post('/api/auth/login', wrap(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const user = await User.findOne({ email });
  if (!user || !(await bcrypt.compare(String(req.body.password || ''), user.passwordHash)))
    return bad(res, 401, 'Incorrect email or password.');
  res.json({ token: issueToken(user), user: publicUser(user) });
}));
app.get('/api/me', authenticate, (req,res) => res.json(publicUser(req.user)));
app.patch('/api/me', authenticate, wrap(async (req,res) => {
  for (const key of ['name','phone','city']) if (typeof req.body[key] === 'string') req.user[key] = req.body[key].trim().slice(0, key==='name'?100:60);
  await req.user.save(); res.json(publicUser(req.user));
}));

app.get('/api/events', wrap(async (req,res) => {
  let list = (await Event.find({ status: 'published' }).lean()).map(serial);
  const { q, city, category, sort, minPrice, maxPrice } = req.query;
  if(q) list = list.filter(e => [e.title,e.description,e.city,e.venue,e.category].some(v=>String(v||'').toLowerCase().includes(String(q).toLowerCase())));
  if(city && city!=='All') list = list.filter(e=>e.city===city);
  if(category && category!=='All') list = list.filter(e=>e.category===category);
  if(minPrice !== undefined) list = list.filter(e=>Math.min(...e.ticketTypes.map(t=>t.price))>=Number(minPrice));
  if(maxPrice !== undefined) list = list.filter(e=>Math.min(...e.ticketTypes.map(t=>t.price))<=Number(maxPrice));
  if(sort==='price-low') list.sort((a,b)=>a.ticketTypes[0].price-b.ticketTypes[0].price);
  else if(sort==='price-high') list.sort((a,b)=>b.ticketTypes[0].price-a.ticketTypes[0].price);
  else if(sort==='popular') list.sort((a,b)=>Number(b.featured)-Number(a.featured));
  else list.sort((a,b)=>a.date.localeCompare(b.date));
  res.json(list);
}));
app.get('/api/events/:id', wrap(async (req,res) => {
  if(!idOk(req.params.id)) return bad(res,404,'Event not found.');
  const event = await Event.findById(req.params.id).lean();
  if(!event || event.status!=='published') return bad(res,404,'Event not found.');
  res.json(serial(event));
}));

app.get('/api/me/favorites', authenticate, (req,res) => res.json((req.user.favorites||[]).map(String)));
app.post('/api/me/favorites/:id', authenticate, wrap(async(req,res)=>{
  if(!idOk(req.params.id) || !await Event.exists({_id:req.params.id,status:'published'})) return bad(res,404,'Event not found.');
  const already = req.user.favorites.some(x=>String(x)===req.params.id);
  if(already) req.user.favorites.pull(req.params.id); else req.user.favorites.addToSet(req.params.id);
  await req.user.save();res.json(req.user.favorites.map(String));
}));

app.post('/api/bookings', authenticate, wrap(async (req,res)=>{
  const {eventId,tierId,paymentMethod} = req.body;
  const quantity = Number(req.body.quantity);
  if(!idOk(eventId) || !Number.isInteger(quantity) || quantity<1 || quantity>10) return bad(res,400,'Choose 1 to 10 tickets.');
  if(!['Demo Card','Demo Easypaisa','Demo JazzCash'].includes(paymentMethod)) return bad(res,400,'Choose a demo payment method.');
  const event = await Event.findOne({_id:eventId,status:'published'});
  if(!event) return bad(res,404,'Event not found.');
  const tier = event.ticketTypes.find(t=>t.id===tierId);
  if(!tier) return bad(res,400,'Ticket type not found.');
  const updated = await Event.findOneAndUpdate({ _id:eventId, 'ticketTypes': { $elemMatch: { id: tierId, quantityAvailable: { $gte: quantity } } } }, { $inc: {'ticketTypes.$.quantityAvailable': -quantity} }, { new:true });
  if(!updated) return bad(res,409,'Not enough tickets left.');
  try {
    const booking = await Booking.create({user:req.user._id,event:eventId,tierId,tierName:tier.name,quantity,unitPrice:tier.price,total:tier.price*quantity,code:'EH-'+crypto.randomBytes(8).toString('hex').toUpperCase(),paymentMethod,paymentStatus:'simulated'});
    res.status(201).json({...booking.toObject(),id:String(booking._id),event:serial(event)});
  } catch(err) {
    await Event.updateOne({_id:eventId,'ticketTypes.id':tierId},{$inc:{'ticketTypes.$.quantityAvailable':quantity}});
    throw err;
  }
}));
app.get('/api/me/bookings', authenticate, wrap(async (req,res)=>{
  const rows=await Booking.find({user:req.user._id}).sort({createdAt:-1}).populate('event','title date time city venue image').lean();
  res.json(rows.map(b=>({...b,id:String(b._id)})));
}));
app.post('/api/bookings/:id/cancel', authenticate, wrap(async(req,res)=>{
  if(!idOk(req.params.id)) return bad(res,404,'Booking not found.');
  const booking=await Booking.findOne({_id:req.params.id,user:req.user._id,status:'confirmed'});
  if(!booking) return bad(res,400,'Booking cannot be cancelled.');
  booking.status='cancelled';await booking.save();
  await Event.updateOne({_id:booking.event,'ticketTypes.id':booking.tierId},{$inc:{'ticketTypes.$.quantityAvailable':booking.quantity}});
  res.json({ok:true});
}));

function normalizeEvent(body) {
  const fields=['title','description','category','city','venue','date','time','image','organizerName'];
  const out={};for(const k of fields) out[k]=String(body[k]||'').trim();
  out.featured=Boolean(body.featured);
  out.status=body.status==='draft'?'draft':'published';
  out.ticketTypes=Array.isArray(body.ticketTypes)?body.ticketTypes.map((t,i)=>({id:String(t.id||`tier-${i}`),name:String(t.name||'General'),price:Number(t.price),quantityAvailable:Number(t.quantityAvailable)})):[];
  return out;
}
function validEvent(e) {
  return e.title.length>=3 && e.description.length>=8 && e.category && e.city && e.venue && /^\d{4}-\d\d-\d\d$/.test(e.date) && e.time && e.ticketTypes.length>0 && e.ticketTypes.every(t=>Number.isFinite(t.price)&&t.price>=0&&Number.isInteger(t.quantityAvailable)&&t.quantityAvailable>=0);
}
app.get('/api/organizer/events', authenticate, organizerOnly, wrap(async(req,res)=>{
  const filter=req.user.role==='admin'?{}:{organizer:req.user._id};
  res.json((await Event.find(filter).sort({date:1}).lean()).map(serial));
}));
app.post('/api/organizer/events', authenticate, organizerOnly, wrap(async(req,res)=>{
  const payload=normalizeEvent(req.body);
  if(!validEvent(payload)) return bad(res,400,'Please complete all event details and valid ticket tiers.');
  const e=await Event.create({...payload,organizer:req.user._id});res.status(201).json(serial(e.toObject()));
}));
app.put('/api/organizer/events/:id', authenticate, organizerOnly, wrap(async(req,res)=>{
  if(!idOk(req.params.id)) return bad(res,404,'Event not found.');
  const e=await Event.findById(req.params.id);
  if(!e||!mine(e,req.user)) return bad(res,404,'Event not found.');
  const payload=normalizeEvent(req.body);
  if(!validEvent(payload)) return bad(res,400,'Please complete all event details.');
  // Avoid overwriting ticket inventory on events with bookings.
  const hasBookings=await Booking.exists({event:e._id,status:{$ne:'cancelled'}});
  if(hasBookings) {
    if(JSON.stringify(e.ticketTypes.map(t=>({id:t.id,price:t.price})))!==JSON.stringify(payload.ticketTypes.map(t=>({id:t.id,price:t.price}))))
      return bad(res,409,'Cannot change ticket tier IDs/prices after confirmed bookings.');
    delete payload.ticketTypes;
  }
  Object.assign(e,payload);await e.save();res.json(serial(e.toObject()));
}));
app.delete('/api/organizer/events/:id', authenticate, organizerOnly, wrap(async(req,res)=>{
  if(!idOk(req.params.id)) return bad(res,404,'Event not found.');
  const e=await Event.findById(req.params.id);
  if(!e||!mine(e,req.user)) return bad(res,404,'Event not found.');
  if(await Booking.exists({event:e._id,status:{$ne:'cancelled'}})) return bad(res,409,'Cannot delete an event with active bookings.');
  await e.deleteOne();res.json({ok:true});
}));
app.get('/api/organizer/bookings', authenticate, organizerOnly, wrap(async(req,res)=>{
  const filter=req.user.role==='admin'?{}:{organizer:req.user._id};
  const ids=(await Event.find(filter).select('_id')).map(e=>e._id);
  const rows=await Booking.find({event:{$in:ids}}).populate('event','title date city venue').populate('user','name email').sort({createdAt:-1}).lean();
  res.json(rows.map(b=>({...b,id:String(b._id)})));
}));
app.get('/api/organizer/stats', authenticate, organizerOnly, wrap(async(req,res)=>{
  const filter=req.user.role==='admin'?{}:{organizer:req.user._id};
  const ids=(await Event.find(filter).select('_id')).map(e=>e._id);
  const bookings=await Booking.find({event:{$in:ids}}).lean();
  res.json({events:ids.length,bookings:bookings.length,active:bookings.filter(x=>x.status!=='cancelled').length,revenue:bookings.filter(x=>x.status!=='cancelled').reduce((s,x)=>s+x.total,0),checkedIn:bookings.filter(x=>x.status==='checked-in').length});
}));
app.post('/api/organizer/checkin', authenticate, organizerOnly, wrap(async(req,res)=>{
  const code=String(req.body.code||'').trim().toUpperCase();
  const booking=await Booking.findOne({code});
  if(!booking) return bad(res,404,'Ticket not found.');
  const event=await Event.findById(booking.event);
  if(!event||!mine(event,req.user)) return bad(res,403,'This ticket does not belong to your event.');
  if(booking.status!=='confirmed') return bad(res,409,booking.status==='checked-in'?'Ticket already checked in.':'Ticket cancelled.');
  booking.status='checked-in';booking.checkedInAt=new Date();await booking.save();
  res.json({ok:true,code,event:event.title,quantity:booking.quantity});
}));
app.get('/api/admin/users', authenticate, (req,res,next)=>req.user.role==='admin'?next():bad(res,403,'Admin only.'), wrap(async(req,res)=>{
  res.json((await User.find().select('-passwordHash').lean()).map(publicUser));
}));

app.use((err,req,res,next)=>{
  if(err && err.code===11000) return bad(res,409,'This value already exists.');
  console.error(err);
  bad(res,500,'Unexpected server error.');
});

async function seed() {
  if(process.env.SEED_DEMO_DATA!=='true') return;
  const credentials=[
    ['EventHub Organizer',process.env.DEMO_ORGANIZER_EMAIL,process.env.DEMO_ORGANIZER_PASSWORD,'organizer'],
    ['EventHub Admin',process.env.DEMO_ADMIN_EMAIL,process.env.DEMO_ADMIN_PASSWORD,'admin'],
    ['Demo Customer','customer@eventhub.demo','Demo1234!','customer']
  ];
  let organizer;
  for(const [name,email,password,role] of credentials) {
    if(!email||!password) continue;
    let user=await User.findOne({email});
    if(!user) user=await User.create({name,email,passwordHash:await bcrypt.hash(password,12),role});
    if(role==='organizer') organizer=user;
  }
  if(organizer && !(await Event.exists({}))) {
    await Event.insertMany(seedEvents.map(x=>({...x,organizer:organizer._id})));
    console.log('Seeded',seedEvents.length,'demo events');
  }
}
(async()=>{
  try {
    await mongoose.connect(process.env.MONGODB_URI||'mongodb://127.0.0.1:27017/eventhub');
    await seed();
    app.listen(PORT,()=>console.log(`EventHub API at http://localhost:${PORT}`));
  } catch(err) {console.error('Cannot start API:',err.message);process.exit(1);}
})();
