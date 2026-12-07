import { Link } from 'react-router-dom'
import { SHOP, CATEGORIES } from '../config'
import { telLink, whatsappLink } from '../lib/format'
import { PhoneIcon, WhatsAppIcon, PinIcon, ClockIcon } from './Icons'
import ThemeToggle from './ThemeToggle'

export function Brand({ tag = SHOP.tagline, small = false, to = '/' }) {
  return (
    <Link to={to} className={`brand ${small ? 'brand-sm' : ''}`}>
      <span className="brand-mark">{SHOP.name.charAt(0)}</span>
      <span className="brand-text">
        <span className="brand-name">{SHOP.name}</span>
        <span className="brand-tag">{tag}</span>
      </span>
    </Link>
  )
}

export function TopBar() {
  return (
    <header className="topbar">
      <div className="container topbar-inner">
        <Brand />
        <div className="topbar-actions">
          <ThemeToggle />
          <a className="icon-pill" href={telLink()} aria-label="Call us">
            <PhoneIcon width={17} height={17} />
          </a>
          <a className="btn btn-primary btn-sm topbar-wa" href={whatsappLink()} target="_blank" rel="noreferrer">
            <WhatsAppIcon width={17} height={17} />
            <span className="hide-sm">WhatsApp</span>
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
        <div className="footer-about">
          <p className="footer-name">{SHOP.name}</p>
          <p className="footer-note">
            Clothing for the whole family. Like something? Call or WhatsApp us — we’ll keep it ready for you at the
            counter.
          </p>
        </div>
        <div>
          <p className="footer-head">Shop</p>
          <ul className="footer-links">
            {CATEGORIES.map((c) => (
              <li key={c.id}>
                <Link to={`/?c=${c.id}#shop`}>{c.label}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="footer-head">Visit &amp; contact</p>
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
      <WhatsAppIcon width={26} height={26} />
    </a>
  )
}
