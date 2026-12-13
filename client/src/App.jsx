import React, { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle, ArrowRight, CalendarDays, Camera, Check,
  Heart, LayoutDashboard, LoaderCircle, LogOut, MapPin, Menu, Music2, Palette,
  Plus, QrCode, Search, ShieldCheck, SlidersHorizontal, Sparkles, Ticket, Trophy, UserRound,
  Users, Utensils, BriefcaseBusiness, X
} from 'lucide-react';
import { api, API_URL, isDemo, mediaUrl } from './lib/api.js';
import { subscribeToChanges } from './lib/realtime.js';
import { dateLabel, isStaff, localDateKey, money } from './lib/ticketing.js';
import { CompanyMenu, MobileCompanyLinks, SiteFooter } from './components/CompanyNavigation.jsx';
import { heroMedia } from './lib/heroMedia.js';

const AboutPage = lazy(() => import('./components/CompanyPages.jsx').then(module => ({ default: module.AboutPage })));
const ServicesPage = lazy(() => import('./components/CompanyPages.jsx').then(module => ({ default: module.ServicesPage })));
const ContactPage = lazy(() => import('./components/CompanyPages.jsx').then(module => ({ default: module.ContactPage })));
const Checkout = lazy(() => import('./components/Checkout.jsx'));
const Auth = lazy(() => import('./components/AccountAccess.jsx'));
const EventDetail = lazy(() => import('./components/EventDetail.jsx'));
const OrganizerDashboard = lazy(() => import('./components/OrganizerDashboard.jsx'));
const MyTickets = lazy(() => import('./components/Tickets.jsx').then(module => ({ default: module.MyTickets })));
const TicketPage = lazy(() => import('./components/Tickets.jsx').then(module => ({ default: module.TicketPage })));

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
const cityImages = import.meta.glob('./assets/city-*.webp', { eager: true, query: '?url', import: 'default' });
const cardImageSizes = '(max-width: 580px) 46vw, (max-width: 900px) 30vw, 280px';

function eventImageSources(value) {
  if (!value) return undefined;
  const source = mediaUrl(value);
  if (value.startsWith('/api/media/')) return [320, 640, 960].map(width => `${source}?w=${width} ${width}w`).join(', ');
  try {
    const url = new URL(source);
    if (url.hostname !== 'images.unsplash.com') return undefined;
    url.searchParams.set('auto', 'format');
    url.searchParams.set('q', '72');
    return [320, 640, 960].map(width => {
      url.searchParams.set('w', width);
      return `${url.href} ${width}w`;
    }).join(', ');
  } catch { return undefined; }
}
function App() {
  const [route,setRoute] = useState(window.location.hash.slice(1)||'/');
  const [events,setEvents] = useState([]);
  const [user,setUser] = useState(null);
  const [favorites,setFavorites] = useState([]);
  const [bookings,setBookings] = useState([]);
  const [staffEvents,setStaffEvents] = useState(null);
  const [staffBookings,setStaffBookings] = useState([]);
  const [staffStats,setStaffStats] = useState(null);
  const [staffUsers,setStaffUsers] = useState([]);
  const [staffError,setStaffError] = useState('');
  const [bookingState,setBookingState] = useState('loading');
  const [loading,setLoading] = useState(true);
  const [eventsLoading,setEventsLoading] = useState(true);
  const [eventsError,setEventsError] = useState('');
  const [toast,setToast] = useState('');
  const [mobile,setMobile] = useState(false);
  const [realtime,setRealtime] = useState(null);
  const [afterLogin,setAfterLogin] = useState('/');
  const [search,setSearch] = useState('');
  const [city,setCity] = useState('All');
  const [category,setCategory] = useState('All');
  const [sort,setSort] = useState('soonest');
  const [maxPrice,setMaxPrice] = useState('');
  const [startDate,setStartDate] = useState('');
  const [endDate,setEndDate] = useState('');
  const [onlyFavorites,setOnlyFavorites] = useState(false);
  const bookingView = route === '/tickets' || route === '/dashboard' || route.startsWith('/ticket/');

  useEffect(()=>{
    const handler=()=>{setRoute(window.location.hash.slice(1)||'/');setMobile(false);window.scrollTo({top:0,behavior:'instant'});};
    window.addEventListener('hashchange',handler);return()=>window.removeEventListener('hashchange',handler);
  },[]);
  useEffect(()=>{
    let alive=true;
    api.events().then(list => { if (alive) setEvents(list); })
      .catch(error => { if (alive) setEventsError(error.message); })
      .finally(() => { if (alive) setEventsLoading(false); });
    api.me().then(account => {
      if (!alive) return;
      setUser(account);
      setFavorites(account?.favorites ?? []);
    })
      .catch(() => {}).finally(() => { if (alive) setLoading(false); });
    return()=>{alive=false;};
  },[]);
  useEffect(() => {
    if (!user || !bookingView) return;
    let active = true;
    api.bookings().then(list => {
      if (active) { setBookings(list); setBookingState('ready'); }
    }).catch(() => { if (active) setBookingState('error'); });
    return () => { active = false; };
  }, [user, bookingView]);
  useEffect(() => {
    if (!isDemo) return;
    const refresh = event => {
      if (!event.key || ['evhub_v2_events', 'evhub_v2_bookings'].includes(event.key)) {
        api.events().then(setEvents).catch(error => setToast(error.message));
        if (user) api.bookings().then(setBookings).catch(() => {});
      }
    };
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, [user]);
  useEffect(()=>{
    if(!toast)return;
    const id=setTimeout(()=>setToast(''),4200);return()=>clearTimeout(id);
  },[toast]);
  const nav = path => {setMobile(false);if((window.location.hash.slice(1)||'/')===path){window.scrollTo({top:0,behavior:'smooth'});return;}window.location.hash='#'+path;};
  const notify = message => setToast(message);
  const refreshEvents = async () => {
    setEvents(await api.events());
    setEventsError('');
  };
  const refreshBookings = async () => setBookings(await api.bookings());
  const loadStaff = async () => {
    const [e,b,s]=await Promise.all([api.organizerEvents(),api.organizerBookings(),api.stats()]);
    setStaffEvents(e);setStaffBookings(b);setStaffStats(s);
    if(user?.role==='admin')setStaffUsers(await api.adminUsers());
  };
  const organizerMode = route.startsWith('/organizer');
  const staff = isStaff(user);
  const detailId=route.startsWith('/event/')?route.split('/')[2]:null;
  const checkoutId=route.startsWith('/checkout/')?route.split('/')[2]?.split('?')[0]:null;
  const liveEventId = detailId || checkoutId;
  const liveStaff = organizerMode && staff ? user.id : null;
  const liveCatalog = ['/', '/events', '/favorites'].includes(route);
  const liveScope = liveStaff || liveEventId || (liveCatalog ? 'catalog' : null);
  useEffect(() => {
    if (isDemo || !liveScope) return;
    let current = true;
    let request = 0;
    const selection = liveStaff ? { staff: true, token: api.sessionToken() } : liveCatalog ? { catalog: true } : { eventId: liveEventId };
    const onChange = reason => {
      if (reason === 'initial-subscription' && (liveCatalog || liveStaff)) return;
      const revision = ++request;
      if (liveStaff) {
        Promise.all([api.organizerEvents(), api.organizerBookings(), api.stats()])
          .then(([nextEvents, nextBookings, nextStats]) => {
            if (!current || revision !== request) return;
            setStaffEvents(nextEvents); setStaffBookings(nextBookings); setStaffStats(nextStats); setStaffError('');
          }).catch(() => {});
      } else if (liveCatalog) {
        api.events().then(list => {
          if (!current || revision !== request) return;
          setEvents(list);
          setEventsError('');
        }).catch(error => { if (current && revision === request) setEventsError(error.message); });
      } else {
        api.event(liveEventId).then(item => {
          if (!current || revision !== request) return;
          setEvents(previous => previous.some(row => row.id === item.id)
            ? previous.map(row => row.id === item.id ? item : row) : [...previous, item]);
        }).catch(error => {
          if (current && revision === request && error.status === 404) setEvents(previous => previous.filter(item => item.id !== liveEventId));
        });
      }
    };
    const stop = subscribeToChanges(API_URL, selection, onChange, status => setRealtime({ scope: liveScope, status }));
    return () => { current = false; stop(); };
  }, [liveScope, liveEventId, liveStaff, liveCatalog]);
  useEffect(() => {
    if (!organizerMode || !staff) return;
    let active = true;
    Promise.all([api.organizerEvents(), api.organizerBookings(), api.stats(), user.role === 'admin' ? api.adminUsers() : []])
      .then(([eventList, bookingList, stats, users]) => {
        if (!active) return;
        setStaffEvents(eventList);
        setStaffBookings(bookingList);
        setStaffStats(stats);
        setStaffUsers(users);
        setStaffError('');
      })
      .catch(error => { if (active) setStaffError(error.message); });
    return () => { active = false; };
  }, [organizerMode, staff, user]);
  const requireLogin = (target='/') => {if(user)return true;setAfterLogin(target);notify('Please sign in to continue.');nav('/login');return false;};
  const createPath = staff ? '/organizer/new' : '/host';
  const startCreating = () => {
    if (!staff) setAfterLogin('/organizer/new');
    nav(createPath);
  };
  const handleAuth = async (mode,data,hosting) => {
    if (mode === 'register' && hosting && !isDemo) return api.registerOrganizer(data);
    const u = mode === 'register'
      ? hosting ? await api.registerOrganizer(data) : await api.register(data.name, data.email, data.password)
      : await api.login(data.email, data.password, hosting);
    setStaffEvents(null);setStaffUsers([]);setStaffError('');setFavorites(u.favorites ?? []);setBookings([]);setBookingState('loading');
    setUser(u);
    notify(`Welcome, ${u.name.split(' ')[0]}!`);
    const creating = route === '/organizer/new' || afterLogin === '/organizer/new';
    nav(hosting ? (creating || isDemo ? '/organizer/new' : '/organizer') : afterLogin || '/');
    setAfterLogin('/');
  };
  const reviewOrganizer = async (id, status) => {
    const account = await api.reviewOrganizer(id, status);
    setStaffUsers(list => list.map(row => row.id === id ? account : row));
    return account;
  };
  const refreshUsers = async () => setStaffUsers(await api.adminUsers());
  const logout = async()=>{await api.logout();setUser(null);setBookings([]);setFavorites([]);setBookingState('loading');setStaffEvents(null);setStaffBookings([]);setStaffStats(null);setStaffUsers([]);setStaffError('');setAfterLogin('/');notify('Signed out.');nav('/');};
  const toggleFavorite=async id=>{if(!requireLogin(route))return;try{const list=await api.toggleFavorite(id);setFavorites(list);}catch(err){notify(err.message);}};
  const startCheckout=(id,tier)=>{if(!requireLogin(`/checkout/${id}?tier=${tier}`))return;nav(`/checkout/${id}?tier=${tier}`);};
  const finishBooking = async data => {
    let receipt;
    try {
      receipt = await api.book(data);
    } catch (error) {
      await refreshEvents().catch(() => {});
      throw error;
    }
    setBookings(list => [receipt, ...list.filter(booking => booking.id !== receipt.id)]);
    setBookingState('ready');
    notify(isDemo ? 'Demo booking confirmed.' : 'Reservation confirmed.');
    nav('/ticket/' + receipt.id);
    Promise.allSettled([refreshBookings(), refreshEvents()]);
  };
  const cancelBooking=async id=>{if(!window.confirm('Cancel this booking? The ticket will become invalid.'))return;try{await api.cancelBooking(id);setBookings(list=>list.map(item=>item.id===id?{...item,status:'cancelled'}:item));await Promise.allSettled([refreshBookings(),refreshEvents()]);notify('Booking cancelled.');}catch(err){notify(err.message);}};
  const saveEvent=async (event,id)=>{
    const saved=await api.saveEvent(event,id);
    setStaffEvents(previous => [saved, ...(previous ?? []).filter(item => item.id !== saved.id)]);
    const refreshed=await Promise.allSettled([refreshEvents(),loadStaff()]);
    notify(refreshed.some(result=>result.status==='rejected')?'Event saved. Some listings could not refresh.':event.status==='draft'?'Draft saved.':id?'Event updated.':'Event published.');
    nav('/organizer/events');
  };
  const deleteEvent = async id => {
    if (!window.confirm(isDemo ? 'Delete this demo event?' : 'Archive this event and remove it from discovery?')) return;
    try {
      await api.deleteEvent(id);
    } catch (error) {
      notify(error.message);
      return;
    }
    setEvents(list => list.filter(item => item.id !== id));
    setStaffEvents(list => list?.filter(item => item.id !== id));
    await Promise.allSettled([refreshEvents(), loadStaff()]);
    notify(isDemo ? 'Event deleted.' : 'Event archived.');
  };
  const checkin = async code => {
    const result = await api.checkin(code);
    setStaffBookings(list => list.map(item => item.code === result.code ? { ...item, status: 'checked-in' } : item));
    await Promise.allSettled([loadStaff(), refreshBookings()]);
    return result;
  };
  const cancelAsAdmin = async id => {
    if (!window.confirm('Cancel this reservation and release its seats?')) return;
    try {
      await api.cancelAsAdmin(id);
      setStaffBookings(list => list.map(item => item.id === id ? { ...item, status: 'cancelled' } : item));
      await Promise.allSettled([loadStaff(), refreshEvents()]);
      notify('Reservation cancelled.');
    } catch (error) {
      notify(error.message);
    }
  };
  const profileSave=async values=>{const u=await api.updateProfile(values);setUser(u);notify('Profile updated successfully.');};

  const filtered=useMemo(()=>{
    if (route !== '/events' && route !== '/favorites') return [];
    const query = search.trim().toLowerCase();
    const saved = new Set(favorites);
    const list=events.filter(e=>{
      const matches=!query||[e.title,e.category,e.city,e.venue,e.description].some(x=>String(x||'').toLowerCase().includes(query));
      return matches&&(city==='All'||e.city===city)&&(category==='All'||e.category===category)&&(!maxPrice||e.price<=Number(maxPrice))&&(!startDate||e.date>=startDate)&&(!endDate||e.date<=endDate)&&(!(onlyFavorites||route==='/favorites')||saved.has(e.id));
    });
    if(sort==='price-low')list.sort((a,b)=>a.price-b.price);
    else if(sort==='price-high')list.sort((a,b)=>b.price-a.price);
    else if(sort==='featured')list.sort((a,b)=>Number(b.featured)-Number(a.featured));
    else list.sort((a,b)=>a.date.localeCompare(b.date));
    return list;
  },[events,search,city,category,sort,maxPrice,startDate,endDate,onlyFavorites,favorites,route]);

  const ticketId=route.startsWith('/ticket/')?route.split('/')[2]:null;
  const event=events.find(e=>e.id===(detailId||checkoutId));
  const booking=bookings.find(b=>b.id===ticketId);
  const hosting = route==='/host'||route==='/host/register';
  const dateFilters={startDate,setStartDate,endDate,setEndDate};
  const publicEvents = route==='/events'||(route==='/favorites'&&user)||detailId||checkoutId;

  return <div className="app-shell">
    <div className="site-topline"><span><ShieldCheck size={13}/> {isDemo ? 'BROWSER DEMO · SIMULATED CHECKOUT' :
      liveScope === realtime?.scope ? realtime.status === 'live' ? 'LIVE UPDATES CONNECTED' : 'LIVE UPDATES OFFLINE' : 'CONNECTED TO EVENTHUB API'}</span></div>
    <header className="site-header">
      <div className="site-nav contain">
        <button className="brand" onClick={()=>nav('/')} aria-label="EventHub homepage"><span className="brand-star">✳</span>Event<span>Hub</span><b>.</b></button>
        <nav className="desktop-nav" aria-label="Main navigation">
          <button className={route==='/'?'nav-active':''} onClick={()=>nav('/')}>Home</button>
          <button className={route==='/events'?'nav-active':''} onClick={()=>nav('/events')}>Explore events</button>
          <button className={route==='/favorites'?'nav-active':''} onClick={()=>nav('/favorites')}>Saved events</button>
          <button onClick={()=>nav('/tickets')}>My tickets</button>
          {user&&<button onClick={()=>nav(staff?'/organizer':'/dashboard')}>Dashboard</button>}
          <CompanyMenu key={route} route={route}/>
        </nav>
        <div className="nav-actions">
          <button className="btn btn-coral btn-small add-event" onClick={startCreating}><Plus size={18}/> Add Event</button>
          {user?<><button className="nav-user" aria-label="My profile" onClick={()=>nav('/profile')}><UserRound size={16}/><span>{user.name.split(' ')[0]}</span></button><button className="nav-signout" onClick={logout} aria-label="Sign out"><LogOut size={17}/></button></>:<button className="btn btn-ghost btn-small desktop-signin" onClick={()=>nav('/login')}>Sign in</button>}
          <button className="hamburger" aria-label="Toggle navigation" aria-expanded={mobile} aria-controls="mobile-navigation" onClick={()=>setMobile(!mobile)}>{mobile?<X/>:<Menu/>}</button>
        </div>
      </div>
      {mobile&&<nav className="mobile-nav" id="mobile-navigation" aria-label="Mobile navigation">
        {[['Home','/'],['Explore events','/events'],['Saved events','/favorites'],['My tickets','/tickets'],...(user?[['Dashboard',staff?'/organizer':'/dashboard'],['Profile','/profile']]:[['Sign in','/login']])].map(([label,path])=><button key={path} onClick={()=>nav(path)}>{label}<ArrowRight size={16}/></button>)}
        {user&&<button onClick={logout}>Sign out <LogOut size={17}/></button>}
        <MobileCompanyLinks route={route} onNavigate={()=>setMobile(false)}/>
      </nav>}
    </header>

    <main><Suspense fallback={<div className="loading-screen" role="status"><LoaderCircle className="spin"/> Loading page…</div>}>
      {route==='/about'?<AboutPage createPath={createPath}/>:
       route==='/services'?<ServicesPage createPath={createPath}/>:
       route==='/contact'?<ContactPage createPath={createPath}/>:
       route==='/'?<Home events={events} eventsLoading={eventsLoading} eventsError={eventsError} onRetry={()=>refreshEvents().catch(error=>notify(error.message))} nav={nav} onCreate={startCreating} onCategory={c=>{setCategory(c);nav('/events');}} onCity={c=>{setCity(c);nav('/events');}} onFavorite={toggleFavorite} favorites={favorites}/>:
       (route!=='/events' && (loading || (eventsLoading && publicEvents)))?<div className="loading-screen"><LoaderCircle className="spin"/><span>Setting the stage...</span></div>:
       eventsError&&publicEvents&&route!=='/events'?<Empty icon={AlertCircle} title="Events could not load" text={eventsError} action={()=>refreshEvents().catch(error=>notify(error.message))} actionText="Try again"/>:
       route==='/favorites'&&!user?<Empty icon={Heart} title="Sign in to view saved events" action={()=>requireLogin(route)} actionText="Sign in"/>:
       route==='/events'||route==='/favorites'?<Discover loading={eventsLoading} error={eventsError} onRetry={()=>refreshEvents().catch(error=>notify(error.message))} title={route==='/favorites'?'Saved events':'Discover events'} items={filtered} totalEvents={events.length} category={category} setCategory={setCategory} search={search} setSearch={setSearch} city={city} setCity={setCity} cityOptions={['All',...new Set([...cities.slice(1),...events.map(item=>item.city)])]} sort={sort} setSort={setSort} maxPrice={maxPrice} setMaxPrice={setMaxPrice} {...dateFilters} onlyFavorites={route==='/favorites'||onlyFavorites} setOnlyFavorites={setOnlyFavorites} nav={nav} favorites={favorites} onFavorite={toggleFavorite} isSavedPage={route==='/favorites'}/>:
       detailId?<EventDetail key={detailId} event={event} nav={nav} onBook={startCheckout} isFavorite={favorites.includes(detailId)} onFavorite={()=>toggleFavorite(detailId)}/>:
       checkoutId?<Checkout key={route} event={event} route={route} user={user} onBook={finishBooking} nav={nav} requireLogin={requireLogin}/>:
       route==='/tickets'||route==='/dashboard'||ticketId?
         user&&bookingState==='loading'?<div className="loading-screen" role="status"><LoaderCircle className="spin"/> Loading your bookings…</div>:
         user&&bookingState==='error'?<Empty icon={AlertCircle} title="Bookings could not load" action={()=>{setBookingState('loading');refreshBookings().then(()=>setBookingState('ready')).catch(()=>setBookingState('error'));}} actionText="Try again"/>:
         ticketId?<TicketPage booking={booking} user={user} nav={nav} onSignIn={()=>requireLogin(route)}/>:
         <MyTickets bookings={bookings} user={user} nav={nav} cancel={cancelBooking} dashboard={route==='/dashboard'} onSignIn={()=>requireLogin(route)}/>:
       route==='/profile'?<Profile key={user?.id??'guest'} user={user} nav={nav} onSave={profileSave} logout={logout} onSignIn={()=>requireLogin(route)}/>:
       route==='/login'||route==='/register'||hosting?<Auth key={route} hosting={hosting} mode={route==='/register'||route==='/host/register'?'register':'login'} nav={nav} onSubmit={handleAuth}/>:
       organizerMode?(staff?<OrganizerDashboard route={route} nav={nav} user={user} events={staffEvents} bookings={staffBookings} stats={staffStats} users={staffUsers} error={staffError} categories={categories.map(category=>category.name)} cities={cities.slice(1)} onSave={saveEvent} onDelete={deleteEvent} onCheckin={checkin} onAdminCancellation={cancelAsAdmin} onReview={reviewOrganizer} onRefreshUsers={refreshUsers}/>:route==='/organizer/new'?<Auth hosting mode="login" nav={nav} onSubmit={handleAuth}/>:<AccessDenied nav={nav}/>):
       <AccessDenied nav={nav} title="Page not found" />}
    </Suspense></main>
    <SiteFooter createPath={createPath} organiserPath={staff?'/organizer':'/host'}/>
    {toast&&<div className="toast" role="status"><Sparkles size={17}/>{toast}<button onClick={()=>setToast('')} aria-label="Dismiss"><X size={14}/></button></div>}
  </div>;
}

function Home({events,eventsLoading,eventsError,onRetry,nav,onCategory,onCity,onCreate,onFavorite,favorites}) {
  const ticketRef = useRef(null);
  const upcoming = events.filter(event => event.date >= localDateKey()).sort((a,b)=>a.date.localeCompare(b.date));
  const featured = events.filter(event => event.featured).slice(0,4);
  const trending = upcoming.filter(event => event.ticketTypes.some(tier => tier.quantityBooked > 0))
    .sort((a,b) => b.ticketTypes.reduce((sum,tier)=>sum+tier.quantityBooked,0) - a.ticketTypes.reduce((sum,tier)=>sum+tier.quantityBooked,0)).slice(0,4);
  const eventCards = list => list.map(event=><EventCard key={event.id} event={event} nav={nav} onFavorite={onFavorite} isFavorite={favorites.includes(event.id)}/>);
  return <>
    <section className="hero contain" onPointerMove={e=>{if(e.pointerType!=='mouse'||!ticketRef.current||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;const r=e.currentTarget.getBoundingClientRect();ticketRef.current.style.setProperty('--mx',`${((e.clientX-r.left)/r.width-.5)*12}deg`);ticketRef.current.style.setProperty('--my',`${((e.clientY-r.top)/r.height-.5)*-8}deg`);}} onPointerLeave={()=>{if(ticketRef.current){ticketRef.current.style.setProperty('--mx','0deg');ticketRef.current.style.setProperty('--my','0deg');}}}>
      <picture className="hero-photo">
        <source media={heroMedia.mobileQuery} srcSet={heroMedia.mobile} width="640" height="672" />
        <img src={heroMedia.medium} srcSet={heroMedia.srcSet} sizes={heroMedia.sizes} width="1200" height="672" alt="" fetchPriority="high" />
      </picture><div className="hero-shade"/><div className="hero-orb hero-orb-a"/><div className="hero-orb hero-orb-b"/>
      <div className="hero-content">
        <div className="eyebrow"><span className="pulse-dot"/> CURATED EXPERIENCES IN PAKISTAN</div>
        <h1>Don't just go out.<br/><em>Feel something.</em></h1>
        <p>Concerts, festivals, workshops and once-in-a-lifetime moments. Your next unforgettable story starts here.</p>
        <div className="hero-buttons"><button className="btn btn-coral btn-large" onClick={()=>nav('/events')}>Explore events <ArrowRight size={19}/></button><button className="btn btn-muted btn-large hero-create" onClick={onCreate}><Plus size={18}/> Create Your Event</button></div>
      </div>
      <div className="float-ticket" ref={ticketRef} aria-hidden="true">
        <div className="ticket-glint"/><div className="ft-top"><span>✳ EVENTHUB</span><b>VIP ACCESS</b></div><div className="ft-art"><Sparkles size={68} strokeWidth={1.5}/></div>
        <span className="ft-kicker">LIVE THE MOMENT</span><strong>YOUR NEXT EXPERIENCE</strong><small>DISCOVER • BOOK • ENJOY</small><div className="ft-end"><span>ADMIT ONE</span><span>✳ EH / 2026</span></div>
      </div>
    </section>
    <section className="search-ribbon contain"><div><span className="mini-label">FIND YOUR NEXT EVENT</span><h2>What are you in the mood for?</h2></div><div className="ribbon-actions"><button onClick={()=>nav('/events')}><Search size={18}/> Search events <ArrowRight size={18}/></button></div></section>
    <div className="home-catalogue" aria-busy={eventsLoading}>
      {eventsLoading ? <section className="section contain" aria-label="Event catalogue"><p className="bodycopy" role="status">Loading events…</p></section> : <>
        {featured.length>0&&<section className="section contain"><SectionHeader title="Featured experiences" action={()=>nav('/events')}/><div className="event-grid">{eventCards(featured)}</div></section>}
        <section className="section contain"><SectionHeader title="Upcoming events" action={()=>nav('/events')}/>{eventsError?<Empty icon={AlertCircle} title="Events could not load" text={eventsError} action={onRetry} actionText="Try again"/>:upcoming.length?<div className="event-grid">{eventCards(upcoming.slice(0,4))}</div>:<p className="bodycopy">There are no upcoming events on the calendar.</p>}</section>
      </>}
    </div>
    {isDemo&&<section className="section contain"><SectionHeader title="Trending events" action={()=>nav('/events')}/>{trending.length?<div className="event-grid">{eventCards(trending)}</div>:<p className="bodycopy">Upcoming events will appear here as demo tickets are booked.</p>}</section>}
    <section className="section contain"><SectionHeader kicker="PICK YOUR PASSION" title="Explore by category" subtitle="Something unforgettable for every kind of person."/><div className="category-grid">{categories.map(({name,subtitle,icon:Icon},i)=><button key={name} className={'category-card cat-'+i} onClick={()=>onCategory(name)}><span className="cat-icon"><Icon size={22}/></span><b>{name}</b><small>{subtitle}</small><ArrowRight className="cat-arrow" size={17}/></button>)}</div></section>
    <section className="section contain"><SectionHeader kicker="YOUR CITY, YOUR EVENTS" title="Explore popular cities"/><div className="city-grid">{cities.slice(1).map(city => {
      const base = `./assets/city-${city.toLowerCase()}`;
      const small = cityImages[`${base}-320.webp`];
      const large = cityImages[`${base}-640.webp`];
      return <button key={city} className="city-card" onClick={() => onCity(city)}>
        {small && <img src={small} srcSet={`${small} 320w, ${large} 640w`} sizes={cardImageSizes} width="320" height="205" alt="" loading="lazy" decoding="async" />}
        <div><MapPin size={18}/><b>{city}</b><span>Explore events <ArrowRight size={15}/></span></div>
      </button>;
    })}</div></section>
    <section className="how-it-works contain"><div><span className="mini-label">BOOKING MADE SIMPLE</span><h2>Three steps to your next memory.</h2><p>Explore, choose your ticket, and get your digital pass. No unnecessary complications.</p></div><div className="how-cards">{[[Search,'01','Discover','Find exciting events by location, interest and budget.'],[Ticket,'02','Book tickets','Choose your ticket category and quantity.'],[QrCode,'03','Show up','Use your QR ticket for check-in.']].map(([Icon,num,title,sub])=><div className="how-card" key={num}><Icon size={26}/><span>{num}</span><b>{title}</b><p>{sub}</p></div>)}</div></section>
    <section className="cta contain"><div><span className="mini-label">LET'S MAKE MEMORIES</span><h2>Your next experience is waiting<span>.</span></h2><p>Find local concerts, meetups, festivals, and more. Make every weekend count.</p></div><button className="btn btn-coral" onClick={()=>nav('/events')}>Find events <ArrowRight size={18}/></button></section>
  </>;
}
function SectionHeader({kicker,title,subtitle,action}) {return <div className="section-head"><div>{kicker&&<span className="mini-label">{kicker}</span>}<h2>{title}<span>.</span></h2>{subtitle&&<p>{subtitle}</p>}</div>{action&&<button className="text-action" onClick={action}>View all events <ArrowRight size={17}/></button>}</div>}
function EventCard({event,nav,onFavorite,isFavorite}) {return <article className="event-card"><div className="card-cover"><button className="card-image-btn" onClick={()=>nav('/event/'+event.id)} aria-label={'View '+event.title}><span className="image-placeholder" aria-hidden="true"><Ticket size={36}/></span>{event.image&&<img key={event.image} src={mediaUrl(event.image)} srcSet={eventImageSources(event.image)} sizes={cardImageSizes} width="640" height="440" alt="" loading="lazy" decoding="async" onError={failure=>{failure.currentTarget.hidden=true;}}/>}</button><span className="category-pill">{event.category}</span><button className={'heart-btn '+(isFavorite?'hearted':'')} onClick={()=>onFavorite(event.id)} aria-label={isFavorite?'Remove saved event':'Save event'} aria-pressed={isFavorite}><Heart size={17} fill={isFavorite?'currentColor':'none'}/></button></div><div className="card-body"><div className="card-date"><CalendarDays size={14}/>{dateLabel(event.date)} <span>·</span> <MapPin size={13}/>{event.city}</div><h3><button onClick={()=>nav('/event/'+event.id)}>{event.title}</button></h3><div className="card-foot"><div><small>STARTING FROM</small><strong>{money(event.price)}</strong></div><button onClick={()=>nav('/event/'+event.id)}>View tickets <ArrowRight size={16}/></button></div></div></article>}
function Discover({loading,error,onRetry,title,items,totalEvents,category,setCategory,search,setSearch,city,setCity,cityOptions,sort,setSort,maxPrice,setMaxPrice,startDate,setStartDate,endDate,setEndDate,onlyFavorites,setOnlyFavorites,nav,favorites,onFavorite,isSavedPage}) {
  return <div className="contain page-space"><div className="page-title"><span className="mini-label">YOUR WORLD OF EXPERIENCES</span><h1>{title}<span>.</span></h1><p>Find your people. Pick your moment. Book something memorable.</p></div>
    <div className="discovery-layout"><aside className="filters-panel"><div className="filters-head"><span><SlidersHorizontal size={18}/> Filters</span><button onClick={()=>{setSearch('');setCity('All');setCategory('All');setMaxPrice('');setStartDate('');setEndDate('');setSort('soonest');setOnlyFavorites(false);}}>Clear all</button></div>
      <label htmlFor="event-search">Search events</label><div className="input-with-icon"><Search size={17}/><input id="event-search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Event, venue, city..."/></div>
      <label htmlFor="event-city">City</label><select id="event-city" value={city} onChange={e=>setCity(e.target.value)}>{cityOptions.map(c=><option key={c}>{c}</option>)}</select>
      <label>Category</label><div className="filter-cats">{['All',...categories.map(c=>c.name)].map(c=><button key={c} className={category===c?'active':''} aria-pressed={category===c} onClick={()=>setCategory(c)}>{c}</button>)}</div>
      <label htmlFor="event-price">Maximum ticket price</label><select id="event-price" value={maxPrice} onChange={e=>setMaxPrice(e.target.value)}><option value="">Any price</option><option value="1000">Under PKR 1,000</option><option value="1500">Under PKR 1,500</option><option value="2000">Under PKR 2,000</option><option value="3000">Under PKR 3,000</option></select>
      <label htmlFor="event-start-date">From date</label><input id="event-start-date" type="date" value={startDate} max={endDate||undefined} onChange={e=>setStartDate(e.target.value)}/>
      <label htmlFor="event-end-date">To date</label><input id="event-end-date" type="date" value={endDate} min={startDate||undefined} onChange={e=>setEndDate(e.target.value)}/>
      {!isSavedPage&&<label className="checkbox-line"><input type="checkbox" checked={onlyFavorites} onChange={e=>setOnlyFavorites(e.target.checked)}/> Only saved events</label>}
      <div className="filter-note"><ShieldCheck size={20}/><p>{isDemo?'Reservations in the browser demo are simulated.':'EventHub records reservations. Payments are arranged outside the website.'}</p></div>
    </aside>
    <section className="discovery-results"><div className="results-bar"><div><h2>{loading?'Loading events…':error?'Events unavailable':`${items.length} events found`}</h2><p>{isSavedPage?'Your bookmarked experiences':'Discover events across Pakistan'}</p></div><label>Sort by <select value={sort} onChange={e=>setSort(e.target.value)}><option value="soonest">Date: soonest</option><option value="featured">Featured</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option></select></label></div>
      {error?<Empty icon={AlertCircle} title="Events could not load" text={error} action={onRetry} actionText="Try again"/>:loading?<div className="catalogue-loading" role="status">Loading event listings…</div>:items.length?<div className="event-grid results-grid">{items.map(e=><EventCard key={e.id} event={e} nav={nav} onFavorite={onFavorite} isFavorite={favorites.includes(e.id)}/>)}</div>:<Empty icon={Search} title={totalEvents?'No matching events':'No events available yet'} text={totalEvents?'Try a different city, category or search term.':'Published events will appear here when organisers add them.'} action={()=>{setSearch('');setCity('All');setCategory('All');setMaxPrice('');setStartDate('');setEndDate('');setOnlyFavorites(false);}} actionText="Reset filters"/>}
    </section></div>
  </div>;
}
function Profile({user,nav,onSave,logout,onSignIn}) {
  const [form,setForm] = useState({name:user?.name||'',phone:user?.phone||'',city:user?.city||''});
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  if (!user) return <Empty icon={UserRound} title="Sign in to view your profile" action={onSignIn} actionText="Sign in"/>;
  const change = key => event => setForm(previous => ({...previous,[key]:event.target.value}));
  async function submit(event) {
    event.preventDefault();
    if (form.name.trim().length < 2) return setError('Enter a full name with at least two characters.');
    setBusy(true);
    setError('');
    try {
      await onSave({name:form.name.trim(),phone:form.phone.trim(),city:form.city.trim()});
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }
  return <section className="contain page-space">
    <div className="page-title"><h1>My profile<span>.</span></h1><p>Manage your account and booking details.</p></div>
    <div className="profile-grid">
      <div className="profile-id">
        <div className="profile-avatar">{user.name.trim().split(/\s+/).map(word=>word[0]).slice(0,2).join('').toUpperCase()}</div>
        <h2>{user.name}</h2><p>{user.email}</p><span className="status confirmed">{user.role}</span>
        {user.organizerStatus === 'pending' && <p className="mode-notice">Awaiting Admin Approval for organiser access.</p>}
        {user.organizerStatus === 'rejected' && <p className="mode-notice">Organiser application rejected. Your customer account is still available.</p>}
        <button className="btn btn-muted" onClick={()=>nav(isStaff(user)?'/organizer':'/dashboard')}><LayoutDashboard size={18}/> My dashboard</button>
        <button className="btn btn-muted" onClick={()=>nav('/tickets')}><Ticket size={18}/> My bookings</button>
        <button className="btn btn-muted" onClick={()=>nav('/favorites')}><Heart size={18}/> Saved events</button>
        <button className="btn btn-ghost" onClick={logout}><LogOut size={17}/> Sign out</button>
      </div>
      <div className="white-panel profile-form"><h2>Edit profile</h2>
        <form onSubmit={submit}>
          <label>Full name<input required minLength={2} maxLength={100} autoComplete="name" value={form.name} onChange={change('name')}/></label>
          <label>Email address<input value={user.email} readOnly/></label>
          <label>Phone<input type="tel" autoComplete="tel" maxLength={30} value={form.phone} onChange={change('phone')}/></label>
          <label>City<input maxLength={60} autoComplete="address-level2" value={form.city} onChange={change('city')}/></label>
          {error&&<p className="error-line" role="alert">{error}</p>}
          <button className="btn btn-coral" disabled={busy}><Check size={17}/> Save changes</button>
        </form>
      </div>
    </div>
  </section>;
}
function Empty({icon:Icon=Search,title,text,action,actionText}) {return <div className="empty-state"><Icon size={38}/><h2>{title}</h2>{text&&<p>{text}</p>}{action&&<button className="btn btn-coral" onClick={action}>{actionText||'Explore events'} <ArrowRight size={17}/></button>}</div>}
function AccessDenied({nav,title='This page is restricted'}) {return <Empty icon={ShieldCheck} title={title} text="Sign in with the right account or return to the homepage." action={()=>nav('/')} actionText="Go home"/>}
export default App;
