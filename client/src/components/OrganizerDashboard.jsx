import { useState } from 'react';
import { CalendarDays, Edit3, LoaderCircle, Plus, QrCode, Ticket, Trash2, Users, Wallet } from 'lucide-react';
import EventEditor from './EventEditor.jsx';
import { isDemo, mediaUrl } from '../lib/api.js';
import AdminContactInbox from './AdminContactInbox.jsx';
import { dateLabel, holdsTickets, inventory, money } from '../lib/ticketing.js';

function CheckIn({ onCheckin }) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setResult(null);
    try {
      setResult(await onCheckin(code));
      setCode('');
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }
  return <div className="white-panel checkin-panel"><h2>QR ticket check-in</h2>
    <p className="bodycopy">Use a QR scanner that types into the reference field, or enter the reference printed on the ticket.</p>
    <form onSubmit={submit}><label>Ticket reference<input value={code} onChange={event => setCode(event.target.value)} required autoComplete="off" /></label>
      <button className="btn btn-coral" disabled={busy || !code.trim()}><QrCode size={17} /> Verify & check in</button>
    </form>
    {error && <p role="alert" className="error-line">{error}</p>}
    {result && <p role="status" className="success-line">Checked in {result.quantity} {result.quantity === 1 ? 'ticket' : 'tickets'} for {result.event}.</p>}
  </div>;
}

const applicationLabels = { pending: 'Awaiting approval', approved: 'Approved', rejected: 'Rejected' };

function AdminUsers({ users, onReview, onRefresh }) {
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const pending = users.filter(account => account.organizerStatus === 'pending');

  async function perform(id, action) {
    setBusy(id);
    setError('');
    setNotice('');
    try {
      setNotice(await action());
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy('');
    }
  }

  function review(account, status) {
    const verb = status === 'approved' ? 'Approve' : 'Reject';
    if (!window.confirm(`${verb} the organiser application for ${account.name}?`)) return;
    perform(account.id, async () => {
      await onReview(account.id, status);
      return `Organiser application ${status} for ${account.name}.`;
    });
  }

  return <div className="white-panel">
    {!isDemo && <>
      <div className="organizer-review-header">
        <h2>Pending organiser applications ({pending.length})</h2>
        <button className="btn btn-muted btn-small" disabled={!!busy} onClick={() => perform('refresh', async () => {
          await onRefresh();
          return 'User list refreshed.';
        })}>{busy === 'refresh' ? 'Refreshing…' : 'Refresh users'}</button>
      </div>
      {error && <p className="error-line" role="alert">{error}</p>}
      {notice && <p className="success-line" role="status">{notice}</p>}
      {!pending.length && <p className="bodycopy">No organiser applications are awaiting review.</p>}
      {pending.length > 0 && <ul className="organizer-applications">{pending.map(account => <li key={account.id}>
        <div><h3>{account.name}</h3><p>{account.email}</p>
          <p>{[account.organizationName, account.city, account.phone].filter(Boolean).join(' · ') || 'No business details on this earlier application'}</p>
          {account.organizerRequestedAt && <p>Applied {dateLabel(account.organizerRequestedAt.slice(0, 10))}</p>}
        </div>
        <div className="organizer-review-actions" aria-busy={busy === account.id}>
          <button className="btn btn-coral btn-small" disabled={!!busy} aria-label={`Approve application for ${account.name}`} onClick={() => review(account, 'approved')}>Approve</button>
          <button className="btn btn-danger btn-small" disabled={!!busy} aria-label={`Reject application for ${account.name}`} onClick={() => review(account, 'rejected')}>Reject</button>
        </div>
      </li>)}</ul>}
    </>}
    <h2>Registered users ({users.length})</h2>
    <div className="table-scroll"><table>
      <thead><tr>{['Name', 'Email', 'Role', 'City', ...(!isDemo ? ['Organiser application'] : [])].map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead>
      <tbody>{users.map(account => <tr key={account.id}><td>{account.name}</td><td>{account.email}</td><td>{account.role}</td><td>{account.city || '—'}</td>
        {!isDemo && <td>{applicationLabels[account.organizerStatus] || '—'}</td>}</tr>)}</tbody>
    </table></div>
  </div>;
}

export default function OrganizerDashboard({ route, nav, user, events, bookings, stats, users, error, onSave, onDelete, onCheckin, onReview, onRefreshUsers, onAdminCancellation, categories, cities }) {
  const admin = user.role === 'admin';
  const currentId = route.startsWith('/organizer/edit/') ? route.split('/')[3] : null;
  const current = events?.find(event => event.id === currentId);
  if (route === '/organizer/new') return <EventEditor key="new" onSave={onSave} nav={nav} user={user} categories={categories} cities={cities} />;
  if (error) return <section className="contain page-space"><p className="error-line" role="alert">{error}</p>
    <button className="btn btn-muted" onClick={() => window.location.reload()}>Try again</button>
  </section>;
  if (!events) return <div className="loading-screen" role="status"><LoaderCircle className="spin" /> Loading workspace…</div>;
  if (currentId) return current ? <EventEditor key={currentId} item={current} onSave={onSave} nav={nav} user={user} categories={categories} cities={cities}
    locked={inventory(current, bookings).booked > 0} /> :
    <section className="contain page-space"><h1>Event not found</h1><button className="btn btn-muted" onClick={() => nav('/organizer/events')}>Manage events</button></section>;

  const rows = events.map(event => ({ event, counts: inventory(event, bookings) }));
  const published = rows.filter(({ event }) => event.status === 'published');
  const total = published.reduce((sum, { counts }) => sum + counts.total, 0);
  const available = published.reduce((sum, { counts }) => sum + counts.available, 0);
  const booked = bookings.filter(holdsTickets).reduce((sum, booking) => sum + booking.quantity, 0);
  const view = route.split('/')[2] || 'overview';
  const tabs = [['Overview', ''], ['Events', '/events'], ['Inventory', '/inventory'], ['Bookings', '/bookings'], ['Check-in', '/checkin']];
  if (admin) tabs.push(['Users', '/users']);
  if (admin && !isDemo) tabs.push(['Contact messages', '/contact']);
  const cards = [
    [CalendarDays, 'Total events', events.length], [Ticket, 'Published ticket capacity', total],
    [Ticket, 'Booked tickets', booked], [Ticket, 'Available capacity', available],
    [Users, 'Total bookings', bookings.length], [Users, 'Checked-in bookings', stats?.checkedIn ?? 0],
    [Wallet, isDemo ? 'Demo revenue' : 'Reservation value · payments uncollected', money(stats?.revenue)]
  ];
  if (admin) cards.push([Users, 'Registered users', users.length]);

  return <section className="contain page-space">
    <div className="page-title organizer-title"><div><h1>{admin ? 'Admin dashboard' : 'Organiser dashboard'}<span>.</span></h1>
      <p>{isDemo ? 'Browser demo workspace' : 'Connected EventHub API'} · Manage events and attendees.</p>
    </div><button className="btn btn-coral" onClick={() => nav('/organizer/new')}><Plus size={18} /> Create event</button></div>
    <div className="staff-stats">{cards.map(([Icon, label, value]) => <div key={label}><Icon size={22} /><span>{label}</span><strong>{value}</strong></div>)}</div>
    <nav className="staff-tabs" aria-label="Workspace">{tabs.map(([label, path]) =>
      <button key={path} className={route === '/organizer' + path ? 'active' : ''} aria-current={route === '/organizer' + path ? 'page' : undefined} onClick={() => nav('/organizer' + path)}>{label}</button>
    )}</nav>
    {view === 'overview' && <div className="staff-bottom">
      <div className="white-panel"><h2>Event performance</h2>
        {!published.length && <p className="bodycopy">Publish an event to see its ticket performance.</p>}
        {published.slice(0, 8).map(({ event, counts }) => <div className="performance-row" key={event.id}>
          <div><b>{event.title}</b><span>{counts.booked} of {counts.total} booked</span></div>
          <progress max={counts.total || 1} value={counts.booked} aria-label={`${event.title} tickets booked`} />
        </div>)}
        {published.length > 8 && <button className="btn btn-muted btn-small" onClick={() => nav('/organizer/inventory')}>View full inventory</button>}
      </div>
      <div className="white-panel"><h2>Recent bookings</h2>
        {!bookings.length && <p className="bodycopy">Reservations will appear here.</p>}
        {bookings.slice(0, 5).map(booking => <div className="activity-row" key={booking.id}><span><Ticket size={18} /></span><div><b>{booking.event?.title || 'Event'}</b>
          <p>{booking.attendee?.name || booking.user?.name || 'Customer'} · {booking.quantity} tickets</p></div><strong>{money(booking.total)}</strong></div>)}
      </div>
    </div>}
    {view === 'events' && <div className="white-panel"><h2>Manage events ({events.length})</h2>
      {!events.length && <p className="bodycopy">Create an event to start accepting reservations.</p>}
      <div className="admin-event-list">{rows.map(({ event, counts }) => <article className="admin-event" key={event.id}>
        {event.image && <img src={mediaUrl(event.image)} loading="lazy" decoding="async" alt="" onError={failure => { failure.currentTarget.hidden = true; }} />}
        <div className="admin-event-info"><h3>{event.title}</h3><p>{[dateLabel(event.date), event.city].filter(Boolean).join(' · ')}</p>
          <span className={`status ${event.status === 'published' ? 'confirmed' : 'draft'}`}>{({ published: 'Published', draft: 'Draft', archived: 'Archived' })[event.status]}</span>
        </div>
        <div className="admin-actions">
          {event.status === 'published' && <button className="btn btn-muted btn-small" onClick={() => nav('/event/' + event.id)}>View event</button>}
          <button className="btn btn-muted btn-small" onClick={() => nav('/organizer/edit/' + event.id)} aria-label={`Edit ${event.title}`}><Edit3 size={16} /> Edit</button>
          <button className="btn btn-danger btn-small" disabled={counts.booked > 0 || event.status === 'archived'} onClick={() => onDelete(event.id)} aria-label={`${isDemo ? 'Delete' : 'Archive'} ${event.title}`}><Trash2 size={16} /> {isDemo ? 'Delete' : 'Archive'}</button>
        </div>
      </article>)}</div>
    </div>}
    {view === 'inventory' && <div className="white-panel"><h2>Ticket inventory</h2>
      {!rows.length ? <p className="bodycopy">Ticket allocations will appear when you create events.</p> : <div className="table-scroll"><table>
        <thead><tr><th scope="col">Event</th><th scope="col">Category</th><th scope="col">Total</th><th scope="col">Booked</th><th scope="col">Available</th><th scope="col">Sales</th></tr></thead>
        <tbody>{rows.flatMap(({ event, counts }) => counts.tiers.map(tier => <tr key={event.id + '/' + tier.id}><td>{event.title}</td><td>{tier.name}</td><td>{tier.total}</td><td>{tier.booked}</td><td>{tier.quantityAvailable}</td>
          <td>{event.status !== 'published' ? event.status : !tier.quantityAvailable ? 'Sold out' : tier.salesOpen === false ? 'Paused' : 'Open'}</td></tr>))}</tbody>
      </table></div>}
    </div>}
    {view === 'bookings' && <div className="white-panel"><h2>Attendee records ({bookings.length})</h2>
      {!bookings.length ? <p className="bodycopy">Attendees appear after the first reservation.</p> : <div className="table-scroll"><table>
        <thead><tr>{['Event', 'Attendee', 'Tickets', 'Seats', 'Total', 'Status', 'Reference', ...(admin && !isDemo ? ['Actions'] : [])].map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead>
        <tbody>{bookings.map(booking => <tr key={booking.id}>
          <td>{booking.event?.title || 'Event'}</td><td>{booking.attendee?.name || booking.user?.name || 'Customer'}<small>{booking.attendee?.email || booking.user?.email}</small></td>
          <td>{booking.quantity}</td><td>{booking.seatIds?.join(', ') || '—'}</td><td>{money(booking.total)}{!isDemo && <small>{booking.paymentStatus === 'unpaid' ? 'Unpaid' : 'Legacy demo'}</small>}</td>
          <td><span className={`status ${booking.status}`}>{booking.status}</span></td><td>{booking.code}</td>
          {admin && !isDemo && <td>{booking.status === 'confirmed' && <button className="btn btn-danger btn-small" onClick={() => onAdminCancellation(booking.id)}>Cancel reservation</button>}</td>}
        </tr>)}</tbody>
      </table></div>}
    </div>}
    {view === 'checkin' && <CheckIn onCheckin={onCheckin} />}
    {view === 'users' && admin && <AdminUsers users={users} onReview={onReview} onRefresh={onRefreshUsers} />}
    {view === 'users' && !admin && <p role="alert" className="error-line">This view requires an admin account.</p>}
    {view === 'contact' && (admin && !isDemo ? <AdminContactInbox /> : <p role="alert" className="error-line">This view requires a connected admin account.</p>)}
  </section>;
}
