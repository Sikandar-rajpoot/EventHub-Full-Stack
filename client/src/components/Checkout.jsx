import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, CalendarDays, CheckCircle2, CreditCard, LoaderCircle, Minus, Plus, ShieldCheck } from 'lucide-react';
import { isDemo, mediaUrl } from '../lib/api.js';
import { BOOKING_LIMIT, PAYMENT_METHODS, dateLabel, money, seatMap } from '../lib/ticketing.js';

const STEPS = ['Tickets & seats', 'Attendee', 'Review & confirm'];
const SEAT_LABELS = { available: 'Available', selected: 'Selected', booked: 'Booked', unavailable: 'Unavailable' };
const onSale = tier => tier.quantityAvailable > 0 && tier.salesOpen !== false;

function SeatPicker({ seats, selected, maximum, onSelect }) {
  return <div className="seat-picker">
    <p className="mode-notice">{isDemo ? 'Browser demo seat map. Availability applies to reservations saved in this browser.' : 'Seat availability is shared with connected customers. The server confirms your seats at checkout.'}</p>
    <div className="seat-stage">Stage</div>
    <div className="seat-grid" role="group" aria-label="Numbered seats">
      {seats.map(seat => {
        const active = selected.includes(seat.id);
        const state = active ? 'selected' : seat.state;
        return <button key={seat.id} type="button" className={`seat seat-${state}`} aria-pressed={active}
          aria-label={`Seat ${seat.id}, ${SEAT_LABELS[state]}`} title={`${seat.tierName} · ${SEAT_LABELS[state]}`}
          disabled={seat.state !== 'available' || (!active && selected.length >= maximum)}
          onClick={() => onSelect(seat.id)}>{seat.id}</button>;
      })}
    </div>
    <ul className="seat-legend">{Object.entries(SEAT_LABELS).map(([key, label]) =>
      <li key={key}><span className={`seat seat-${key}`} aria-hidden="true" />{label}</li>
    )}</ul>
    <p className="bodycopy" aria-live="polite">{selected.length ? `Selected: ${selected.join(', ')}` : 'Choose your seats.'} <small>Up to {maximum} per booking.</small></p>
  </div>;
}

export default function Checkout({ event, route, user, onBook, nav, requireLogin }) {
  const preferredTier = new URLSearchParams(route.split('?')[1]).get('tier');
  const [tierId, setTierId] = useState(preferredTier);
  const [quantity, setQuantity] = useState(1);
  const [seatIds, setSeatIds] = useState([]);
  const [step, setStep] = useState(0);
  const [attendee, setAttendee] = useState({ name: user?.name ?? '', email: user?.email ?? '' });
  const [method, setMethod] = useState(PAYMENT_METHODS[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const stepHeading = useRef(null);
  const bookingRequest = useRef({});
  useEffect(() => { if (step > 0) stepHeading.current?.focus(); }, [step]);
  const tier = event?.ticketTypes.find(ticket => ticket.id === tierId)
    ?? event?.ticketTypes.find(onSale) ?? event?.ticketTypes[0];
  const maximum = tier && onSale(tier) ? Math.min(BOOKING_LIMIT, tier.quantityAvailable) : 0;
  const reserved = event?.seatingMode === 'reserved';
  const seats = useMemo(() => reserved && tier ? seatMap(event, tier.id) : [], [event, reserved, tier]);
  const selected = seatIds.filter(id => seats.some(seat => seat.id === id && seat.state === 'available')).slice(0, maximum);
  const count = reserved ? selected.length : Math.min(quantity, maximum);

  if (!event || !tier || !user) return <div className="contain page-space">
    <h1>{event && !user ? 'Sign in to book tickets' : 'Event unavailable'}</h1>
    <button className="btn btn-muted" onClick={() => event && !user ? requireLogin(route) : nav('/events')}>{event && !user ? 'Sign in' : 'Browse events'}</button>
  </div>;

  function selectSeat(id) {
    setSeatIds(selected.includes(id) ? selected.filter(seat => seat !== id) : [...selected, id]);
  }

  async function next(eventSubmit) {
    eventSubmit.preventDefault();
    setError('');
    if (count < 1 || (reserved && selected.length !== seatIds.length)) {
      setStep(0);
      setSeatIds(selected);
      setError('Review your selection. One or more tickets are unavailable.');
      return;
    }
    if (!reserved && quantity > maximum) {
      setQuantity(maximum);
      setStep(0);
      setError('Availability changed. Review the updated quantity before confirming.');
      return;
    }
    if (step === 0) return setStep(1);
    if (step === 1) {
      if (attendee.name.trim().length < 2) return setError('Enter the attendee’s full name.');
      return setStep(2);
    }
    setBusy(true);
    try {
      const order = { eventId: event.id, tierId: tier.id, quantity: count, seatIds: selected, attendee,
        ...(isDemo ? { paymentMethod: method } : {}) };
      const signature = JSON.stringify(order);
      if (!isDemo && bookingRequest.current.signature !== signature) {
        bookingRequest.current = { signature, id: crypto.randomUUID() };
      }
      await onBook({ ...order, requestId: bookingRequest.current.id });
    } catch (failure) {
      setStep(0);
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return <section className="contain checkout-page">
    <button className="back-link" onClick={() => nav('/event/' + event.id)}><ArrowLeft size={17} /> Back to event</button>
    <div className="page-title"><h1>Book your tickets<span>.</span></h1><p>Reserve tickets for {event.title}. {isDemo ? 'Checkout is simulated.' : 'The confirmed reservation is saved to your account.'}</p></div>
    <ol className="flow-steps" aria-label="Booking progress">{STEPS.map((label, index) =>
      <li key={label} aria-current={step === index ? 'step' : undefined}><span>{index + 1}</span>{label}</li>
    )}</ol>
    <form className="checkout-grid" onSubmit={next}>
      <div className="white-panel flow-panel">
        <h2 ref={stepHeading} tabIndex={-1}>{STEPS[step]}</h2>
        {step === 0 && <>
          <label>Ticket category<select value={tier.id} onChange={change => { setTierId(change.target.value); setQuantity(1); setSeatIds([]); }}>
            {event.ticketTypes.map(ticket => <option key={ticket.id} value={ticket.id} disabled={!onSale(ticket)}>
              {ticket.name} · {money(ticket.price)} · {ticket.salesOpen === false ? 'Sales paused' : ticket.quantityAvailable ? `${ticket.quantityAvailable} remaining` : 'Sold out'}
            </option>)}
          </select></label>
          {!maximum && <p className="mode-notice">This ticket category is unavailable. Select another category if tickets are still on sale.</p>}
          {reserved && <SeatPicker seats={seats} selected={selected} maximum={maximum} onSelect={selectSeat} />}
          {!reserved && <div className="quantity-line"><div><b>General admission quantity</b><small>{tier.quantityAvailable} remaining · Up to {BOOKING_LIMIT} per order</small></div>
            <div className="stepper">
              <button type="button" aria-label="Remove one ticket" disabled={count <= 1} onClick={() => setQuantity(count - 1)}><Minus size={17} /></button>
              <b aria-live="polite">{count}</b>
              <button type="button" aria-label="Add one ticket" disabled={count >= maximum} onClick={() => setQuantity(count + 1)}><Plus size={17} /></button>
            </div></div>}
          <p className="selection-total" aria-live="polite">{money(tier.price * count)} · {count} {count === 1 ? 'ticket' : 'tickets'}</p>
        </>}
        {step === 1 && <>
          <label>Attendee name<input autoComplete="name" required minLength={2} maxLength={100}
            value={attendee.name} onChange={change => setAttendee(previous => ({ ...previous, name: change.target.value }))} /></label>
          <label>Attendee email<input autoComplete="email" type="email" required maxLength={160}
            value={attendee.email} onChange={change => setAttendee(previous => ({ ...previous, email: change.target.value }))} /></label>
        </>}
        {step === 2 && <>
          <p className="bodycopy"><strong>{attendee.name}</strong> · {attendee.email}</p>
          <p className="mode-notice"><ShieldCheck size={18} /> {isDemo ? 'Choose a payment simulation.' : 'Confirm your reservation. Payment is not collected on EventHub.'}</p>
          {isDemo && <fieldset className="payment-options"><legend>Simulated payment method</legend>
            {PAYMENT_METHODS.map(option => <label key={option}><input type="radio" name="payment" checked={method === option} onChange={() => setMethod(option)} /><CreditCard size={18} />{option}</label>)}
          </fieldset>}
        </>}
        {error && <p className="error-line" role="alert">{error}</p>}
        <div className="editor-actions">
          {step > 0 && <button type="button" className="btn btn-muted" disabled={busy} onClick={() => { setError(''); setStep(step - 1); }}><ArrowLeft size={17} /> Back</button>}
          <button type="submit" className="btn btn-coral" disabled={busy || (step === 0 && count < 1)}>
            {busy ? <LoaderCircle className="spin" size={18} /> : step === 2 ? <CheckCircle2 size={18} /> : <ArrowRight size={18} />}
            {step === 2 ? (isDemo ? 'Confirm demo booking' : 'Confirm reservation') : 'Continue'}
          </button>
        </div>
      </div>
      <aside className="checkout-summary"><div className="booking-widget">
        <h2>Order summary</h2>
        <div className="summary-event">{event.image && <img src={mediaUrl(event.image)} alt="" onError={error => { error.currentTarget.hidden = true; }} />}<div><b>{event.title}</b><span><CalendarDays size={13} />{dateLabel(event.date)}</span></div></div>
        <div className="summary-line"><span>{tier.name} × {count}</span><b>{money(tier.price)} each</b></div>
        {reserved && <div className="summary-line"><span>Seats</span><b>{selected.join(', ') || 'None'}</b></div>}
        <div className="summary-total"><span>{isDemo ? 'Demo total' : 'Reservation total'}</span><b>{money(tier.price * count)}</b></div>
      </div></aside>
    </form>
  </section>;
}
