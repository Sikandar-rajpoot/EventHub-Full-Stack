import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight, CalendarPlus, ChevronDown, CircleCheck, Compass, LayoutDashboard, Mail, MapPin,
  Plus, QrCode, Radio, Search, ShieldCheck, Target, Ticket, Users
} from 'lucide-react';
import { api, isDemo } from '../lib/api.js';
import './company.css';

const COMPANY_LINKS = [
  ['About Us', '/about'],
  ['Our Services', '/services'],
  ['Contact Us', '/contact']
];
const copyrightYear = new Date().getFullYear();

export function CompanyMenu({ route }) {
  const disclosure = useRef(null);
  const current = COMPANY_LINKS.some(([, path]) => path === route);
  return <details className="company-menu" ref={disclosure}
    onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
    }}
    onKeyDown={event => {
      if (event.key === 'Escape' && disclosure.current.open) {
        disclosure.current.open = false;
        disclosure.current.querySelector('summary').focus();
      }
    }}>
    <summary className={current ? 'nav-active' : undefined}>Company <ChevronDown size={14} aria-hidden="true" /></summary>
    <ul>{COMPANY_LINKS.map(([label, path]) => <li key={path}>
      <a href={`#${path}`} aria-current={route === path ? 'page' : undefined} onClick={() => { disclosure.current.open = false; }}>{label}</a>
    </li>)}</ul>
  </details>;
}

export function MobileCompanyLinks({ route, onNavigate }) {
  return <div className="mobile-company">{COMPANY_LINKS.map(([label, path]) =>
    <a key={path} href={`#${path}`} aria-current={route === path ? 'page' : undefined} onClick={onNavigate}>
      {label} <ArrowRight size={16} aria-hidden="true" />
    </a>
  )}</div>;
}

function PageHeading({ title, description, children }) {
  const heading = useRef(null);
  useEffect(() => { heading.current.focus({ preventScroll: true }); }, []);
  return <header className="company-hero">
    <div className="company-hero-copy">
      <h1 ref={heading} tabIndex={-1}>{title}<span>.</span></h1>
      <p>{description}</p>
      {children}
    </div>
  </header>;
}

function Actions({ createPath }) {
  return <div className="company-actions">
    <a className="btn btn-coral" href="#/events">Explore Events <ArrowRight size={17} aria-hidden="true" /></a>
    <a className="btn btn-muted" href={`#${createPath}`}><Plus size={17} aria-hidden="true" /> Add Event</a>
  </div>;
}

const benefits = [
  [Compass, 'Find events that fit', 'Filter published events by city, category, date and price, then save the ones you want to revisit.'],
  [ShieldCheck, 'See what you are booking', 'Check ticket types, prices and available seats before confirming your reservation.'],
  [Users, 'Manage events in one place', 'Take an event from draft to publication, review attendee bookings and verify ticket references at check-in.']
];

const journeys = [
  { title: 'For customers', steps: ['Find an event and review the venue, schedule and ticket types.', 'Choose a quantity or available numbered seats, depending on the event.', 'Confirm your reservation, then open the QR ticket in My Tickets.'] },
  { title: 'For organisers', steps: ['Sign in with an organiser account and choose Add Event.', 'Enter the details, configure ticket tiers and preview the listing before publishing.', 'Review bookings, monitor inventory and use the dashboard to check in tickets.'] }
];

function Cards({ entries }) {
  return <div className="company-grid">{entries.map(([Icon, title, description, link]) =>
    <article className="company-card" key={title}>
      <span className="company-icon"><Icon size={23} aria-hidden="true" /></span>
      <h3>{title}</h3><p>{description}</p>
      {link && <a href={`#${link[1]}`}>{link[0]} <ArrowRight size={16} aria-hidden="true" /></a>}
    </article>
  )}</div>;
}

export function AboutPage({ createPath }) {
  return <article className="contain company-page">
    <PageHeading title="About EventHub" description="EventHub is a student-built platform for discovering and organising events across Pakistan. It brings event listings, ticket choices and organiser tools into one place.">
      <Actions createPath={createPath} />
    </PageHeading>
    <div className="company-grid company-grid-two company-section">
      <section className="company-card"><span className="company-icon"><Target size={23} aria-hidden="true" /></span><h2>Our mission</h2>
        <p>Make local events easier to find and simpler to book, while giving organisers practical tools to publish listings and track reservations.</p>
      </section>
      <section className="company-card"><span className="company-icon"><MapPin size={23} aria-hidden="true" /></span><h2>Our vision</h2>
        <p>Help people discover more of what is happening in their cities and give organisers a straightforward way to bring those audiences together.</p>
      </section>
    </div>
    <section className="company-section"><h2>Why use EventHub?</h2><Cards entries={benefits} /></section>
    <section className="company-section"><h2>How EventHub Works</h2>
      <div className="company-grid company-grid-two">{journeys.map(({ title, steps }) => <article className="company-card" key={title}>
        <h3>{title}</h3><ol className="company-steps">{steps.map(step => <li key={step}>{step}</li>)}</ol>
      </article>)}</div>
    </section>
  </article>;
}

export function ServicesPage({ createPath }) {
  const entries = [
    [Search, 'Event discovery and search', 'Explore published events and narrow your search by city, category, date or price.', ['Browse events', '/events']],
    [Ticket, 'Online ticket booking', 'Choose a ticket tier, review the total and confirm your reservation. EventHub does not collect payments.'],
    [Compass, 'Interactive seat selection', 'Pick available numbered seats on the seat map. General-admission events use a ticket quantity instead.'],
    [QrCode, 'QR-code digital tickets', 'Open a confirmed booking in My Tickets to see its QR and booking reference. Organisers can use the reference for check-in.', ['Open My Tickets', '/tickets']],
    [CalendarPlus, 'Event creation and publishing', 'Prepare a draft, configure the seating and ticket tiers, preview the details and publish when ready.', ['Add Event', createPath]],
    [LayoutDashboard, 'Organiser dashboard and event management', 'Manage your events, review ticket inventory and attendee bookings, and verify check-ins.'],
    [Radio, 'Real-time booking availability', 'In connected mode, event and organiser views receive live availability updates after bookings and cancellations. Browser-demo bookings are stored separately in each browser.']
  ];
  return <article className="contain company-page company-services">
    <PageHeading title="Our Services" description="Discover what’s on, reserve your tickets, or manage your own event from draft to check-in.">
      <Actions createPath={createPath} />
    </PageHeading>
    <section className="company-section"><h2>What you can do on EventHub</h2><Cards entries={entries} /></section>
  </article>;
}

const FIELDS = [
  { id: 'name', label: 'Name', maxLength: 100, autoComplete: 'name' },
  { id: 'email', label: 'Email', maxLength: 160, autoComplete: 'email', type: 'email' },
  { id: 'subject', label: 'Subject', maxLength: 120 },
  { id: 'message', label: 'Message', maxLength: 2000 }
];
const emptyForm = { name: '', email: '', subject: '', message: '' };

function contactErrors({ name, email, subject, message }) {
  const errors = {};
  if (name.length < 2 || name.length > 100) errors.name = 'Enter a name between 2 and 100 characters.';
  if (email.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Enter a valid email address.';
  if (subject.length < 3 || subject.length > 120) errors.subject = 'Enter a subject between 3 and 120 characters.';
  if (message.length < 10 || message.length > 2000) errors.message = 'Enter a message between 10 and 2,000 characters.';
  return errors;
}

const questions = [
  ['Where can I find my ticket?', 'Sign in and open My Tickets. Select the confirmed booking to view the QR and its reference.', ['Go to My Tickets', '/tickets']],
  ['Can I cancel a booking?', 'You can cancel a confirmed booking from My Tickets before it has been checked in. Cancellation releases the reserved seats or ticket quantity.'],
  ['How do I publish an event?', 'Use Add Event and sign in with an organiser account. In connected mode, an administrator can activate organiser access for an existing customer account.'],
  ['Does EventHub collect payments?', 'Connected mode reserves tickets and records the quoted total. EventHub has no payment gateway. Browser demo reservations remain in the browser.'],
  ['What happens to my contact message?', 'Connected mode saves your message and returns a reference. There is no email notification or reply workflow. In browser demo mode you can check the form, and nothing is saved or sent.']
];

export function ContactPage({ createPath }) {
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [feedback, setFeedback] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  function update(id, value) {
    setForm(current => ({ ...current, [id]: value }));
    setErrors(current => ({ ...current, [id]: undefined }));
    setFeedback(null);
  }

  async function submit(event) {
    event.preventDefault();
    if (submitting) return;
    setFeedback(null);
    const details = Object.fromEntries(Object.entries(form).map(([key, value]) => [key, value.trim()]));
    const issues = contactErrors(details);
    setErrors(issues);
    const invalid = Object.keys(issues)[0];
    if (invalid) {
      event.currentTarget.elements.namedItem(invalid).focus();
      return;
    }
    if (isDemo) {
      setFeedback({ text: 'The form is filled in correctly. Submitting messages requires connected mode.' });
      return;
    }
    setSubmitting(true);
    try {
      const reference = await api.submitContact(details);
      setForm(emptyForm);
      setFeedback({ text: 'Your message was saved.', reference });
    } catch (error) {
      setFeedback({ error: true, text: error instanceof TypeError
        ? 'Could not reach EventHub. Your message is still here. Check your connection and try again.'
        : error.message });
    } finally {
      setSubmitting(false);
    }
  }

  return <article className="contain company-page">
    <PageHeading title="Contact Us" description="Have a question about an EventHub booking or organising an event? Check the FAQs or use the form below." />
    <div className="company-contact company-section">
      <section className="company-card" aria-labelledby="contact-form-title">
        <span className="company-icon"><Mail size={23} aria-hidden="true" /></span>
        <h2 id="contact-form-title">Write a message</h2>
        <p id="contact-mode">{isDemo ? 'Browser demo only. This form checks your inputs without sending or storing your message.'
          : 'Messages are saved in EventHub. Include only the details needed for your question, and leave out passwords and payment information.'}</p>
        <form className="company-form" noValidate onSubmit={submit} aria-describedby="contact-mode">
          {FIELDS.map(({ id, label, ...attributes }) => {
            const Field = id === 'message' ? 'textarea' : 'input';
            return <div className={`company-field company-field-${id}`} key={id}>
              <label htmlFor={`contact-${id}`}>{label}</label>
              <Field id={`contact-${id}`} name={id} {...attributes} rows={id === 'message' ? 6 : undefined} required
                value={form[id]} readOnly={submitting} aria-invalid={Boolean(errors[id])}
                aria-describedby={errors[id] ? `contact-${id}-error` : undefined}
                onChange={event => update(id, event.target.value)} />
              {errors[id] && <p id={`contact-${id}-error`} className="company-field-error" role="alert">{errors[id]}</p>}
            </div>;
          })}
          {feedback && <div className={`company-feedback${feedback.error ? ' company-field-error' : ''}`} role={feedback.error ? 'alert' : 'status'}>
            {feedback.reference && <CircleCheck size={19} aria-hidden="true" />}
            <div>{feedback.text}{feedback.reference && <div>Reference <code>{feedback.reference}</code></div>}</div>
          </div>}
          <button className="btn btn-coral" type="submit" disabled={submitting}>
            {submitting ? 'Saving message…' : isDemo ? 'Check message' : 'Save message'} <ArrowRight size={17} aria-hidden="true" />
          </button>
        </form>
      </section>
      <section className="company-card company-faq"><h2>Frequently asked questions</h2>
        {questions.map(([question, answer, link]) => <details key={question}>
          <summary>{question} <ChevronDown size={17} aria-hidden="true" /></summary>
          <p>{answer}</p>{link && <a href={`#${link[1]}`}>{link[0]} <ArrowRight size={15} aria-hidden="true" /></a>}
        </details>)}
        <Actions createPath={createPath} />
      </section>
    </div>
  </article>;
}

export function SiteFooter({ createPath, organiserPath }) {
  const groups = [
    ['Explore', [['Explore Events', '/events'], ['Saved events', '/favorites'], ['My Tickets', '/tickets']]],
    ['Organisers', [['Add Event', createPath], ['Organiser access', organiserPath], ['My profile', '/profile']]],
    ['Company', COMPANY_LINKS]
  ];
  return <footer className="footer company-footer">
    <div className="contain company-footer-main">
      <div className="company-footer-brand">
        <a className="brand" href="#/" aria-label="EventHub homepage"><span className="brand-star" aria-hidden="true">✳</span>Event<span>Hub</span><b>.</b></a>
        <p>Event discovery, ticket reservations and organiser tools for events across Pakistan.</p>
      </div>
      {groups.map(([label, links]) => <nav key={label} aria-label={`Footer ${label}`}>
        <h2>{label}</h2>
        <ul>{links.map(([text, path]) => <li key={text}><a href={`#${path}`}>{text}</a></li>)}</ul>
      </nav>)}
    </div>
    <div className="contain company-footer-bottom"><span>© {copyrightYear} EventHub</span><span>{isDemo ? 'Browser demo · Payments simulated' : 'Independent academic project · Reservations only'}</span></div>
  </footer>;
}
