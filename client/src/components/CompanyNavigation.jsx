import { useRef } from 'react';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { isDemo } from '../lib/api.js';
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
