import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, LoaderCircle } from 'lucide-react';
import { api, isDemo, mediaUrl } from '../lib/api.js';
import { dateLabel, httpUrl, money, SEATING_LIMIT } from '../lib/ticketing.js';

const STEPS = ['Event details', 'Venue & schedule', 'Tickets', 'Preview'];
const COVER = 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=1200&q=80';
const TICKETS = [
  { id: 'general', name: 'General Admission', price: 1500, quantity: 100 },
  { id: 'vip', name: 'VIP', price: 3000, quantity: 30 },
  { id: 'premium', name: 'Premium', price: 5000, quantity: 0 }
];

function createForm(item, organizerName) {
  return {
    title: '', category: 'Music', description: '', image: isDemo ? COVER : '', city: 'Lahore', venue: '',
    address: '', location: '', date: '', time: '18:00', endTime: '', organizerName,
    featured: false, seatingMode: 'general', ...item,
    galleryText: item?.gallery?.join('\n') ?? '',
    capacity: item?.capacity ?? (item ? item.ticketTypes.reduce((sum, tier) => sum + (tier.quantityTotal ?? tier.quantityAvailable), 0) : 130),
    ticketTypes: item
      ? item.ticketTypes.map(tier => ({ ...tier, quantity: tier.quantityTotal ?? tier.quantityAvailable }))
      : TICKETS.map(tier => ({ ...tier }))
  };
}

function validate(form, step, publishing = true, existing = false) {
  const gallery = form.galleryText.split(/\r?\n/).map(value => value.trim()).filter(Boolean);
  if (step === 0) {
    if (form.title.trim().length < 3) return 'Enter an event title with at least 3 characters.';
    if (publishing && form.description.trim().length < 8) return 'Enter an event description with at least 8 characters.';
    if (form.image && !httpUrl(mediaUrl(form.image))) return 'Use a valid cover image.';
    if (gallery.length > 6 || gallery.some(url => !httpUrl(mediaUrl(url)))) return 'Choose up to six gallery images.';
    if (publishing && !form.organizerName.trim()) return 'Enter the organiser name.';
  }
  if (step === 1) {
    if (publishing && (!form.venue.trim() || !form.city.trim() || !form.date || !form.time)) return 'Enter a city, venue, date and start time.';
    if ((publishing || form.endTime) && form.date && form.endTime && form.endTime <= form.time) return 'End time must be later than start time on the event date.';
    if (form.location && !httpUrl(form.location)) return 'Use an HTTP or HTTPS map link.';
  }
  if (step === 2) {
    if (!form.ticketTypes.length || form.ticketTypes.some(tier => !tier.name.trim()
      || tier.price === '' || !Number.isFinite(Number(tier.price)) || Number(tier.price) < 0
      || tier.quantity === '' || !Number.isSafeInteger(Number(tier.quantity)) || Number(tier.quantity) < 0)) {
      return 'Each ticket type needs a name, a valid price and a whole-number quantity.';
    }
    const total = form.ticketTypes.reduce((sum, tier) => sum + Number(tier.quantity), 0);
    if (publishing && !total && !existing) return 'Allocate at least one ticket before publishing.';
    if (form.capacity === '' || !Number.isSafeInteger(Number(form.capacity)) || total !== Number(form.capacity)) {
      return 'Ticket quantities must add up to the event capacity.';
    }
    if (form.seatingMode === 'reserved' && total > SEATING_LIMIT) return `Numbered seating supports up to ${SEATING_LIMIT} seats.`;
  }
  return '';
}

export default function EventEditor({ item, onSave, nav, user, categories, cities, locked }) {
  const [form, setForm] = useState(() => createForm(item, user.name));
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const stepHeading = useRef(null);
  useEffect(() => { if (step > 0) stepHeading.current?.focus(); }, [step]);
  const change = (key, value) => setForm(previous => ({ ...previous, [key]: value }));
  const changeTier = (id, key, value) => setForm(previous => ({
    ...previous, ticketTypes: previous.ticketTypes.map(tier => tier.id === id ? { ...tier, [key]: value } : tier)
  }));
  const field = (key, label, attributes = {}) => <label>{label}<input {...attributes} value={form[key]} onChange={event => change(key, event.target.value)} /></label>;
  const go = next => {
    setError('');
    setStep(next);
  };

  async function upload(event, cover) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (!files.length) return;
    const existing = form.galleryText.split(/\r?\n/).map(value => value.trim()).filter(Boolean);
    if (!cover && existing.length + files.length > 6) return setError('Choose up to six gallery images.');
    if (files.some(file => file.size > 5 * 1024 * 1024 || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type))) {
      return setError('Choose JPEG, PNG or WebP files up to 5 MB each.');
    }
    setError('');
    setUploading(true);
    try {
      for (const file of files) {
        const { url } = await api.uploadImage(file);
        if (cover) change('image', url);
        else setForm(previous => ({ ...previous, galleryText: [previous.galleryText, url].filter(Boolean).join('\n') }));
      }
    } catch (failure) {
      setError(failure.message);
    } finally {
      setUploading(false);
    }
  }

  async function save(status) {
    const publishing = status === 'published';
    for (let index = 0; index < STEPS.length - 1; index++) {
      const problem = validate(form, index, publishing, item?.status === 'published');
      if (problem) {
        setStep(index);
        setError(problem);
        return;
      }
    }
    const { galleryText, ticketTypes, ...fields } = form;
    const gallery = galleryText.split(/\r?\n/).map(value => value.trim()).filter(Boolean);
    const tiers = ticketTypes.map(({ id, name, price, quantity, salesOpen }) => ({
      id, name: name.trim(), price: Number(price), quantityAvailable: Number(quantity),
      quantityTotal: Number(quantity), salesOpen: salesOpen !== false
    }));
    setBusy(true);
    setError('');
    try {
      await onSave({ ...fields, title: fields.title.trim(), description: fields.description.trim(), capacity: Number(fields.capacity), gallery, status, ticketTypes: tiers }, item?.id);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  function next(event) {
    event.preventDefault();
    if (busy || uploading) return;
    if (step === STEPS.length - 1) return save('published');
    const problem = validate(form, step, true, item?.status === 'published');
    if (problem) return setError(problem);
    go(step + 1);
  }

  return <section className="contain page-space">
    <button className="back-link" onClick={() => nav('/organizer/events')}><ArrowLeft size={17} /> Manage events</button>
    <div className="page-title"><h1>{item ? 'Edit event' : 'Create your event'}<span>.</span></h1>
      <p>{isDemo ? 'Drafts, event details and numbered seats are saved in this browser demo.' : 'Events and drafts are saved to the EventHub API.'}</p>
    </div>
    <ol className="flow-steps" aria-label="Event creation progress">{STEPS.map((label, index) =>
      <li key={label} aria-current={index === step ? 'step' : undefined}><span>{index + 1}</span>{label}</li>
    )}</ol>
    <form className="event-editor" onSubmit={next} noValidate>
      <div className="white-panel">
        <h2 ref={stepHeading} tabIndex={-1}>{STEPS[step]}</h2>
        {step === 0 && <div className="form-grid">
          {field('title', 'Event title', { maxLength: 140, required: true })}
          <label>Category<select value={form.category} onChange={event => change('category', event.target.value)}>{categories.map(category => <option key={category}>{category}</option>)}</select></label>
          <label className="wide">Event description<textarea rows={5} maxLength={3000} required value={form.description} onChange={event => change('description', event.target.value)} /></label>
          {isDemo ? field('image', 'Cover image URL', { type: 'url' }) : <div className="wide">
            <label htmlFor="event-cover">Cover image (JPEG, PNG or WebP)</label>
            <input id="event-cover" type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading || busy} onChange={event => upload(event, true)} />
            {form.image && <div className="editor-media-item">
              <img src={mediaUrl(form.image)} alt="Event cover preview" />
              <button type="button" className="btn btn-muted btn-small" disabled={uploading || busy} onClick={() => change('image', '')}>Remove cover</button>
            </div>}
          </div>}
          {field('organizerName', 'Organiser name', { maxLength: 100, required: true })}
          {isDemo ? <div className="wide">
            <label htmlFor="event-gallery-urls">Gallery image URLs (optional)</label>
            <textarea id="event-gallery-urls" aria-describedby="event-gallery-hint" rows={3} value={form.galleryText} onChange={event => change('galleryText', event.target.value)} />
            <small className="helper-text" id="event-gallery-hint">Up to six image links, one per line.</small>
          </div> : <div className="wide">
            <label htmlFor="event-gallery">Gallery images (optional)</label>
            <input id="event-gallery" type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={uploading || busy} onChange={event => upload(event, false)} />
            <div className="editor-media-grid">
              {form.galleryText.split(/\r?\n/).filter(Boolean).map((url, index, images) => <div className="editor-media-item" key={url + index}>
                <img src={mediaUrl(url)} alt={`Gallery preview ${index + 1}`} />
                <button type="button" className="btn btn-muted btn-small" disabled={uploading || busy}
                  onClick={() => change('galleryText', images.filter((_, position) => position !== index).join('\n'))}>Remove image {index + 1}</button>
              </div>)}
            </div>
          </div>}
          <label className="wide checkbox-line"><input type="checkbox" checked={form.featured} onChange={event => change('featured', event.target.checked)} /> Feature this event on the homepage</label>
        </div>}
        {step === 1 && <div className="form-grid">
          <label>City<input list="event-cities" required maxLength={60} value={form.city} onChange={event => change('city', event.target.value)} /></label>
          <datalist id="event-cities">{cities.map(city => <option key={city} value={city} />)}</datalist>
          {field('venue', 'Venue name', { required: true, maxLength: 160 })}
          {field('address', 'Complete address', { maxLength: 200 })}
          {field('location', 'Map link (optional)', { type: 'url' })}
          {field('date', 'Event date', { type: 'date', required: true })}
          {field('time', 'Start time', { type: 'time', required: true })}
          {field('endTime', 'End time', { type: 'time' })}
        </div>}
        {step === 2 && <>
          {locked && <p className="mode-notice">Ticket prices, quantities and seating are locked while this event has active reservations.</p>}
          <div className="form-grid">
            {field('capacity', 'Total event capacity', { type: 'number', min: 0, disabled: locked })}
            <label>Seating mode<select disabled={locked} value={form.seatingMode} onChange={event => change('seatingMode', event.target.value)}>
              <option value="general">General admission</option><option value="reserved">Numbered seats</option>
            </select></label>
          </div>
          {form.ticketTypes.map(tier => <fieldset className="ticket-editor-tier" key={tier.id}>
            <legend>{tier.name || 'Ticket type'}</legend>
            <div className="form-grid ticket-fields">
              <label>Ticket name<input required value={tier.name} onChange={event => changeTier(tier.id, 'name', event.target.value)} /></label>
              <label>Price (PKR)<input required type="number" min="0" step="0.01" disabled={locked} value={tier.price} onChange={event => changeTier(tier.id, 'price', event.target.value)} /></label>
              <label>Seat allocation<input required type="number" min="0" disabled={locked} value={tier.quantity} onChange={event => changeTier(tier.id, 'quantity', event.target.value)} /></label>
              <label className="checkbox-line"><input type="checkbox" checked={tier.salesOpen !== false} onChange={event => changeTier(tier.id, 'salesOpen', event.target.checked)} /> Sales open</label>
            </div>
          </fieldset>)}
          {!locked && TICKETS.filter(ticket => !form.ticketTypes.some(tier => tier.id === ticket.id)).map(ticket =>
            <button className="btn btn-muted btn-small" type="button" key={ticket.id} onClick={() => change('ticketTypes', [...form.ticketTypes, { ...ticket, quantity: 0 }])}>Add {ticket.name}</button>
          )}
        </>}
        {step === 3 && <article className="editor-preview">
          {httpUrl(mediaUrl(form.image)) && <img src={mediaUrl(form.image)} alt="" />}
          <div><p className="mini-label">{form.category} · {form.city}</p><h3>{form.title}</h3>
            <p>{dateLabel(form.date)} · {form.time}{form.endTime && `–${form.endTime}`}</p><p>{form.venue}{form.address && `, ${form.address}`}</p>
            <p>Hosted by {form.organizerName}</p><p className="bodycopy">{form.description}</p>
            <ul>{form.ticketTypes.map(tier => <li key={tier.id}>{tier.name} · {money(tier.price)} · {tier.quantity} tickets{tier.salesOpen === false ? ' (sales paused)' : ''}</li>)}</ul>
          </div>
        </article>}
        {error && <p className="error-line" role="alert">{error}</p>}
        {uploading && <p role="status" className="mode-notice">Uploading event images…</p>}
        <div className="editor-actions">
          {step > 0 && <button className="btn btn-muted" type="button" disabled={busy} onClick={() => go(step - 1)}><ArrowLeft size={16} /> Back</button>}
          {item?.status !== 'published' && <button className="btn btn-muted" type="button" disabled={busy || uploading} onClick={() => save('draft')}>Save draft</button>}
          <button className="btn btn-coral" disabled={busy || uploading} type="submit">
            {busy ? <LoaderCircle className="spin" size={17} /> : step < 3 ? <ArrowRight size={17} /> : <Check size={17} />}
            {step < 3 ? 'Continue' : item?.status === 'published' ? 'Save published changes' : 'Publish event'}
          </button>
        </div>
      </div>
    </form>
  </section>;
}
