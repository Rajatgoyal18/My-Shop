import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { SHOP } from '../config'
import { CATEGORY_PAGES } from '../lib/catalog'
import { telLink, whatsappLink } from '../lib/format'
import { PhoneIcon, WhatsAppIcon, PinIcon, ClockIcon, SearchIcon, CloseIcon } from './Icons'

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

/**
 * Sticky header: brand, the shop sections in the middle and a search box on the right.
 * On a category page the search box shows that category's name; searching opens /search.
 */
export function TopBar() {
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  const page = CATEGORY_PAGES.find((c) => c.path === pathname)
  const urlQuery = pathname === '/search' ? new URLSearchParams(search).get('q') || '' : ''
  const prefill = urlQuery || page?.nav || ''
  const [q, setQ] = useState(prefill)
  // Phones: the search box stays open on listing pages, so the prefilled name is visible
  const [searchOpen, setSearchOpen] = useState(pathname === '/search' || !!page)

  // Follow the page (back/forward, menu clicks)
  useEffect(() => setQ(prefill), [prefill])

  function submit(e) {
    e.preventDefault()
    const value = q.trim()
    if (!value) return e.currentTarget.querySelector('input')?.focus()
    e.currentTarget.querySelector('input')?.blur()
    navigate(`/search?q=${encodeURIComponent(value)}`)
  }

  const box = (extra) => (
    <form className={`search ${extra}`} role="search" onSubmit={submit}>
      <SearchIcon width={18} height={18} />
      <input
        type="search"
        enterKeyHint="search"
        placeholder="Search saree, shirt, brand…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        aria-label="Search products"
      />
      {q && (
        <button type="button" className="search-clear" onClick={() => setQ('')} aria-label="Clear search box">
          <CloseIcon width={14} height={14} />
        </button>
      )}
      <button type="submit" className="search-go">
        Search
      </button>
    </form>
  )

  return (
    <header className="topbar">
      <div className="container topbar-inner">
        <Brand />
        <nav className="mainnav" aria-label="Shop sections">
          {[{ id: 'home', path: '/', nav: 'Home' }, ...CATEGORY_PAGES].map((n) => {
            const active = pathname === n.path
            return (
              <Link
                key={n.id}
                to={n.path}
                className={`nav-link ${active ? 'active' : ''} ${n.id === 'clearance' ? 'is-sale' : ''}`}
                aria-current={active ? 'page' : undefined}
              >
                {n.nav}
              </Link>
            )
          })}
        </nav>
        <div className="topbar-actions">
          {box('search-inline')}
          <button
            className={`icon-pill search-toggle ${searchOpen ? 'on' : ''}`}
            onClick={() => setSearchOpen((o) => !o)}
            aria-label={searchOpen ? 'Close search' : 'Search'}
            aria-expanded={searchOpen}
          >
            {searchOpen ? <CloseIcon width={17} height={17} /> : <SearchIcon width={17} height={17} />}
          </button>
          <a className="icon-pill" href={telLink()} aria-label="Call us">
            <PhoneIcon width={17} height={17} />
          </a>
          <a className="btn btn-primary btn-sm topbar-wa" href={whatsappLink()} target="_blank" rel="noreferrer" aria-label="WhatsApp us">
            <WhatsAppIcon width={17} height={17} />
            <span className="wa-label">WhatsApp</span>
          </a>
        </div>
      </div>
      {searchOpen && <div className="container search-drawer">{box('search-drawer-box')}</div>}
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
            {CATEGORY_PAGES.map((c) => (
              <li key={c.id}>
                <Link to={c.path}>{c.label}</Link>
              </li>
            ))}
            <li>
              <Link to="/shop">All products</Link>
            </li>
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
