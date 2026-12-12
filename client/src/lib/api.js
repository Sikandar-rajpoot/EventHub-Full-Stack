import seedEvents from '../data/events.json';
const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
export const isDemo = !API_URL;
const KEYS = { events:'evhub_v2_events', users:'evhub_v2_users', bookings:'evhub_v2_bookings', session:'evhub_v2_session', token:'evhub_v2_token' };
const get = (key, fallback) => { try { const v=JSON.parse(localStorage.getItem(key)); return v ?? fallback; } catch { return fallback; } };
const put = (key,value) => { localStorage.setItem(key,JSON.stringify(value)); return value; };
const copy = item => structuredClone(item);
const makeId = () => 'eh-'+Math.random().toString(36).slice(2,9)+Date.now().toString(36);
const seeded = seedEvents.map(e=>({...e,id:e.slug,organizer:'demo-organizer'}));
const seededUsers = [
 {id:'demo-customer', name:'Demo Customer', email:'customer@eventhub.demo',role:'customer',city:'Lahore',phone:'',favorites:[]},
 {id:'demo-organizer',name:'EventHub Organizer',email:'organizer@eventhub.demo',role:'organizer',city:'Lahore',phone:'',favorites:[]},
 {id:'demo-admin',name:'EventHub Admin',email:'admin@eventhub.demo',role:'admin',city:'Lahore',phone:'',favorites:[]}
];
function init() {
  if(!localStorage.getItem(KEYS.events)) put(KEYS.events, seeded);
  if(!localStorage.getItem(KEYS.users)) put(KEYS.users, seededUsers);
  if(!localStorage.getItem(KEYS.bookings)) put(KEYS.bookings, []);
}
async function request(path, options={}) {
  const token = localStorage.getItem(KEYS.token) || '';
  const response = await fetch(API_URL+path, {
    method: options.method || 'GET',
    headers: {'Content-Type':'application/json', ...(token?{Authorization:`Bearer ${token}`}:{})},
    body: options.body===undefined?undefined:JSON.stringify(options.body)
  });
  const result = await response.json().catch(()=>({}));
  if(!response.ok) throw Error(result.error || `Request failed (${response.status}).`);
  return result;
}
function current() { const s=get(KEYS.session,null);if(!s) return null;return get(KEYS.users,seededUsers).find(u=>u.id===s.id)||null; }
function requireDemo() { const u=current();if(!u)throw Error('Please sign in first.');return u; }
function requireStaff() { const u=requireDemo();if(!['admin','organizer'].includes(u.role))throw Error('Organizer access required.');return u; }
function owned(event,user) { return user.role==='admin'||event.organizer===user.id; }
function normalizeEvent(e) { const t=e.ticketTypes||[];return {...e,id:String(e.id||e._id),price:Math.min(...t.map(x=>x.price))}; }
const findEvent = id => get(KEYS.events,seeded).find(e=>e.id===id);
async function digest(value) { const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));return Array.from(new Uint8Array(buf)).map(v=>v.toString(16).padStart(2,'0')).join(''); }

export const api = {
  async events() { if(!isDemo) return (await request('/api/events')).map(normalizeEvent);init();return copy(get(KEYS.events,seeded).filter(e=>e.status==='published').map(normalizeEvent)); },
  async event(id) {if(!isDemo)return normalizeEvent(await request('/api/events/'+id));init();const e=findEvent(id);if(!e) throw Error('Event not found.');return copy(normalizeEvent(e));},
  async me() {if(!isDemo){if(!localStorage.getItem(KEYS.token)) return null;try{return await request('/api/me');}catch{localStorage.removeItem(KEYS.token);return null;}}init();return copy(current());},
  async login(email,password) {
    if(!isDemo){const res=await request('/api/auth/login',{method:'POST',body:{email,password}});localStorage.setItem(KEYS.token,res.token);return res.user;}
    init();const u=get(KEYS.users,seededUsers).find(x=>x.email===String(email).toLowerCase().trim());
    if(!u)throw Error('Email not found in demo. Try a demo account or register.');
    const verified = u.passwordHash ? await digest(u.salt+password)===u.passwordHash : password==='Demo1234!';
    if(!verified)throw Error('Incorrect email or password.');
    put(KEYS.session,{id:u.id});return copy(u);
  },
  async register(name,email,password) {
    if(!isDemo){const r=await request('/api/auth/register',{method:'POST',body:{name,email,password}});localStorage.setItem(KEYS.token,r.token);return r.user;}
    init();if(String(password).length<8)throw Error('Password must have 8 or more characters.');
    const users=get(KEYS.users,seededUsers);email=String(email).toLowerCase().trim();
    if(users.some(u=>u.email===email))throw Error('Email already registered.');
    const salt=makeId();const u={id:makeId(),name:name.trim(),email,role:'customer',city:'',phone:'',favorites:[],salt,passwordHash:await digest(salt+password)};
    put(KEYS.users,[...users,u]);put(KEYS.session,{id:u.id});return copy(u);
  },
  async logout() {localStorage.removeItem(KEYS.token);localStorage.removeItem(KEYS.session);},
  async updateProfile(values) {
    if(!isDemo)return request('/api/me',{method:'PATCH',body:values});
    const u=requireDemo();const users=get(KEYS.users,seededUsers).map(x=>x.id===u.id?{...x,name:values.name||x.name,city:values.city??x.city,phone:values.phone??x.phone}:x);
    put(KEYS.users,users);return copy(users.find(x=>x.id===u.id));
  },
  async favorites() {if(!isDemo)return request('/api/me/favorites');return copy(requireDemo().favorites||[]);},
  async toggleFavorite(id) {if(!isDemo)return request('/api/me/favorites/'+id,{method:'POST'});const u=requireDemo();const favorites=u.favorites.includes(id)?u.favorites.filter(x=>x!==id):[...u.favorites,id];put(KEYS.users,get(KEYS.users,seededUsers).map(x=>x.id===u.id?{...x,favorites}:x));return favorites;},
  async bookings() {if(!isDemo)return request('/api/me/bookings');const u=requireDemo();return copy(get(KEYS.bookings,[]).filter(b=>b.userId===u.id).reverse());},
  async book({eventId,tierId,quantity,paymentMethod}) {
    if(!isDemo)return request('/api/bookings',{method:'POST',body:{eventId,tierId,quantity,paymentMethod}});
    const u=requireDemo();const n=Number(quantity);if(!Number.isInteger(n)||n<1||n>10)throw Error('Choose 1–10 tickets.');
    if(!['Demo Card','Demo Easypaisa','Demo JazzCash'].includes(paymentMethod))throw Error('Choose a demo payment method.');
    const events=get(KEYS.events,seeded);const event=events.find(e=>e.id===eventId);
    if(!event)throw Error('Event not found.');const tier=event.ticketTypes.find(t=>t.id===tierId);
    if(!tier||tier.quantityAvailable<n)throw Error('Not enough tickets available.');
    tier.quantityAvailable-=n;put(KEYS.events,events);
    const booking={id:makeId(),userId:u.id,user:{name:u.name,email:u.email},event:{...event,id:event.id},eventId:event.id,tierId,tierName:tier.name,quantity:n,unitPrice:tier.price,total:tier.price*n,code:'EH-'+Math.random().toString(36).slice(2,11).toUpperCase(),paymentMethod,paymentStatus:'simulated',status:'confirmed',createdAt:new Date().toISOString()};
    put(KEYS.bookings,[...get(KEYS.bookings,[]),booking]);return copy(booking);
  },
  async cancelBooking(id) {
    if(!isDemo)return request('/api/bookings/'+id+'/cancel',{method:'POST'});
    const u=requireDemo();const bookings=get(KEYS.bookings,[]);const b=bookings.find(x=>x.id===id&&x.userId===u.id&&x.status==='confirmed');if(!b)throw Error('This booking cannot be cancelled.');
    b.status='cancelled';put(KEYS.bookings,bookings);
    const events=get(KEYS.events,seeded);const e=events.find(x=>x.id===b.eventId);const tier=e?.ticketTypes.find(x=>x.id===b.tierId);if(tier){tier.quantityAvailable+=b.quantity;put(KEYS.events,events);}return {ok:true};
  },
  async organizerEvents() {if(!isDemo)return (await request('/api/organizer/events')).map(normalizeEvent);const u=requireStaff();return copy(get(KEYS.events,seeded).filter(e=>owned(e,u)).map(normalizeEvent));},
  async organizerBookings() {
    if(!isDemo)return request('/api/organizer/bookings');const u=requireStaff();const events=get(KEYS.events,seeded);return copy(get(KEYS.bookings,[]).filter(b=>events.some(e=>e.id===b.eventId&&owned(e,u))).reverse());
  },
  async stats() {if(!isDemo)return request('/api/organizer/stats');const b=await api.organizerBookings();const e=await api.organizerEvents();return {events:e.length,bookings:b.length,active:b.filter(x=>x.status!=='cancelled').length,revenue:b.filter(x=>x.status!=='cancelled').reduce((s,x)=>s+x.total,0),checkedIn:b.filter(x=>x.status==='checked-in').length};},
  async saveEvent(data,id) {
    if(!isDemo){return request(id?'/api/organizer/events/'+id:'/api/organizer/events',{method:id?'PUT':'POST',body:data});}
    const u=requireStaff();if(!data.title?.trim()||!data.venue?.trim()||!data.date||!data.ticketTypes?.length)throw Error('Complete title, venue, date and tickets.');
    const events=get(KEYS.events,seeded);const event={...data,id:id||makeId(),organizer:id?(findEvent(id)?.organizer||u.id):u.id,status:'published'};
    if(id){const old=events.find(e=>e.id===id);if(!old||!owned(old,u))throw Error('Not allowed.');const hasBooked=get(KEYS.bookings,[]).some(b=>b.eventId===id&&b.status!=='cancelled');if(hasBooked){const changed=JSON.stringify(old.ticketTypes.map(t=>[t.id,t.price]))!==JSON.stringify(data.ticketTypes.map(t=>[t.id,t.price]));if(changed)throw Error('Cannot change ticket type/pricing after bookings.');event.ticketTypes=old.ticketTypes;}put(KEYS.events,events.map(x=>x.id===id?event:x));}
    else put(KEYS.events,[event,...events]);return copy(event);
  },
  async deleteEvent(id) {
    if(!isDemo)return request('/api/organizer/events/'+id,{method:'DELETE'});
    const u=requireStaff();const e=findEvent(id);if(!e||!owned(e,u))throw Error('Not allowed.');
    if(get(KEYS.bookings,[]).some(b=>b.eventId===id&&b.status!=='cancelled'))throw Error('Cannot delete an event with active bookings.');
    put(KEYS.events,get(KEYS.events,seeded).filter(e=>e.id!==id));return {ok:true};
  },
  async checkin(code) {
    if(!isDemo)return request('/api/organizer/checkin',{method:'POST',body:{code}});
    const u=requireStaff();const bookings=get(KEYS.bookings,[]);const b=bookings.find(b=>b.code===String(code).trim().toUpperCase());if(!b)throw Error('Ticket code not found.');
    const e=findEvent(b.eventId);if(!e||!owned(e,u))throw Error('This ticket is not for your event.');
    if(b.status!=='confirmed')throw Error(b.status==='checked-in'?'Ticket already used.':'Ticket cancelled.');
    b.status='checked-in';b.checkedInAt=new Date().toISOString();put(KEYS.bookings,bookings);return {ok:true,code,event:e.title,quantity:b.quantity};
  },
  async adminUsers() {if(!isDemo)return request('/api/admin/users');const u=requireDemo();if(u.role!=='admin')throw Error('Admin only.');return copy(get(KEYS.users,seededUsers).map(({passwordHash,salt,...rest})=>rest));}
};
