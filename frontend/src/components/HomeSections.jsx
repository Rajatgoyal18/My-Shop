import { Link } from 'react-router-dom'
import { CATEGORIES, SHOP } from '../config'
import { displayPrice, formatPrice, PRICE_ON_REQUEST, whatsappLink } from '../lib/format'
import ProductImage from './ProductImage'
import { OffBadge } from './Sale'
import { ArrowRightIcon, BagCheckIcon, StoreIcon, WhatsAppIcon } from './Icons'

const PERKS = [
  { icon: StoreIcon, title: 'Visit our store', text: SHOP.address.split(',').slice(-3, -1).join(',').trim() || 'Bathinda' },
  { icon: WhatsAppIcon, title: 'Order on WhatsApp', text: 'We reply in minutes' },
  { icon: BagCheckIcon, title: 'Reserve & pick up', text: 'Your size kept ready' },
]

/**
 * Editorial hero: headline on the left, the newest item in an arch frame on the right,
 * with a floating card for a highlighted (sale) item and an "Up to X% off" sticker.
 */
export function Hero({ products, sale, onShop, onSale }) {
  const withPhoto = (products || []).filter((p) => p.in_stock && p.images.length)
  const feature = withPhoto[0]
  const spotlight = sale.items.find((p) => p.in_stock && p.images.length && p.id !== feature?.id) || withPhoto[1]
  const loading = !products

  return (
    <section className="hero">
      <div className="container hero-grid">
        <div className="hero-copy">
          <p className="eyebrow">New season · {SHOP.address.split(',').slice(-2, -1)[0]?.trim() || 'Bathinda'}</p>
          <h1>
            Style for the <em>whole family.</em>
          </h1>
          <p className="hero-sub">
            Handpicked clothing for men, women and kids. See something you like? WhatsApp or call us and we’ll keep it
            ready for you.
          </p>
          <div className="hero-actions">
            <button className="btn btn-primary btn-lg" onClick={onShop}>
              Explore collection <ArrowRightIcon width={17} height={17} />
            </button>
            <a className="btn btn-text" href={whatsappLink()} target="_blank" rel="noreferrer">
              <WhatsAppIcon width={17} height={17} /> <span className="hide-sm">Order on&nbsp;</span>WhatsApp
            </a>
          </div>
          <ul className="perks">
            {PERKS.map(({ icon: Icon, title, text }) => (
              <li key={title}>
                <span className="perk-icon">
                  <Icon width={17} height={17} />
                </span>
                <span>
                  <strong>{title}</strong>
                  <span>{text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="hero-visual" aria-hidden={loading}>
          <span className="hero-blob" />
          <span className="hero-ring" />
          {loading ? (
            <span className="hero-arch shimmer" />
          ) : (
            feature && (
              <Link to={`/p/${feature.id}`} className="hero-arch" aria-label={feature.title}>
                <ProductImage path={feature.images[0]} alt={feature.title} eager />
              </Link>
            )
          )}
          {sale.active && sale.maxOff > 0 && <OffBadge maxOff={sale.maxOff} className="hero-badge" onClick={onSale} />}
          {spotlight && (
            <Link to={`/p/${spotlight.id}`} className="hero-float">
              <span className="hero-float-media">
                <ProductImage path={spotlight.images[0]} thumb alt="" />
              </span>
              <span className="hero-float-body">
                <span className="hero-float-title">{spotlight.title}</span>
                <span className="hero-float-price">
                  {displayPrice(spotlight) == null ? PRICE_ON_REQUEST : formatPrice(displayPrice(spotlight))}
                </span>
                <span className="hero-float-cta">
                  View item <ArrowRightIcon width={12} height={12} />
                </span>
              </span>
            </Link>
          )}
        </div>
      </div>
    </section>
  )
}

/** Round photo per category (newest item in it), like a store's department row. */
export function CategoryCircles({ products, counts, onPick }) {
  const items = CATEGORIES.filter((c) => counts[c.id] > 0).map((c) => ({
    ...c,
    cover: products.find((p) => p.categories.includes(c.id) && p.images.length)?.images[0],
  }))
  if (items.length < 2) return null
  return (
    <section className="container cats" aria-labelledby="cat-title">
      <div className="section-head">
        <h2 id="cat-title">Shop by category</h2>
        <button className="link-btn" onClick={() => onPick('all')}>
          View all <ArrowRightIcon width={15} height={15} />
        </button>
      </div>
      <div className="cat-row" style={{ '--n': items.length }}>
        {items.map((c) => (
          <button key={c.id} className={`cat ${c.id === 'clearance' ? 'is-sale' : ''}`} onClick={() => onPick(c.id)}>
            <span className="cat-img">
              <ProductImage path={c.cover} thumb alt="" />
            </span>
            <span className="cat-name">{c.id === 'clearance' ? 'Sale' : c.label}</span>
            <span className="cat-count">{counts[c.id]} items</span>
          </button>
        ))}
      </div>
    </section>
  )
}
