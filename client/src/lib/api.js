import seedEvents from '../data/events.json';
import { BOOKING_LIMIT, PAYMENT_METHODS, SEATING_LIMIT, holdsTickets, inventory, isStaff, seatMap } from './ticketing.js';
export const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
export const isDemo = !API_URL;
export const mediaUrl = value => !isDemo && value?.startsWith('/api/media/') ? API_URL + value : value;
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
  const events = get(KEYS.events, seeded);
  if (events.some(event => event.ticketTypes.some(tier => tier.quantityTotal == null))) {
    const bookings = get(KEYS.bookings, []);
    put(KEYS.events, events.map(event => {
      const counts = inventory(event, bookings);
      return { ...event, ticketTypes: event.ticketTypes.map((tier, index) => ({ ...tier, quantityTotal: counts.tiers[index].total })) };
    }));
  }
}
async function request(path, options={}) {
  const token = options.public ? '' : localStorage.getItem(KEYS.token) || '';
  const contentType = options.file?.type ?? (options.body === undefined ? null : 'application/json');
  const response = await fetch(API_URL+path, {
    method: options.method || 'GET',
    headers: { ...(contentType ? { 'Content-Type': contentType } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: options.file ?? (options.body===undefined?undefined:JSON.stringify(options.body))
  });
  const result = await response.json().catch(()=>({}));
  if (!response.ok) {
    const error = Error(result.error || `Request failed (${response.status}).`);
    error.status = response.status;
    throw error;
  }
  return result;
}
function current() { const s=get(KEYS.session,null);if(!s) return null;return get(KEYS.users,seededUsers).find(u=>u.id===s.id)||null; }
const publicDemoUser = user => user ? {
  id: user.id, name: user.name, email: user.email, role: user.role, city: user.city,
  phone: user.phone, favorites: [...(user.favorites ?? [])]
} : null;
function requireDemo() { const u=current();if(!u)throw Error('Please sign in first.');return u; }
function requireStaff() { const u=requireDemo();if(!isStaff(u))throw Error('Organiser access required.');return u; }
function owned(event,user) { return user.role==='admin'||event.organizer===user.id; }
function normalizeEvent(e) { const t=e.ticketTypes||[];return {...e,id:String(e.id||e._id),price:t.length?Math.min(...t.map(x=>x.price)):0}; }
function demoEvent(event, bookings) {
  const active = bookings.filter(booking => booking.eventId === event.id && holdsTickets(booking));
  const tiers = event.ticketTypes.map(tier => {
    const quantityBooked = active.filter(booking => booking.tierId === tier.id).reduce((sum, booking) => sum + booking.quantity, 0);
    return { ...tier, quantityBooked, quantityAvailable: Math.max(0, tier.quantityTotal - quantityBooked) };
  });
  return normalizeEvent({ ...event, ticketTypes: tiers, bookedSeats: active.flatMap(booking => booking.seatIds ?? []) });
}
const findEvent = id => get(KEYS.events,seeded).find(e=>e.id===id);
async function digest(value) { const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));return Array.from(new Uint8Array(buf)).map(v=>v.toString(16).padStart(2,'0')).join(''); }
const writeDemo = callback => globalThis.navigator?.locks
  ? globalThis.navigator.locks.request('eventhub-demo-storage', callback)
  : callback();

async function registerDemo(name, email, password, role) {
  if (String(name).trim().length < 2 || String(password).length < 8) throw Error('Enter your name and a password with at least 8 characters.');
  const salt = makeId();
  const passwordHash = await digest(salt + password);
  return writeDemo(() => {
    init();
    const users = get(KEYS.users, seededUsers);
    email = String(email).toLowerCase().trim();
    if (users.some(user => user.email === email)) throw Error('Email already registered. Sign in with that account or use another email.');
    const user = { id: makeId(), name: name.trim(), email, role, city: '', phone: '', favorites: [], salt, passwordHash };
    put(KEYS.users, [...users, user]);
    put(KEYS.session, { id: user.id });
    return publicDemoUser(user);
  });
}

export const api = {
  sessionToken: () => localStorage.getItem(KEYS.token),
  uploadImage: file => request('/api/organizer/media', { method: 'POST', file }),
  adminMessages: before => request('/api/admin/contact' + (before ? '?before=' + encodeURIComponent(before) : '')),
  updateMessage: (id, status) => request('/api/admin/contact/' + id, { method: 'PATCH', body: { status } }),
  cancelAsAdmin: id => request('/api/admin/bookings/' + id + '/cancel', { method: 'POST' }),
  async submitContact(details) {
    if (isDemo) throw Error('Submitting messages requires connected mode.');
    const result = await request('/api/contact', { method: 'POST', body: details });
    if (!/^[a-f\d]{24}$/i.test(result.reference)) throw Error('The server did not confirm that your message was saved.');
    return result.reference;
  },
  async events() { if(!isDemo) return (await request('/api/events', { public: true })).map(normalizeEvent);init();const bookings=get(KEYS.bookings,[]);return copy(get(KEYS.events,seeded).filter(e=>e.status==='published').map(e=>demoEvent(e,bookings))); },
  async event(id) {if(!isDemo)return normalizeEvent(await request('/api/events/'+id, { public: true }));init();const e=findEvent(id);if(e?.status!=='published') throw Error('Event not found.');return copy(demoEvent(e,get(KEYS.bookings,[])));},
  async me() {
    if (isDemo) { init(); return publicDemoUser(current()); }
    if (!localStorage.getItem(KEYS.token)) return null;
    try {
      return await request('/api/me');
    } catch (error) {
      if (error.status !== 401) throw error;
      localStorage.removeItem(KEYS.token);
      return null;
    }
  },
  async login(email,password,organizerOnly=false) {
    const checkRole = user => {
      if (organizerOnly && !isStaff(user)) throw Error('This is a customer account. Sign in with an organiser account to create events.');
    };
    if(!isDemo){const res=await request('/api/auth/login',{method:'POST',body:{email,password,accountType:organizerOnly?'organizer':'customer'}});checkRole(res.user);localStorage.setItem(KEYS.token,res.token);return res.user;}
    init();const u=get(KEYS.users,seededUsers).find(x=>x.email===String(email).toLowerCase().trim());
    if(!u)throw Error('Email not found in demo. Try a demo account or register.');
    const verified = u.passwordHash ? await digest(u.salt+password)===u.passwordHash : password==='Demo1234!';
    if(!verified)throw Error('Incorrect email or password.');
    checkRole(u);
    put(KEYS.session,{id:u.id});return publicDemoUser(u);
  },
  async register(name,email,password) {
    if(!isDemo){const r=await request('/api/auth/register',{method:'POST',body:{name,email,password}});localStorage.setItem(KEYS.token,r.token);return r.user;}
    return registerDemo(name,email,password,'customer');
  },
  async registerOrganizer({ name, email, password, confirm, organizationName, phone, city }) {
    if(!isDemo) {
      const { user } = await request('/api/auth/register', { method: 'POST', body: {
        name, email, password, confirmPassword: confirm, organizationName, phone, city, accountType: 'organizer'
      } });
      return user;
    }
    return registerDemo(name,email,password,'organizer');
  },
  async logout() {localStorage.removeItem(KEYS.token);localStorage.removeItem(KEYS.session);},
  async updateProfile(values) {
    if(!isDemo)return request('/api/me',{method:'PATCH',body:values});
    const u=requireDemo();const users=get(KEYS.users,seededUsers).map(x=>x.id===u.id?{...x,name:values.name||x.name,city:values.city??x.city,phone:values.phone??x.phone}:x);
    put(KEYS.users,users);return publicDemoUser(users.find(x=>x.id===u.id));
  },
  async favorites() {if(!isDemo)return request('/api/me/favorites');return copy(requireDemo().favorites||[]);},
  async toggleFavorite(id) {if(!isDemo)return request('/api/me/favorites/'+id,{method:'POST'});const u=requireDemo();const favorites=u.favorites.includes(id)?u.favorites.filter(x=>x!==id):[...u.favorites,id];put(KEYS.users,get(KEYS.users,seededUsers).map(x=>x.id===u.id?{...x,favorites}:x));return favorites;},
  async bookings() {if(!isDemo)return request('/api/me/bookings');const u=requireDemo();return copy(get(KEYS.bookings,[]).filter(b=>b.userId===u.id).reverse());},
  async book({eventId,tierId,quantity,paymentMethod,seatIds=[],attendee,requestId}) {
    if(!isDemo)return request('/api/bookings',{method:'POST',body:{eventId,tierId,quantity,paymentMethod,seatIds,attendee,requestId}});
    return writeDemo(() => {
      init();
      const user = requireDemo();
      const n = Number(quantity);
      if (!Number.isInteger(n) || n < 1 || n > BOOKING_LIMIT) throw Error(`Choose 1 to ${BOOKING_LIMIT} tickets.`);
      if (!PAYMENT_METHODS.includes(paymentMethod)) throw Error('Choose a demo payment method.');
      const name = String(attendee?.name ?? user.name).trim();
      const email = String(attendee?.email ?? user.email).trim();
      if (name.length < 2 || name.length > 100 || email.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw Error('Enter an attendee name and valid email address.');
      }
      const storedEvent = findEvent(eventId);
      if (storedEvent?.status !== 'published') throw Error('This event is unavailable.');
      const bookings = get(KEYS.bookings, []);
      const event = demoEvent(storedEvent, bookings);
      const tier = event.ticketTypes.find(ticket => ticket.id === tierId);
      if (!tier || tier.salesOpen === false || tier.quantityAvailable < n) throw Error('There are not enough tickets available in this category.');
      if (event.seatingMode === 'reserved') {
        const available = new Set(seatMap(event, tierId).filter(seat => seat.state === 'available').map(seat => seat.id));
        if (seatIds.length !== n || new Set(seatIds).size !== n || seatIds.some(id => !available.has(id))) {
          throw Error('A selected seat is no longer available. Choose your seats again.');
        }
      } else if (seatIds.length) {
        throw Error('This event uses general admission.');
      }
      const { title, date, time, city, venue, image } = event;
      const booking = {
        id: makeId(), userId: user.id, user: { name: user.name, email: user.email },
        attendee: { name, email }, event: { id: eventId, title, date, time, city, venue, image },
        eventId, tierId, tierName: tier.name, seatIds, quantity: n, unitPrice: tier.price,
        total: tier.price * n, code: 'EH-' + crypto.randomUUID().replaceAll('-', '').toUpperCase(),
        paymentMethod, paymentStatus: 'simulated', status: 'confirmed', createdAt: new Date().toISOString()
      };
      put(KEYS.bookings, [...bookings, booking]);
      return copy(booking);
    });
  },
  async cancelBooking(id) {
    if(!isDemo)return request('/api/bookings/'+id+'/cancel',{method:'POST'});
    return writeDemo(() => {
      init();
      const u=requireDemo();const bookings=get(KEYS.bookings,[]);const b=bookings.find(x=>x.id===id&&x.userId===u.id&&x.status==='confirmed');if(!b)throw Error('This booking cannot be cancelled.');
      b.status='cancelled';put(KEYS.bookings,bookings);return {ok:true};
    });
  },
  async organizerEvents() {if(!isDemo)return (await request('/api/organizer/events')).map(normalizeEvent);init();const u=requireStaff();const bookings=get(KEYS.bookings,[]);return copy(get(KEYS.events,seeded).filter(e=>owned(e,u)).map(e=>demoEvent(e,bookings)));},
  async organizerBookings() {
    if(!isDemo)return request('/api/organizer/bookings');const u=requireStaff();const events=get(KEYS.events,seeded);return copy(get(KEYS.bookings,[]).filter(b=>events.some(e=>e.id===b.eventId&&owned(e,u))).reverse());
  },
  async stats() {if(!isDemo)return request('/api/organizer/stats');const b=await api.organizerBookings();const e=await api.organizerEvents();return {events:e.length,bookings:b.length,active:b.filter(x=>x.status!=='cancelled').length,revenue:b.filter(x=>x.status!=='cancelled').reduce((s,x)=>s+x.total,0),checkedIn:b.filter(x=>x.status==='checked-in').length};},
  async saveEvent(data,id) {
    if(!isDemo){return request(id?'/api/organizer/events/'+id:'/api/organizer/events',{method:id?'PUT':'POST',body:data});}
    return writeDemo(() => {
      init();
      const user = requireStaff();
      const events = get(KEYS.events, seeded);
      const previous = id ? events.find(event => event.id === id) : null;
      if (id && (!previous || !owned(previous, user))) throw Error('You cannot manage this event.');
      const status = data.status === 'draft' ? 'draft' : 'published';
      const { title, description, category, city, venue, address, location, date, time, endTime,
        image, gallery, organizerName, featured, seatingMode, capacity } = data;
      const event = {
        title, description, category, city, venue, address, location, date, time, endTime, image,
        gallery, organizerName, featured, seatingMode, capacity, status, id: id || makeId(),
        organizer: previous?.organizer ?? user.id
      };
      if (!event.title?.trim()) throw Error('Enter an event title.');
      if (status === 'published' && (!event.venue?.trim() || !event.date || !data.ticketTypes?.length)) throw Error('Complete the event venue, date and tickets before publishing.');
      event.ticketTypes = data.ticketTypes.map(({ id: key, name, price, quantityTotal, salesOpen }) => {
        if (!key || !Number.isFinite(price) || price < 0 || !Number.isInteger(quantityTotal) || quantityTotal < 0) throw Error('Enter valid ticket quantities and prices.');
        return { id: key, name, price, quantityTotal, salesOpen };
      });
      const total = event.ticketTypes.reduce((sum, tier) => sum + tier.quantityTotal, 0);
      if (total !== capacity || new Set(event.ticketTypes.map(tier => tier.id)).size !== event.ticketTypes.length) {
        throw Error('Set unique ticket categories whose quantities add up to the event capacity.');
      }
      if (event.seatingMode === 'reserved' && total > SEATING_LIMIT) throw Error(`Numbered seating supports up to ${SEATING_LIMIT} seats.`);
      const bookings = get(KEYS.bookings, []);
      if (previous && bookings.some(booking => booking.eventId === id && holdsTickets(booking))) {
        const layout = item => item.ticketTypes.map(tier => [tier.id, tier.price, tier.quantityTotal]);
        if ((previous.seatingMode ?? 'general') !== event.seatingMode || JSON.stringify(layout(previous)) !== JSON.stringify(layout(event))) {
          throw Error('Seating, ticket quantities and prices are locked while reservations are active.');
        }
      }
      put(KEYS.events, id ? events.map(item => item.id === id ? event : item) : [event, ...events]);
      return copy(demoEvent(event, bookings));
    });
  },
  async deleteEvent(id) {
    if(!isDemo)return request('/api/organizer/events/'+id,{method:'DELETE'});
    return writeDemo(() => {
      const user = requireStaff();
      const event = findEvent(id);
      if (!event || !owned(event, user)) throw Error('You cannot manage this event.');
      if (get(KEYS.bookings, []).some(booking => booking.eventId === id && holdsTickets(booking))) throw Error('Cannot delete an event with active bookings.');
      put(KEYS.events, get(KEYS.events, seeded).filter(item => item.id !== id));
      return { ok: true };
    });
  },
  async checkin(code) {
    if(!isDemo)return request('/api/organizer/checkin',{method:'POST',body:{code}});
    return writeDemo(() => {
      const user = requireStaff();
      const bookings = get(KEYS.bookings, []);
      const booking = bookings.find(item => item.code === String(code).trim().toUpperCase());
      if (!booking) throw Error('Ticket code not found.');
      const event = findEvent(booking.eventId);
      if (!event || !owned(event, user)) throw Error('This ticket is not for your event.');
      if (booking.status !== 'confirmed') throw Error(booking.status === 'checked-in' ? 'Ticket already used.' : 'Ticket cancelled.');
      booking.status = 'checked-in';
      booking.checkedInAt = new Date().toISOString();
      put(KEYS.bookings, bookings);
      return { ok: true, code, event: event.title, quantity: booking.quantity };
    });
  },
  async adminUsers() {if(!isDemo)return request('/api/admin/users');const u=requireDemo();if(u.role!=='admin')throw Error('Admin only.');return get(KEYS.users,seededUsers).map(publicDemoUser);},
  async reviewOrganizer(id, status) { return request('/api/admin/users/'+id+'/organizer-application',{method:'PATCH',body:{status}}); }
};
