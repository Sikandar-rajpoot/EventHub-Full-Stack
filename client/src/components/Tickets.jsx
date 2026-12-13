import QRCode from 'react-qr-code';
import { ArrowLeft, ArrowRight, CalendarDays, Download, MapPin, QrCode, Ticket } from 'lucide-react';
import { dateLabel, localDateKey, money } from '../lib/ticketing.js';
import { isDemo, mediaUrl } from '../lib/api.js';

const STATUS = { confirmed: isDemo ? 'Demo confirmed' : 'Confirmed', 'checked-in': 'Checked in', cancelled: 'Cancelled' };

function TicketList({ bookings, nav, cancel }) {
  if (!bookings.length) return <p className="bodycopy">No bookings to show.</p>;
  return <div className="ticket-list">{bookings.map(booking => <article className="ticket-item" key={booking.id}>
    {booking.event?.image && <img src={mediaUrl(booking.event.image)} loading="lazy" decoding="async" alt="" onError={error => { error.currentTarget.hidden = true; }} />}
    <div className="ticket-item-content">
      <span className="mini-label">{booking.tierName || 'Event pass'}</span><h3>{booking.event?.title || 'Event'}</h3>
      <p><CalendarDays size={15} />{dateLabel(booking.event?.date)}{booking.event?.city ? ` · ${booking.event.city}` : ''}</p>
      {booking.seatIds?.length > 0 && <p>Seats {booking.seatIds.join(', ')}</p>}
      <div className="ticket-item-foot"><b>{money(booking.total)}</b><span className={`status ${booking.status}`}>{STATUS[booking.status]}</span></div>
    </div>
    <div className="ticket-actions">
      <button className="btn btn-coral btn-small" onClick={() => nav('/ticket/' + booking.id)}>{booking.status === 'cancelled' ? 'View booking' : 'View QR ticket'} <QrCode size={16} /></button>
      {booking.status === 'confirmed' && <button className="btn btn-muted btn-small" onClick={() => cancel(booking.id)}>Cancel booking</button>}
    </div>
  </article>)}</div>;
}

export function MyTickets({ bookings, user, nav, cancel, dashboard, onSignIn }) {
  if (!user) return <section className="contain page-space"><h1>Sign in to view your bookings</h1><button className="btn btn-coral" onClick={onSignIn}>Sign in</button></section>;
  const today = localDateKey();
  const upcoming = bookings.filter(booking => booking.status === 'confirmed' && booking.event?.date >= today)
    .sort((a, b) => a.event.date.localeCompare(b.event.date));
  const upcomingIds = new Set(upcoming.map(booking => booking.id));
  const history = bookings.filter(booking => !upcomingIds.has(booking.id));
  return <section className="contain page-space">
    <div className="page-title"><h1>{dashboard ? 'My dashboard' : 'My tickets'}<span>.</span></h1><p>{dashboard ? `Welcome, ${user.name}. Manage your upcoming events and booking history.` : 'View your reservations and digital tickets.'}</p></div>
    {dashboard && <div className="dashboard-links">
      <button className="btn btn-muted" onClick={() => nav('/favorites')}>Saved events</button>
      <button className="btn btn-muted" onClick={() => nav('/profile')}>Edit profile</button>
    </div>}
    <div className="ticket-stats"><span><Ticket size={20} /> {upcoming.length} upcoming</span><span><CalendarDays size={20} /> {bookings.length} total bookings</span></div>
    {!bookings.length ? <div className="empty-state"><Ticket size={32} /><h2>No tickets yet</h2><p>Browse events to make your first reservation.</p>
      <button className="btn btn-coral" onClick={() => nav('/events')}>Explore events <ArrowRight size={17} /></button>
    </div> : dashboard ? <>
      <h2>Upcoming bookings</h2><TicketList bookings={upcoming} nav={nav} cancel={cancel} />
      <h2>Past and cancelled bookings</h2><TicketList bookings={history} nav={nav} cancel={cancel} />
    </> : <TicketList bookings={bookings} nav={nav} cancel={cancel} />}
  </section>;
}

export function TicketPage({ booking, user, nav, onSignIn }) {
  if (!booking) return <section className="contain page-space"><h1>{user ? 'Ticket not found' : 'Sign in to view your ticket'}</h1>
    <button className="btn btn-coral" onClick={user ? () => nav('/tickets') : onSignIn}>{user ? 'My tickets' : 'Sign in'}</button>
  </section>;
  const cancelled = booking.status === 'cancelled';
  return <section className="contain ticket-page">
    <button className="back-link no-print" onClick={() => nav('/tickets')}><ArrowLeft size={17} /> All my tickets</button>
    <div className="page-title no-print"><h1>{cancelled ? 'Booking cancelled' : 'Your digital ticket'}<span>.</span></h1>
      <p>{cancelled ? 'This booking is closed.' : booking.status === 'confirmed' ? 'Your reservation is confirmed.' : 'This ticket has been checked in.'}</p>
    </div>
    <div className="qr-ticket">
      <div className="qr-left"><span>✳ EVENTHUB · E-TICKET</span><h2>{booking.event?.title || 'Event'}</h2>
        <div className="qr-meta">
          <p><CalendarDays size={16} />{dateLabel(booking.event?.date)}{booking.event?.time ? ` · ${booking.event.time}` : ''}</p>
          <p><MapPin size={16} />{[booking.event?.venue, booking.event?.city].filter(Boolean).join(', ')}</p>
          <p><Ticket size={16} />{booking.tierName} · {booking.quantity} {booking.quantity === 1 ? 'ticket' : 'tickets'}</p>
          {booking.seatIds?.length > 0 && <p><b>Seats:</b> {booking.seatIds.join(', ')}</p>}
        </div>
        <div className="qr-owner">BOOKED FOR <strong>{booking.attendee?.name || booking.user?.name || user?.name || 'Customer'}</strong></div>
        <span className={`status ${booking.status}`}>{STATUS[booking.status]}</span>
      </div>
      <div className="qr-right">
        {!cancelled && <div className="qr-square"><QRCode value={booking.code || booking.id} size={160} title={`Booking reference for ${booking.event?.title || 'Event'}`} fgColor="#111827" bgColor="#ffffff" /></div>}
        <b>{booking.code}</b><small>Booking reference</small>
      </div>
    </div>
    <p className="ticket-footer-note">{isDemo ? 'Browser demo ticket for LHPK6019.' : 'Present the booking reference at check-in. EventHub does not collect payment.'}</p>
    <div className="print-actions no-print">
      {!cancelled && <button className="btn btn-coral" onClick={() => window.print()}><Download size={18} /> Print / Save as PDF</button>}
      <button className="btn btn-muted" onClick={() => nav('/events')}>Explore more events <ArrowRight size={17} /></button>
    </div>
  </section>;
}
