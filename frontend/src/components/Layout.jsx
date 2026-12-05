import { Link } from 'react-router-dom'
import { SHOP } from '../config'
import { telLink, whatsappLink } from '../lib/format'
import { PhoneIcon, WhatsAppIcon, PinIcon, ClockIcon } from './Icons'

export function TopBar() {
  return (
    <header className="topbar">
      <div className="container topbar-inner">
        <Link to="/" className="brand">
          <span className="brand-mark">{SHOP.name.charAt(0)}</span>
          <span className="brand-text">
            <span className="brand-name">{SHOP.name}</span>
            <span className="brand-tag">{SHOP.tagline}</span>
          </span>
        </Link>
        <div className="topbar-actions">
          <a className="pill-btn pill-wa" href={whatsappLink()} target="_blank" rel="noreferrer">
            <WhatsAppIcon width={18} height={18} />
            <span className="hide-sm">WhatsApp</span>
          </a>
          <a className="pill-btn" href={telLink()}>
            <PhoneIcon width={17} height={17} />
            <span className="hide-sm">Call</span>
          </a>
        </div>
      </div>
    </header>
  )
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div>
          <p className="footer-name">{SHOP.name}</p>
          <p className="muted">{SHOP.tagline}</p>
          <p className="footer-note">
            Pasand aaya? Call ya WhatsApp karke order karein — hum aapke liye item ready rakhenge.
          </p>
        </div>
        <ul className="footer-list">
          <li>
            <PhoneIcon width={16} height={16} />
            <a href={telLink()}>{SHOP.phone}</a>
          </li>
          <li>
            <WhatsAppIcon width={16} height={16} />
            <a href={whatsappLink()} target="_blank" rel="noreferrer">Chat on WhatsApp</a>
          </li>
          <li>
            <PinIcon width={16} height={16} />
            {SHOP.mapsUrl ? (
              <a href={SHOP.mapsUrl} target="_blank" rel="noreferrer">{SHOP.address}</a>
            ) : (
              <span>{SHOP.address}</span>
            )}
          </li>
          <li>
            <ClockIcon width={16} height={16} />
            <span>{SHOP.hours}</span>
          </li>
        </ul>
      </div>
      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} {SHOP.name}</span>
        <Link to="/admin" className="footer-admin">Owner login</Link>
      </div>
    </footer>
  )
}

export function WhatsAppFab() {
  return (
    <a className="wa-fab" href={whatsappLink()} target="_blank" rel="noreferrer" aria-label="Chat on WhatsApp">
      <WhatsAppIcon width={28} height={28} />
    </a>
  )
}
