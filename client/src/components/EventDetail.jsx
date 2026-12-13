import { useState } from 'react';
import { ArrowLeft, ArrowRight, CalendarDays, Check, Clock3, Heart, MapPin, Navigation, ShieldCheck } from 'lucide-react';
import { isDemo, mediaUrl } from '../lib/api.js';
import { dateLabel, httpUrl, inventory, money } from '../lib/ticketing.js';

const onSale = tier => tier.quantityAvailable > 0 && tier.salesOpen !== false;

export default function EventDetail({ event, nav, onBook, isFavorite, onFavorite }) {
  const [tierId, setTierId] = useState(null);
  if (!event) return <section className="contain page-space"><h1>Event not found</h1><button className="btn btn-muted" onClick={() => nav('/events')}>Browse events</button></section>;
  const { total, booked, available, tiers } = inventory(event);
  const selected = tiers.find(tier => tier.id === tierId && onSale(tier)) ?? tiers.find(onSale);
  const address = [event.venue, event.address, event.city, 'Pakistan'].filter(Boolean).join(', ');
  const map = httpUrl(event.location) ? event.location : 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(address);
  const gallery = (event.gallery ?? []).map(mediaUrl).filter(httpUrl);

  return <section className="contain detail-page">
    <button className="back-link" onClick={() => nav('/events')}><ArrowLeft size={17} /> Back to events</button>
    <div className="detail-cover">
      {event.image && <img src={mediaUrl(event.image)} alt="" onError={failure => { failure.currentTarget.hidden = true; }} />}
      <div className="detail-cover-fade" />
      <div className="detail-cover-title"><span className="category-pill static-pill">{event.category}</span><h1>{event.title}</h1>
        <div><CalendarDays size={16} />{dateLabel(event.date)}<MapPin size={16} />{event.city}</div>
      </div>
    </div>
    <div className="detail-grid">
      <div className="detail-main">
        <div className="detail-chips">
          <span><CalendarDays size={16} />{dateLabel(event.date)}</span>
          <span><Clock3 size={16} />{event.time}{event.endTime ? ` – ${event.endTime}` : ''}</span>
          <span><MapPin size={16} />{event.city}</span>
        </div>
        <div className="white-panel"><h2>About the event</h2><p className="bodycopy event-description">{event.description}</p></div>
        {gallery.length > 0 && <div className="white-panel"><h2>Gallery</h2><div className="event-gallery">{gallery.map((url, index) =>
          <a href={url} target="_blank" rel="noreferrer" key={index}><img src={url} loading="lazy" decoding="async" alt={`${event.title} gallery photo ${index + 1}`} /></a>
        )}</div></div>}
        <div className="white-panel"><h2>Venue & schedule</h2>
          <div className="venue-row"><span><MapPin size={24} /></span><div><b>{event.venue}</b><p>{[event.address, event.city, 'Pakistan'].filter(Boolean).join(', ')}</p></div></div>
          <p className="bodycopy">{dateLabel(event.date)} · {event.time}{event.endTime ? `–${event.endTime}` : ''}</p>
          <a className="outline-action" target="_blank" rel="noreferrer" href={map}><Navigation size={17} /> View venue map</a>
        </div>
        <div className="white-panel"><h2>Organiser</h2><p className="bodycopy">Hosted by {event.organizerName || 'EventHub Organizer'}</p></div>
      </div>
      <aside className="detail-sidebar"><div className="booking-widget">
        <h2>Ticket availability</h2>
        <dl className="inventory-summary">
          {total !== null && <div><dt>Total seats</dt><dd>{total}</dd></div>}
          {booked !== null && <div><dt>Booked seats</dt><dd>{booked}</dd></div>}
          <div><dt>Available seats</dt><dd>{available}</dd></div>
        </dl>
        {!isDemo && total === null && <p className="bodycopy muted-sm">The API provides remaining ticket quantities for each category.</p>}
        {event.seatingMode === 'reserved' && <p className="mode-notice">Numbered seating{isDemo ? ' · Browser demo' : ''}</p>}
        <div className="ticket-tier-list" aria-label="Ticket categories">{tiers.map(tier =>
          <button key={tier.id} className={`tier-row ${selected?.id === tier.id ? 'selected' : ''}`} onClick={() => setTierId(tier.id)} disabled={!onSale(tier)} aria-pressed={selected?.id === tier.id}>
            <span className="tier-radio">{selected?.id === tier.id && <Check size={13} />}</span>
            <span className="tier-info"><b>{tier.name}</b><small>{!tier.quantityAvailable ? 'Sold out' : tier.salesOpen === false ? `Sales paused · ${tier.quantityAvailable} remaining` : `${tier.quantityAvailable} remaining`}</small></span>
            <strong>{money(tier.price)}</strong>
          </button>
        )}</div>
        <button className="btn btn-coral btn-block" disabled={!selected} onClick={() => onBook(event.id, selected.id)}>{selected ? 'Continue to booking' : available ? 'Tickets unavailable' : 'Sold out'} <ArrowRight size={18} /></button>
        <button className="save-event-action" aria-pressed={isFavorite} onClick={onFavorite}><Heart size={17} fill={isFavorite ? 'currentColor' : 'none'} />{isFavorite ? 'Saved to favourites' : 'Save this event'}</button>
        <p className="checkout-note"><ShieldCheck size={17} /> {isDemo ? 'Simulated checkout' : 'Reservations without online payment'}</p>
      </div></aside>
    </div>
  </section>;
}
