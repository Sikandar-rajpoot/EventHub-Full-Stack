import React, { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'react-qr-code';
import {
  ArrowRight, ArrowLeft, CalendarDays, MapPin, Search, Ticket, UserRound, Menu, X,
  Heart, Sparkles, SlidersHorizontal, Clock3, ChevronDown, ShieldCheck, BadgeCheck,
  Instagram, Facebook, Music2, Users, Mic2, Map, CreditCard, CheckCircle2, Minus,
  Plus, Trash2, Edit3, Download, Bookmark, LayoutDashboard, ChartNoAxesCombined,
  LogOut, QrCode, ListFilter, Compass, Star, CircleHelp, Eye, RotateCcw, Send,
  Check, AlertCircle, LoaderCircle, Wallet, Navigation, Headphones, Smartphone,
  MapPinned, Landmark, Utensils, Camera, Trophy, BriefcaseBusiness, Palette,
  WandSparkles, TrendingUp, TicketCheck, Mail, Shield, Pencil, CalendarCheck
} from 'lucide-react';
import { api, isDemo } from './lib/api.js';

const money = n => `PKR ${Number(n||0).toLocaleString('en-PK')}`;
const dateLabel = str => { try { return new Date(str+'T12:00:00').toLocaleDateString('en-PK',{month:'short',day:'numeric',year:'numeric'}); } catch { return str; } };
const categories = [
  {name:'Music', icon:Music2,subtitle:'Live performances'},
  {name:'Technology',icon:Sparkles,subtitle:'Ideas & innovation'},
  {name:'Food',icon:Utensils,subtitle:'Tastes & festivals'},
  {name:'Sports',icon:Trophy,subtitle:'Action & energy'},
  {name:'Workshop',icon:Palette,subtitle:'Learn something new'},
  {name:'Family',icon:Users,subtitle:'Fun for everyone'},
  {name:'Business',icon:BriefcaseBusiness,subtitle:'Meet & connect'},
  {name:'Arts',icon:Camera,subtitle:'Culture & creativity'}
];
const cities = ['All','Lahore','Karachi','Islamabad','Faisalabad'];
const blankEvent = () => ({title:'',description:'',category:'Music',city:'Lahore',venue:'',date:'',time:'18:00',image:'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=1200&q=85',organizerName:'EventHub Organizer',featured:false,ticketTypes:[{id:'general',name:'General Admission',price:1500,quantityAvailable:100},{id:'vip',name:'VIP Experience',price:3000,quantityAvailable:30}]});
function App() {
  const [route,setRoute] = useState(window.location.hash.slice(1)||'/');
  const [events,setEvents] = useState([]);
  const [user,setUser] = useState(null);
  const [favorites,setFavorites] = useState([]);
  const [bookings,setBookings] = useState([]);
  const [staffEvents,setStaffEvents] = useState([]);
  const [staffBookings,setStaffBookings] = useState([]);
  const [staffStats,setStaffStats] = useState(null);
  const [staffUsers,setStaffUsers] = useState([]);
  const [loading,setLoading] = useState(true);
  const [toast,setToast] = useState('');
  const [mobile,setMobile] = useState(false);
  const [afterLogin,setAfterLogin] = useState('/');
  const [search,setSearch] = useState('');
  const [city,setCity] = useState('All');
  const [category,setCategory] = useState('All');
  const [sort,setSort] = useState('soonest');
  const [maxPrice,setMaxPrice] = useState('');
  const [onlyFavorites,setOnlyFavorites] = useState(false);

  useEffect(()=>{
    const handler=()=>{setRoute(window.location.hash.slice(1)||'/');setMobile(false);window.scrollTo({top:0,behavior:'instant'});};
    window.addEventListener('hashchange',handler);return()=>window.removeEventListener('hashchange',handler);
  },[]);
  useEffect(()=>{
    let alive=true;
    Promise.all([api.events(),api.me()]).then(([e,u])=>{if(alive){setEvents(e);setUser(u);setLoading(false);}}).catch(err=>{if(alive){setLoading(false);setToast(err.message);}});
    return()=>{alive=false;};
  },[]);
  useEffect(()=>{ if(!user){setFavorites([]);setBookings([]);return;}
    api.favorites().then(setFavorites).catch(()=>{});
    api.bookings().then(setBookings).catch(()=>{});
  },[user]);
  useEffect(()=>{
    if(!toast)return;
    const id=setTimeout(()=>setToast(''),4200);return()=>clearTimeout(id);
  },[toast]);
  const nav = path => {setMobile(false);if((window.location.hash.slice(1)||'/')===path){window.scrollTo({top:0,behavior:'smooth'});return;}window.location.hash='#'+path;};
  const notify = message => setToast(message);
  const refreshEvents = async () => setEvents(await api.events());
  const refreshBookings = async () => setBookings(await api.bookings());
  const loadStaff = async () => {
    const [e,b,s]=await Promise.all([api.organizerEvents(),api.organizerBookings(),api.stats()]);
    setStaffEvents(e);setStaffBookings(b);setStaffStats(s);
    if(user?.role==='admin')setStaffUsers(await api.adminUsers());
  };
  useEffect(()=>{if(route.startsWith('/organizer')&&user&&['organizer','admin'].includes(user.role))loadStaff().catch(e=>notify(e.message));},[route,user]);
  const requireLogin = (target='/') => {if(user)return true;setAfterLogin(target);notify('Please sign in to continue.');nav('/login');return false;};
  const handleAuth = async (mode,data) => {
    const u=mode==='register'?await api.register(data.name,data.email,data.password):await api.login(data.email,data.password);
    setUser(u);notify(`Welcome${u.name?' back, '+u.name.split(' ')[0]:''}!`);nav(afterLogin||'/');setAfterLogin('/');
  };
  const logout = async()=>{await api.logout();setUser(null);setBookings([]);setFavorites([]);notify('Signed out.');nav('/');};
  const toggleFavorite=async id=>{if(!requireLogin('/events'))return;try{const list=await api.toggleFavorite(id);setFavorites(list);}catch(err){notify(err.message);}};
  const startCheckout=(id,tier)=>{if(!requireLogin(`/checkout/${id}?tier=${tier}`))return;nav(`/checkout/${id}?tier=${tier}`);};
  const finishBooking=async data=>{const b=await api.book(data);await refreshBookings();await refreshEvents();notify('Demo booking confirmed!');nav('/ticket/'+b.id);};
  const cancelBooking=async id=>{if(!window.confirm('Cancel this booking? The ticket will become invalid.'))return;try{await api.cancelBooking(id);await refreshBookings();await refreshEvents();notify('Booking cancelled.');}catch(err){notify(err.message);}};
  const saveEvent=async (event,id)=>{await api.saveEvent(event,id);await refreshEvents();await loadStaff();notify(id?'Event updated.':'Event created.');nav('/organizer');};
  const deleteEvent=async id=>{if(!window.confirm('Delete this event?'))return;try{await api.deleteEvent(id);await refreshEvents();await loadStaff();notify('Event deleted.');}catch(err){notify(err.message);}};
  const checkin=async code=>{const result=await api.checkin(code);await loadStaff();notify(`Checked in: ${result.event}`);return result;};
  const profileSave=async values=>{const u=await api.updateProfile(values);setUser(u);notify('Profile updated successfully.');};

  const filtered=useMemo(()=>{
    let list=events.filter(e=>{
      const matches=[e.title,e.category,e.city,e.venue,e.description].some(x=>String(x||'').toLowerCase().includes(search.trim().toLowerCase()));
      return matches&&(city==='All'||e.city===city)&&(category==='All'||e.category===category)&&(!maxPrice||e.price<=Number(maxPrice))&&(!onlyFavorites||favorites.includes(e.id));
    });
    if(sort==='price-low')list.sort((a,b)=>a.price-b.price);
    else if(sort==='price-high')list.sort((a,b)=>b.price-a.price);
    else if(sort==='featured')list.sort((a,b)=>Number(b.featured)-Number(a.featured));
    else list.sort((a,b)=>a.date.localeCompare(b.date));
    return list;
  },[events,search,city,category,sort,maxPrice,onlyFavorites,favorites]);

  const detailId=route.startsWith('/event/')?route.split('/')[2]:null;
  const checkoutId=route.startsWith('/checkout/')?route.split('/')[2]?.split('?')[0]:null;
  const ticketId=route.startsWith('/ticket/')?route.split('/')[2]:null;
  const event=events.find(e=>e.id===(detailId||checkoutId));
  const booking=bookings.find(b=>b.id===ticketId);
  const organizerMode=route.startsWith('/organizer');
  const staff=user&&['admin','organizer'].includes(user.role);

  return <div className="app-shell">
    <div className="site-topline"><span><Sparkles size={13}/> YOUR NEXT STORY STARTS HERE</span><span>{isDemo?'INTERACTIVE FRONTEND DEMO':'CONNECTED TO EVENTHUB API'}</span></div>
    <header className="site-header">
      <div className="site-nav contain">
        <button className="brand" onClick={()=>nav('/')} aria-label="EventHub homepage"><span className="brand-star">✳</span>Event<span>Hub</span><b>.</b></button>
        <nav className="desktop-nav" aria-label="Main navigation">
          <button className={route==='/'?'nav-active':''} onClick={()=>nav('/')}>Home</button>
          <button className={route==='/events'?'nav-active':''} onClick={()=>nav('/events')}>Explore events</button>
          <button className={route==='/favorites'?'nav-active':''} onClick={()=>nav('/favorites')}>Saved events</button>
          <button onClick={()=>nav('/tickets')}>My tickets</button>
          {staff&&<button onClick={()=>nav('/organizer')}>Organizer</button>}
        </nav>
        <div className="nav-actions">
          {user?<><button className="nav-user" onClick={()=>nav('/profile')}><UserRound size={16}/><span>{user.name.split(' ')[0]}</span></button><button className="nav-signout" onClick={logout} aria-label="Sign out"><LogOut size={17}/></button></>:<button className="btn btn-coral btn-small" onClick={()=>nav('/login')}>Sign in <ArrowRight size={16}/></button>}
          <button className="hamburger" aria-label="Toggle navigation" onClick={()=>setMobile(!mobile)}>{mobile?<X/>:<Menu/>}</button>
        </div>
      </div>
      {mobile&&<nav className="mobile-nav">{[['Home','/'],['Explore events','/events'],['Saved events','/favorites'],['My tickets','/tickets'],['Profile','/profile'],...(staff?[['Organizer','/organizer']]:[])].map(([label,path])=><button key={path} onClick={()=>nav(path)}>{label}<ArrowRight size={16}/></button>)}</nav>}
    </header>

    <main>
      {loading?<div className="loading-screen"><LoaderCircle className="spin"/><span>Setting the stage...</span></div>:
       route==='/'?<Home events={events} nav={nav} onCategory={c=>{setCategory(c);nav('/events');}} onCity={c=>{setCity(c);nav('/events');}} onBook={startCheckout} onFavorite={toggleFavorite} favorites={favorites}/>:
       route==='/events'||route==='/favorites'?<Discover title={route==='/favorites'?'Your saved experiences':'Discover extraordinary experiences'} items={filtered} category={category} setCategory={setCategory} search={search} setSearch={setSearch} city={city} setCity={setCity} sort={sort} setSort={setSort} maxPrice={maxPrice} setMaxPrice={setMaxPrice} onlyFavorites={route==='/favorites'||onlyFavorites} setOnlyFavorites={setOnlyFavorites} nav={nav} favorites={favorites} onFavorite={toggleFavorite} isSavedPage={route==='/favorites'}/>:
       detailId?<EventDetail event={event} nav={nav} onBook={startCheckout} isFavorite={favorites.includes(detailId)} onFavorite={()=>toggleFavorite(detailId)}/>: 
       checkoutId?<Checkout event={event} route={route} user={user} onBook={finishBooking} nav={nav} requireLogin={requireLogin}/>: 
       route==='/tickets'?<MyTickets bookings={bookings} user={user} nav={nav} cancel={cancelBooking}/>: 
       ticketId?<TicketPage booking={booking} nav={nav}/>: 
       route==='/profile'?<Profile user={user} nav={nav} onSave={profileSave} logout={logout}/>: 
       route==='/login'||route==='/register'?<Auth mode={route==='/register'?'register':'login'} nav={nav} onSubmit={handleAuth}/>: 
       organizerMode?(staff?<OrganizerDashboard route={route} nav={nav} user={user} events={staffEvents} bookings={staffBookings} stats={staffStats} users={staffUsers} onSave={saveEvent} onDelete={deleteEvent} onCheckin={checkin}/>:<AccessDenied nav={nav}/>):
       route==='/about'?<About nav={nav}/>:<AccessDenied nav={nav} title="Page not found" />}
    </main>
    <Footer nav={nav}/>
    {toast&&<div className="toast" role="status"><Sparkles size={17}/>{toast}<button onClick={()=>setToast('')} aria-label="Dismiss"><X size={14}/></button></div>}
  </div>;
}

function Home({events,nav,onCategory,onCity,onBook,onFavorite,favorites}) {
  const ticketRef = useRef(null);
  const featured=events.filter(x=>x.featured).slice(0,4);
  return <>
    <section className="hero contain" onPointerMove={e=>{if(e.pointerType!=='mouse'||!ticketRef.current)return;const r=e.currentTarget.getBoundingClientRect();ticketRef.current.style.setProperty('--mx',`${((e.clientX-r.left)/r.width-.5)*12}deg`);ticketRef.current.style.setProperty('--my',`${((e.clientY-r.top)/r.height-.5)*-8}deg`);}} onPointerLeave={()=>{if(ticketRef.current){ticketRef.current.style.setProperty('--mx','0deg');ticketRef.current.style.setProperty('--my','0deg');}}}>
      <div className="hero-photo"/><div className="hero-shade"/><div className="hero-orb hero-orb-a"/><div className="hero-orb hero-orb-b"/>
      <div className="hero-content">
        <div className="eyebrow"><span className="pulse-dot"/> CURATED EXPERIENCES IN PAKISTAN</div>
        <h1>Don't just go out.<br/><em>Feel something.</em></h1>
        <p>Concerts, festivals, workshops and once-in-a-lifetime moments. Your next unforgettable story starts here.</p>
        <div className="hero-buttons"><button className="btn btn-coral btn-large" onClick={()=>nav('/events')}>Explore events <ArrowRight size={19}/></button><span className="hero-smallnote"><Sparkles size={15}/> Discover what moves you</span></div>
      </div>
      <div className="float-ticket" ref={ticketRef} aria-hidden="true">
        <div className="ticket-glint"/><div className="ft-top"><span>✳ EVENTHUB</span><b>VIP ACCESS</b></div><div className="ft-art"><Sparkles size={68} strokeWidth={1.5}/></div>
        <span className="ft-kicker">LIVE THE MOMENT</span><strong>YOUR NEXT EXPERIENCE</strong><small>DISCOVER • BOOK • ENJOY</small><div className="ft-end"><span>ADMIT ONE</span><span>✳ EH / 2026</span></div>
      </div>
      <div className="hero-bottom"><span>01 / DISCOVER YOUR SCENE</span><span>LIVE EXPERIENCES · REAL MEMORIES</span></div>
    </section>
    <section className="search-ribbon contain"><div><span className="mini-label">FIND YOUR NEXT EVENT</span><h2>What are you in the mood for?</h2></div><div className="ribbon-actions"><button onClick={()=>nav('/events')}><Search size={18}/> Search events <ArrowRight size={18}/></button></div></section>
    <section className="section contain"><SectionHeader kicker="HANDPICKED FOR YOU" title="Featured experiences" subtitle="The events everyone will be talking about." action={()=>nav('/events')}/><div className="event-grid">{featured.map(e=><EventCard key={e.id} event={e} nav={nav} onFavorite={onFavorite} isFavorite={favorites.includes(e.id)}/>)}</div></section>
    <section className="section contain"><SectionHeader kicker="PICK YOUR PASSION" title="Explore by category" subtitle="Something unforgettable for every kind of person."/><div className="category-grid">{categories.map(({name,subtitle,icon:Icon},i)=><button key={name} className={'category-card cat-'+i} onClick={()=>onCategory(name)}><span className="cat-icon"><Icon size={22}/></span><b>{name}</b><small>{subtitle}</small><ArrowRight className="cat-arrow" size={17}/></button>)}</div></section>
    <section className="section contain"><SectionHeader kicker="COMING UP" title="Don't miss these moments" subtitle="Explore exciting events happening near you." action={()=>nav('/events')}/><div className="event-grid">{events.slice(3,9).map(e=><EventCard key={e.id} event={e} nav={nav} onFavorite={onFavorite} isFavorite={favorites.includes(e.id)}/>)}</div></section>
    <section className="section contain"><SectionHeader kicker="YOUR CITY, YOUR EVENTS" title="Explore popular cities"/><div className="city-grid">{[['Lahore','https://images.unsplash.com/photo-1596211486633-7e9e99a2e763?w=900&q=85'],['Karachi','https://images.unsplash.com/photo-1627556704290-e17d7b18345f?w=900&q=85'],['Islamabad','https://images.unsplash.com/photo-1571568586639-7f2c26d60823?w=900&q=85'],['Faisalabad','https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=900&q=85']].map(([c,img])=><button key={c} className="city-card" onClick={()=>onCity(c)}><img src={img} alt="" loading="lazy"/><div><MapPin size={18}/><b>{c}</b><span>Explore events <ArrowRight size={15}/></span></div></button>)}</div></section>
    <section className="how-it-works contain"><div><span className="mini-label">BOOKING MADE SIMPLE</span><h2>Three steps to your next memory.</h2><p>Explore, choose your ticket, and get your digital pass. No unnecessary complications.</p></div><div className="how-cards">{[[Search,'01','Discover','Find exciting events by location, interest and budget.'],[Ticket,'02','Book tickets','Choose your ticket category and quantity.'],[QrCode,'03','Show up','Use your QR e-ticket for demo check-in.']].map(([Icon,num,title,sub])=><div className="how-card" key={num}><Icon size={26}/><span>{num}</span><b>{title}</b><p>{sub}</p></div>)}</div></section>
    <section className="cta contain"><div><span className="mini-label">LET'S MAKE MEMORIES</span><h2>Your next experience is waiting<span>.</span></h2><p>Find local concerts, meetups, festivals, and more. Make every weekend count.</p></div><button className="btn btn-coral" onClick={()=>nav('/events')}>Find events <ArrowRight size={18}/></button></section>
  </>;
}
function SectionHeader({kicker,title,subtitle,action}) {return <div className="section-head"><div><span className="mini-label">{kicker}</span><h2>{title}<span>.</span></h2>{subtitle&&<p>{subtitle}</p>}</div>{action&&<button className="text-action" onClick={action}>View all events <ArrowRight size={17}/></button>}</div>}
function EventCard({event,nav,onFavorite,isFavorite}) {return <article className="event-card"><div className="card-cover"><button className="card-image-btn" onClick={()=>nav('/event/'+event.id)} aria-label={'View '+event.title}><img src={event.image} alt={event.title} loading="lazy"/></button><span className="category-pill">{event.category}</span><button className={'heart-btn '+(isFavorite?'hearted':'')} onClick={()=>onFavorite(event.id)} aria-label={isFavorite?'Remove saved event':'Save event'}><Heart size={17} fill={isFavorite?'currentColor':'none'}/></button></div><div className="card-body"><div className="card-date"><CalendarDays size={14}/>{dateLabel(event.date)} <span>·</span> <MapPin size={13}/>{event.city}</div><h3><button onClick={()=>nav('/event/'+event.id)}>{event.title}</button></h3><div className="card-foot"><div><small>STARTING FROM</small><strong>{money(event.price)}</strong></div><button onClick={()=>nav('/event/'+event.id)}>View tickets <ArrowRight size={16}/></button></div></div></article>}
function Discover({title,items,category,setCategory,search,setSearch,city,setCity,sort,setSort,maxPrice,setMaxPrice,onlyFavorites,setOnlyFavorites,nav,favorites,onFavorite,isSavedPage}) {
  return <div className="contain page-space"><div className="page-title"><span className="mini-label">YOUR WORLD OF EXPERIENCES</span><h1>{title}<span>.</span></h1><p>Find your people. Pick your moment. Book something memorable.</p></div>
    <div className="discovery-layout"><aside className="filters-panel"><div className="filters-head"><span><SlidersHorizontal size={18}/> Filters</span><button onClick={()=>{setSearch('');setCity('All');setCategory('All');setMaxPrice('');setSort('soonest');setOnlyFavorites(false);}}>Clear all</button></div>
      <label>Search events</label><div className="input-with-icon"><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Event, venue, city..."/></div>
      <label>City</label><select value={city} onChange={e=>setCity(e.target.value)}>{cities.map(c=><option key={c}>{c}</option>)}</select>
      <label>Category</label><div className="filter-cats">{['All',...categories.map(c=>c.name)].map(c=><button key={c} className={category===c?'active':''} onClick={()=>setCategory(c)}>{c}</button>)}</div>
      <label>Maximum ticket price</label><select value={maxPrice} onChange={e=>setMaxPrice(e.target.value)}><option value="">Any price</option><option value="1000">Under PKR 1,000</option><option value="1500">Under PKR 1,500</option><option value="2000">Under PKR 2,000</option><option value="3000">Under PKR 3,000</option></select>
      {!isSavedPage&&<label className="checkbox-line"><input type="checkbox" checked={onlyFavorites} onChange={e=>setOnlyFavorites(e.target.checked)}/> Only saved events</label>}
      <div className="filter-note"><ShieldCheck size={20}/><p>Every booking here is a clearly labeled project demo, not a paid ticket.</p></div>
    </aside>
    <section className="discovery-results"><div className="results-bar"><div><b>{items.length} events found</b><p>{isSavedPage?'Your bookmarked experiences':'Discover events across Pakistan'}</p></div><label>Sort by <select value={sort} onChange={e=>setSort(e.target.value)}><option value="soonest">Date: soonest</option><option value="featured">Featured</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option></select></label></div>
      {items.length?<div className="event-grid results-grid">{items.map(e=><EventCard key={e.id} event={e} nav={nav} onFavorite={onFavorite} isFavorite={favorites.includes(e.id)}/>)}</div>:<Empty icon={Search} title="No matching events" text="Try a different city, category or search term." action={()=>{setSearch('');setCity('All');setCategory('All');setMaxPrice('');setOnlyFavorites(false);}} actionText="Reset filters"/>}
    </section></div>
  </div>;
}
function EventDetail({event,nav,onBook,isFavorite,onFavorite}) {
  const [tier,setTier]=useState('general');
  useEffect(()=>{if(event)setTier(event.ticketTypes[0]?.id||'general');},[event?.id]);
  if(!event)return <Empty icon={CalendarDays} title="Event not found" text="It may have been removed." action={()=>nav('/events')} actionText="Browse events"/>;
  const selected=event.ticketTypes.find(t=>t.id===tier);
  return <div className="contain detail-page"><button className="back-link" onClick={()=>nav('/events')}><ArrowLeft size={17}/> Back to events</button><div className="detail-cover"><img src={event.image} alt={event.title}/><div className="detail-cover-fade"/><div className="detail-cover-title"><span className="category-pill static-pill">{event.category}</span><h1>{event.title}</h1><div><CalendarDays size={16}/>{dateLabel(event.date)}<MapPin size={16}/>{event.city}</div></div></div>
    <div className="detail-grid"><div className="detail-main"><div className="detail-chips"><span><CalendarDays size={16}/>{dateLabel(event.date)}</span><span><Clock3 size={16}/>{event.time}</span><span><MapPin size={16}/>{event.city}</span></div><div className="white-panel"><div className="panel-eyebrow">ABOUT THE EXPERIENCE</div><h2>More than just an event.</h2><p className="bodycopy">{event.description}</p><p className="bodycopy">Bring your friends and join an unforgettable experience. Each ticket is valid for the event date and category selected at booking.</p></div><div className="white-panel"><div className="panel-eyebrow">WHERE IT HAPPENS</div><h2>Venue & location</h2><div className="venue-row"><span><MapPinned size={24}/></span><div><b>{event.venue}</b><p>{event.city}, Pakistan</p></div></div><a className="outline-action" target="_blank" rel="noreferrer" href={'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(event.venue+', '+event.city+', Pakistan')}><Navigation size={17}/> View venue on Google Maps</a></div><div className="white-panel"><div className="panel-eyebrow">EVENT ORGANIZER</div><h2>Hosted by {event.organizerName||'EventHub Organizer'}</h2><p className="bodycopy">Contact the organizer for event-specific schedules and entry rules. This EventHub sample is for academic demonstration.</p></div></div>
    <aside className="detail-sidebar"><div className="booking-widget"><div className="panel-eyebrow">CHOOSE YOUR EXPERIENCE</div><h2>Select tickets</h2><div className="ticket-tier-list">{event.ticketTypes.map(t=><button key={t.id} className={'tier-row '+(tier===t.id?'selected':'')} onClick={()=>setTier(t.id)} disabled={t.quantityAvailable<1}><span className="tier-radio">{tier===t.id&&<Check size={13}/>}</span><span className="tier-info"><b>{t.name}</b><small>{t.quantityAvailable>0?`${t.quantityAvailable} available`:'Sold out'}</small></span><strong>{money(t.price)}</strong></button>)}</div><div className="widget-total"><span>Starting at</span><strong>{money(selected?.price||event.price)}</strong></div><button className="btn btn-coral btn-block" disabled={!selected||selected.quantityAvailable===0} onClick={()=>onBook(event.id,tier)}>Continue to booking <ArrowRight size={18}/></button><button className="save-event-action" onClick={onFavorite}><Heart size={17} fill={isFavorite?'currentColor':'none'}/>{isFavorite?'Saved to favorites':'Save this event'}</button><div className="checkout-note"><ShieldCheck size={17}/> Demo bookings only — no real payment collected</div></div></aside></div>
  </div>;
}
function Checkout({event,route,user,onBook,nav,requireLogin}) {
  const params=new URLSearchParams(route.split('?')[1]||'');
  const [tierId,setTierId]=useState(params.get('tier')||'general');
  const [quantity,setQuantity]=useState(1);
  const [method,setMethod]=useState('Demo Card');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  useEffect(()=>{setTierId(params.get('tier')||'general');setQuantity(1);},[event?.id]);
  useEffect(()=>{if(!user)requireLogin(route);},[user,route]);
  if(!event||!user)return <Empty icon={Ticket} title="Sign in to continue" text="Your checkout will be ready after login." action={()=>nav('/login')} actionText="Sign in"/>;
  const tier=event.ticketTypes.find(t=>t.id===tierId)||event.ticketTypes[0];
  const maximum=Math.min(10,tier.quantityAvailable);
  const book=async()=>{setError('');setBusy(true);try{await onBook({eventId:event.id,tierId:tier.id,quantity,paymentMethod:method});}catch(err){setError(err.message);}finally{setBusy(false);}};
  return <div className="contain checkout-page"><button className="back-link" onClick={()=>nav('/event/'+event.id)}><ArrowLeft size={17}/> Back to event</button><div className="page-title"><span className="mini-label">YOUR NEXT MEMORY IS CLOSE</span><h1>Secure your tickets<span>.</span></h1><p>Review your selection and complete the demo booking.</p></div>
    <div className="checkout-grid"><div className="checkout-form"><div className="white-panel"><div className="panel-eyebrow">STEP 01</div><h2>Ticket selection</h2><label>Ticket category</label><select value={tierId} onChange={e=>{setTierId(e.target.value);setQuantity(1);}}>{event.ticketTypes.filter(t=>t.quantityAvailable>0).map(t=><option key={t.id} value={t.id}>{t.name} — {money(t.price)}</option>)}</select><div className="quantity-line"><div><b>Number of tickets</b><small>Up to 10 tickets per order</small></div><div className="stepper"><button aria-label="Remove one ticket" disabled={quantity<=1} onClick={()=>setQuantity(q=>q-1)}><Minus size={17}/></button><b>{quantity}</b><button aria-label="Add one ticket" disabled={quantity>=maximum} onClick={()=>setQuantity(q=>q+1)}><Plus size={17}/></button></div></div></div>
    <div className="white-panel"><div className="panel-eyebrow">STEP 02</div><h2>Customer details</h2><div className="customer-preview"><UserRound size={19}/><div><b>{user.name}</b><span>{user.email}</span></div><button onClick={()=>nav('/profile')}>Edit profile</button></div></div>
    <div className="white-panel"><div className="panel-eyebrow">STEP 03</div><h2>Demo payment method</h2><p className="bodycopy muted-sm">Select a payment simulation. No real transaction, card number or money transfer occurs.</p><div className="payment-grid">{['Demo Card','Demo Easypaisa','Demo JazzCash'].map(m=><button className={method===m?'selected':''} onClick={()=>setMethod(m)} key={m}><CreditCard size={20}/>{m}{method===m&&<CheckCircle2 size={16}/>}</button>)}</div></div>
    </div><aside className="checkout-summary"><div className="booking-widget"><h2>Order summary</h2><div className="summary-event"><img src={event.image} alt=""/><div><b>{event.title}</b><span><CalendarDays size={12}/>{dateLabel(event.date)}</span><span><MapPin size={12}/>{event.city}</span></div></div><div className="summary-line"><span>{tier.name}</span><b>{money(tier.price)}</b></div><div className="summary-line"><span>Tickets</span><b>× {quantity}</b></div><div className="summary-line"><span>Booking fee</span><b>PKR 0</b></div><div className="summary-total"><span>Demo total</span><b>{money(tier.price*quantity)}</b></div>{error&&<div className="error-line"><AlertCircle size={16}/>{error}</div>}<button className="btn btn-coral btn-block" onClick={book} disabled={busy||maximum===0}>{busy?<LoaderCircle className="spin" size={18}/>:<CheckCircle2 size={18}/>}Confirm demo booking</button><div className="checkout-note"><ShieldCheck size={17}/> This does not charge any payment method.</div></div></aside></div>
  </div>;
}
function MyTickets({bookings,user,nav,cancel}) {if(!user)return <Empty icon={UserRound} title="Sign in to see your tickets" text="Your bookings will appear here after you sign in." action={()=>nav('/login')} actionText="Sign in"/>;
  return <div className="contain page-space"><div className="page-title"><span className="mini-label">YOUR EXPERIENCES</span><h1>My tickets<span>.</span></h1><p>Everything you have booked, all in one place.</p></div><div className="ticket-stats"><span><TicketCheck size={20}/> {bookings.length} total bookings</span><span><BadgeCheck size={20}/> {bookings.filter(x=>x.status==='confirmed').length} active bookings</span></div>{bookings.length?<div className="ticket-list">{bookings.map(b=><article className="ticket-item" key={b.id}><img src={b.event?.image||''} alt=""/><div className="ticket-item-content"><span className="mini-label">{b.tierName||'Event pass'}</span><h3>{b.event?.title||'Event'}</h3><p><CalendarDays size={15}/>{dateLabel(b.event?.date)} · {b.event?.city||''}</p><div className="ticket-item-foot"><b>{money(b.total)}</b><span className={'status '+b.status}>{b.status==='checked-in'?'Checked in':b.status==='cancelled'?'Cancelled':'Demo confirmed'}</span></div></div><div className="ticket-actions"><button className="btn btn-coral btn-small" onClick={()=>nav('/ticket/'+b.id)}>View QR ticket <QrCode size={16}/></button>{b.status==='confirmed'&&<button className="btn btn-muted btn-small" onClick={()=>cancel(b.id)}>Cancel booking</button>}</div></article>)}</div>:<Empty icon={Ticket} title="No tickets yet" text="Find an event and book your first experience." action={()=>nav('/events')} actionText="Explore events"/>}</div>;
}
function TicketPage({booking,nav}) {if(!booking)return <Empty icon={Ticket} title="Ticket not found" text="Check your bookings for the latest tickets." action={()=>nav('/tickets')} actionText="My tickets"/>;
  return <div className="contain ticket-page"><button className="back-link no-print" onClick={()=>nav('/tickets')}><ArrowLeft size={17}/> All my tickets</button><div className="page-title no-print"><span className="mini-label">READY FOR YOUR EXPERIENCE</span><h1>Your digital ticket<span>.</span></h1><p>A demo QR ticket for your semester project.</p></div><div className="qr-ticket"><div className="qr-left"><span>✳ EVENTHUB · E-TICKET</span><h2>{booking.event?.title||'Event'}</h2><div className="qr-meta"><p><CalendarDays size={16}/>{dateLabel(booking.event?.date)} · {booking.event?.time}</p><p><MapPin size={16}/>{booking.event?.venue||''}, {booking.event?.city||''}</p><p><Ticket size={16}/>{booking.tierName} · {booking.quantity} ticket(s)</p></div><div className="qr-owner">BOOKED FOR <strong>{booking.user?.name||'Customer'}</strong></div><span className={'status '+booking.status}>{booking.status==='cancelled'?'Cancelled':booking.status==='checked-in'?'Checked in':'Demo confirmed'}</span></div><div className="qr-right"><div className="qr-square"><QRCode value={booking.code||booking.id} size={160} fgColor="#111827" bgColor="#ffffff"/></div><b>{booking.code}</b><small>Demo ticket reference</small></div></div><div className="ticket-footer-note">This ticket is a project demonstration. It does not grant admission to real-world events.</div><div className="print-actions no-print"><button className="btn btn-coral" onClick={()=>window.print()}><Download size={18}/> Print / Save as PDF</button><button className="btn btn-muted" onClick={()=>nav('/events')}>Explore more events <ArrowRight size={17}/></button></div></div>;
}
function Auth({mode,nav,onSubmit}) {const [form,setForm]=useState({name:'',email:'',password:'',confirm:''});const [error,setError]=useState('');const [busy,setBusy]=useState(false);const [show,setShow]=useState(false);const register=mode==='register';
  useEffect(()=>setError(''),[mode]);
  const submit=async e=>{e.preventDefault();setError('');if(register&&form.password!==form.confirm)return setError('Passwords do not match.');if(register&&form.password.length<8)return setError('Use at least 8 characters.');setBusy(true);try{await onSubmit(mode,form);}catch(err){setError(err.message);}finally{setBusy(false);}};
  return <div className="contain auth-shell"><div className="auth-photo"><div className="eyebrow"><span className="pulse-dot"/> LIVE THE MOMENT</div><div><h2>More than events.<br/><em>Real memories.</em></h2><p>Join a community that turns ordinary weekends into unforgettable experiences.</p></div><span>✳ EVENTHUB EXPERIENCES</span></div><div className="auth-form"><span className="mini-label">{register?'START YOUR EXPERIENCE':'WELCOME TO EVENTHUB'}</span><h1>{register?'Create your account':'Welcome back'}<span>.</span></h1><p>Discover, save and book experiences across Pakistan.</p><div className="auth-tabs"><button className={!register?'active':''} onClick={()=>nav('/login')}>Sign in</button><button className={register?'active':''} onClick={()=>nav('/register')}>Create account</button></div><form onSubmit={submit}>{register&&<label>Full name<input required minLength={2} placeholder="Enter your full name" value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label>}<label>Email address<input required type="email" placeholder="you@example.com" autoComplete="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></label><label>Password<div className="input-password"><input required minLength={8} type={show?'text':'password'} placeholder="At least 8 characters" autoComplete={register?'new-password':'current-password'} value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/><button type="button" onClick={()=>setShow(v=>!v)}><Eye size={18}/></button></div></label>{register&&<label>Confirm password<input required type={show?'text':'password'} value={form.confirm} onChange={e=>setForm({...form,confirm:e.target.value})} placeholder="Repeat your password"/></label>}{error&&<div className="error-line"><AlertCircle size={16}/>{error}</div>}<button type="submit" className="btn btn-coral btn-block" disabled={busy}>{busy?<LoaderCircle className="spin" size={18}/>:register?'Create account':'Sign in'} <ArrowRight size={17}/></button></form>{isDemo&&<div className="demo-credentials"><b>Try the demo accounts:</b><span>Customer: customer@eventhub.demo</span><span>Organizer: organizer@eventhub.demo</span><span>Admin: admin@eventhub.demo</span><strong>Password for all: Demo1234!</strong><small>These credentials only work in the project demo.</small></div>}<button className="auth-back" onClick={()=>nav('/')}><ArrowLeft size={16}/> Back to EventHub</button></div></div>;
}
function Profile({user,nav,onSave,logout}) {const [form,setForm]=useState({name:user?.name||'',phone:user?.phone||'',city:user?.city||''});const [busy,setBusy]=useState(false);const [error,setError]=useState('');useEffect(()=>setForm({name:user?.name||'',phone:user?.phone||'',city:user?.city||''}),[user]);if(!user)return <Empty icon={UserRound} title="Sign in to view your profile" text="Manage your account, bookings and saved events." action={()=>nav('/login')} actionText="Sign in"/>;return <div className="contain page-space"><div className="page-title"><span className="mini-label">YOUR ACCOUNT</span><h1>My profile<span>.</span></h1><p>Keep your details up to date for a smoother booking journey.</p></div><div className="profile-grid"><div className="profile-id"><div className="profile-avatar">{user.name.split(' ').map(x=>x[0]).slice(0,2).join('').toUpperCase()}</div><h2>{user.name}</h2><p>{user.email}</p><span className="status confirmed">{user.role}</span><button className="btn btn-muted" onClick={()=>nav('/tickets')}><Ticket size={18}/> My bookings</button><button className="btn btn-muted" onClick={()=>nav('/favorites')}><Heart size={18}/> Saved events</button>{['admin','organizer'].includes(user.role)&&<button className="btn btn-coral" onClick={()=>nav('/organizer')}><LayoutDashboard size={17}/> Organizer dashboard</button>}<button className="btn btn-ghost" onClick={logout}><LogOut size={17}/> Sign out</button></div><div className="white-panel profile-form"><div className="panel-eyebrow">PERSONAL DETAILS</div><h2>Edit profile</h2><form onSubmit={async e=>{e.preventDefault();setBusy(true);setError('');try{await onSave(form);}catch(err){setError(err.message);}finally{setBusy(false);}}}><label>Full name<input required minLength={2} value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label><label>Email address<input disabled value={user.email} readOnly/><small className="helper-text">Email changes are disabled in this project demo.</small></label><label>Phone<input value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} placeholder="03XX XXXXXXX"/></label><label>City<input value={form.city} onChange={e=>setForm({...form,city:e.target.value})} placeholder="e.g., Lahore"/></label>{error&&<div className="error-line">{error}</div>}<button className="btn btn-coral" disabled={busy}><Check size={17}/> Save changes</button></form></div></div></div>;}
function OrganizerDashboard({route,nav,user,events,bookings,stats,users,onSave,onDelete,onCheckin}) {
  const currentId=route.startsWith('/organizer/edit/')?route.split('/')[3]:null;
  if(route==='/organizer/new'||currentId)return <EventEditor key={currentId||'new'} item={currentId?events.find(e=>e.id===currentId):null} onSave={onSave} nav={nav}/>;
  return <div className="contain page-space"><div className="page-title organizer-title"><div><span className="mini-label">EVENTHUB CONTROL CENTER</span><h1>Organizer dashboard<span>.</span></h1><p>Manage your events, attendees and demo ticket sales.</p></div><button className="btn btn-coral" onClick={()=>nav('/organizer/new')}><Plus size={18}/> Create event</button></div><div className="staff-stats">{[[CalendarDays,'Total events',stats?.events],[Ticket,'Total bookings',stats?.bookings],[ChartNoAxesCombined,'Demo revenue',money(stats?.revenue)],[BadgeCheck,'Checked in',stats?.checkedIn]].map(([Icon,title,val])=><div key={title}><Icon size={22}/><span>{title}</span><strong>{val??0}</strong></div>)}</div><div className="staff-tabs">{[['Overview','/organizer'],['Events','/organizer/events'],['Bookings','/organizer/bookings'],['Check-in','/organizer/checkin'],...(user.role==='admin'?[['Users','/organizer/users']]:[])].map(([label,path])=><button key={path} className={route===path?'active':''} onClick={()=>nav(path)}>{label}</button>)}</div>
    {route==='/organizer'||route==='/organizer/events'?<div className="white-panel"><div className="admin-panel-head"><div><span className="panel-eyebrow">EVENT INVENTORY</span><h2>Manage events ({events.length})</h2></div><button className="btn btn-coral btn-small" onClick={()=>nav('/organizer/new')}><Plus size={16}/> Add new event</button></div>{events.length?<div className="admin-event-list">{events.map(e=><div className="admin-event" key={e.id}><img src={e.image} alt=""/><div className="admin-event-info"><h3>{e.title}</h3><p><CalendarDays size={13}/>{dateLabel(e.date)} <MapPin size={13}/>{e.city}</p><strong>{money(e.price)}</strong></div><div className="admin-actions"><button className="btn btn-muted btn-small" onClick={()=>nav('/organizer/edit/'+e.id)}><Edit3 size={16}/> Edit</button><button className="btn btn-danger btn-small" onClick={()=>onDelete(e.id)}><Trash2 size={16}/> Delete</button></div></div>)}</div>:<Empty icon={CalendarDays} title="No events yet" text="Create your first event." action={()=>nav('/organizer/new')} actionText="Create event"/>}</div>:null}
    {route==='/organizer/bookings'?<div className="white-panel"><div className="panel-eyebrow">ATTENDEE MANAGEMENT</div><h2>Booking records ({bookings.length})</h2>{bookings.length?<div className="table-scroll"><table><thead><tr><th>Event</th><th>Customer</th><th>Tickets</th><th>Total</th><th>Status</th><th>Ticket code</th></tr></thead><tbody>{bookings.map(b=><tr key={b.id}><td>{b.event?.title||'Event'}</td><td>{b.user?.name||'Customer'}<small>{b.user?.email}</small></td><td>{b.quantity}</td><td>{money(b.total)}</td><td><span className={'status '+b.status}>{b.status}</span></td><td>{b.code}</td></tr>)}</tbody></table></div>:<Empty icon={Ticket} title="No bookings yet" text="Bookings appear here when customers reserve tickets."/>}</div>:null}
    {route==='/organizer/checkin'?<CheckIn onCheckin={onCheckin}/>:null}
    {route==='/organizer/users'&&user.role==='admin'?<div className="white-panel"><div className="panel-eyebrow">ADMIN ACCESS</div><h2>Registered users ({users.length})</h2><div className="table-scroll"><table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>City</th></tr></thead><tbody>{users.map(u=><tr key={u.id}><td>{u.name}</td><td>{u.email}</td><td><span className="status confirmed">{u.role}</span></td><td>{u.city||'—'}</td></tr>)}</tbody></table></div></div>:null}
    {route==='/organizer'&&<div className="staff-bottom"><div className="white-panel"><div className="panel-eyebrow">RECENT ACTIVITY</div><h2>Latest bookings</h2>{bookings.slice(0,4).map(b=><div className="activity-row" key={b.id}><span><Ticket size={18}/></span><div><b>{b.event?.title||'Event'}</b><p>{b.user?.name||'Customer'} · {b.quantity} ticket(s)</p></div><strong>{money(b.total)}</strong></div>)}{bookings.length===0&&<p className="bodycopy">No booking activity yet.</p>}</div><div className="white-panel"><div className="panel-eyebrow">QUICK ACTIONS</div><h2>Manage your workspace</h2><button className="btn btn-muted btn-block" onClick={()=>nav('/organizer/new')}><Plus size={17}/> Create an event</button><button className="btn btn-muted btn-block" onClick={()=>nav('/organizer/bookings')}><Ticket size={17}/> View bookings</button><button className="btn btn-muted btn-block" onClick={()=>nav('/organizer/checkin')}><QrCode size={17}/> Validate a ticket</button></div></div>}
  </div>;
}
function EventEditor({item,onSave,nav}) {const [form,setForm]=useState(()=>item?{...item,ticketTypes:item.ticketTypes.map(t=>({...t}))}:blankEvent());const [busy,setBusy]=useState(false);const [error,setError]=useState('');if(item===undefined&&window.location.hash.includes('/edit/'))return <Empty icon={AlertCircle} title="Event not found" action={()=>nav('/organizer')} actionText="Back to dashboard"/>;
  const change=(key,val)=>setForm(f=>({...f,[key]:val}));const tierChange=(i,key,val)=>setForm(f=>({...f,ticketTypes:f.ticketTypes.map((t,n)=>n===i?{...t,[key]:key==='price'||key==='quantityAvailable'?Number(val):val}:t)}));
  const submit=async e=>{e.preventDefault();setBusy(true);setError('');try{await onSave(form,item?.id);}catch(err){setError(err.message);}finally{setBusy(false);}};
  return <div className="contain page-space"><button className="back-link" onClick={()=>nav('/organizer')}><ArrowLeft size={16}/> Organizer dashboard</button><div className="page-title"><span className="mini-label">EVENT MANAGEMENT</span><h1>{item?'Edit your event':'Create a new event'}<span>.</span></h1><p>Build a great experience and make tickets available to your audience.</p></div><form className="event-editor" onSubmit={submit}><div className="white-panel"><div className="panel-eyebrow">EVENT BASICS</div><h2>About your event</h2><div className="form-grid"><label className="wide">Event title<input required minLength={3} value={form.title} onChange={e=>change('title',e.target.value)} placeholder="e.g., Summer Music Festival"/></label><label>Category<select value={form.category} onChange={e=>change('category',e.target.value)}>{categories.map(c=><option key={c.name}>{c.name}</option>)}</select></label><label>City<select value={form.city} onChange={e=>change('city',e.target.value)}>{cities.filter(c=>c!=='All').map(c=><option key={c}>{c}</option>)}</select></label><label>Date<input required type="date" value={form.date} onChange={e=>change('date',e.target.value)}/></label><label>Start time<input required type="time" value={form.time} onChange={e=>change('time',e.target.value)}/></label><label className="wide">Venue<input required value={form.venue} onChange={e=>change('venue',e.target.value)} placeholder="Full venue name"/></label><label className="wide">Organizer name<input value={form.organizerName} onChange={e=>change('organizerName',e.target.value)}/></label><label className="wide">Event description<textarea required minLength={8} rows={5} value={form.description} onChange={e=>change('description',e.target.value)} placeholder="What can attendees expect?"/></label><label className="wide">Event image URL<input type="url" value={form.image} onChange={e=>change('image',e.target.value)} placeholder="https://..."/></label><label className="wide checkbox-line"><input type="checkbox" checked={form.featured} onChange={e=>change('featured',e.target.checked)}/> Feature this event on homepage</label></div></div>
  <div className="white-panel"><div className="panel-eyebrow">TICKET INVENTORY</div><h2>Ticket categories</h2><p className="bodycopy muted-sm">Manage General / VIP prices and quantities. Prices cannot change after bookings in database mode.</p>{form.ticketTypes.map((t,i)=><div key={t.id} className="tier-edit"><label>Ticket label<input value={t.name} required onChange={e=>tierChange(i,'name',e.target.value)}/></label><label>Price (PKR)<input type="number" min="0" required value={t.price} onChange={e=>tierChange(i,'price',e.target.value)}/></label><label>Quantity<input type="number" min="0" required value={t.quantityAvailable} onChange={e=>tierChange(i,'quantityAvailable',e.target.value)}/></label></div>)}<div className="editor-actions">{error&&<div className="error-line"><AlertCircle size={17}/>{error}</div>}<button type="button" className="btn btn-muted" onClick={()=>nav('/organizer')}>Cancel</button><button type="submit" disabled={busy} className="btn btn-coral">{busy?<LoaderCircle className="spin" size={18}/>:<Check size={18}/>} {item?'Save event changes':'Publish event'}</button></div></div></form></div>;
}
function CheckIn({onCheckin}) {const [code,setCode]=useState('');const [busy,setBusy]=useState(false);const [error,setError]=useState('');const [result,setResult]=useState(null);const submit=async e=>{e.preventDefault();setBusy(true);setError('');setResult(null);try{const r=await onCheckin(code);setResult(r);setCode('');}catch(err){setError(err.message);}finally{setBusy(false);}};return <div className="white-panel checkin-panel"><div className="panel-eyebrow">EVENT ENTRY</div><h2>QR / ticket verification</h2><p className="bodycopy">Enter the reference printed beneath a demo QR e-ticket. A verified ticket can only be checked in once.</p><form onSubmit={submit}><label>Ticket reference code<input required value={code} onChange={e=>setCode(e.target.value.toUpperCase())} placeholder="EH-XXXXXXXXX"/></label><button className="btn btn-coral" disabled={busy}><QrCode size={19}/> Verify & check in</button></form>{error&&<div className="error-line"><AlertCircle size={17}/>{error}</div>}{result&&<div className="success-line"><CheckCircle2 size={19}/> Checked in successfully: {result.event}</div>}</div>}
function Empty({icon:Icon=Search,title,text,action,actionText}) {return <div className="empty-state"><Icon size={38}/><h2>{title}</h2>{text&&<p>{text}</p>}{action&&<button className="btn btn-coral" onClick={action}>{actionText||'Explore events'} <ArrowRight size={17}/></button>}</div>}
function AccessDenied({nav,title='This page is restricted'}) {return <Empty icon={ShieldCheck} title={title} text="Sign in with the right account or return to the homepage." action={()=>nav('/')} actionText="Go home"/>}
function About({nav}) {return <div className="contain page-space"><div className="page-title"><span className="mini-label">ABOUT EVENTHUB</span><h1>Made for memorable moments<span>.</span></h1><p>EventHub is a student-built event discovery and booking platform inspired by the needs of Pakistani audiences and organizers.</p></div><div className="white-panel"><h2>Semester project scope</h2><p className="bodycopy">Find events, save your favorites, preview ticket tiers, reserve demo tickets, generate QR codes and manage events through an organizer dashboard. The optional Node.js/Express/MongoDB backend provides real data persistence and server-side authentication.</p><p className="bodycopy">EventHub is independent and not affiliated with Bookme.pk. All checkout and ticketing features here are strictly for demonstration unless connected to verified event organizers and production payment systems.</p><button className="btn btn-coral" onClick={()=>nav('/events')}>Discover events <ArrowRight size={18}/></button></div></div>}
function Footer({nav}) {return <footer className="footer"><div className="contain footer-main"><div className="footer-brand"><div className="brand">✳ Event<span>Hub</span><b>.</b></div><p>Discover experiences. Create memories. Bringing people and moments together across Pakistan.</p><div className="social-icons"><Instagram size={19}/><Facebook size={19}/><Mail size={19}/></div></div><div><b>Explore</b><button onClick={()=>nav('/events')}>Browse events</button><button onClick={()=>nav('/favorites')}>Saved events</button><button onClick={()=>nav('/tickets')}>My tickets</button></div><div><b>EventHub</b><button onClick={()=>nav('/about')}>About us</button><button onClick={()=>nav('/organizer')}>Organizers</button><button onClick={()=>nav('/profile')}>My account</button></div><div><b>We're here for you</b><p><MapPin size={15}/> Pakistan</p><p><ShieldCheck size={15}/> Student project demo</p><p><Headphones size={15}/> Community experiences</p></div></div><div className="contain footer-bottom"><span>© 2026 EventHub. All rights reserved.</span><span>Independent academic project · Payments simulated</span></div></footer>}
export default App;
