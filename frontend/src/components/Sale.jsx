import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import ProductImage from './ProductImage'
import { discountPercent, displayPrice, formatPrice, strikePrice, PRICE_ON_REQUEST } from '../lib/format'
import { ArrowRightIcon, BackIcon, NextIcon, SparkleIcon } from './Icons'

const AUTOPLAY_MS = 3200
const RESUME_AFTER_MS = 6000

const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** Highest discount among sale items, used for "Up to X% off". 0 when no item has an MRP. */
export const maxDiscount = (items) => items.reduce((m, p) => Math.max(m, discountPercent(p)), 0)

/** Slim bar above the header. Announces the sale when one is running. */
export function AnnouncementBar({ saleActive, maxOff, onSale }) {
  return (
    <div className="announce">
      <div className="container announce-inner">
        {saleActive ? (
          <>
            <span>
              <strong>Clearance Sale</strong>
              <span className="announce-dot" aria-hidden="true" />
              {maxOff ? `Up to ${maxOff}% off` : 'Prices slashed'}
              <span className="hide-sm"> on last pieces</span>
            </span>
            <button className="announce-link" onClick={onSale}>
              Shop now <ArrowRightIcon width={13} height={13} />
            </button>
          </>
        ) : (
          <span>New arrivals every week · Order on WhatsApp or call</span>
        )}
      </div>
    </div>
  )
}

/** Round "Up to 60% off" sticker with slowly turning "Clearance sale" text around the edge. */
export function OffBadge({ maxOff, className = '', onClick }) {
  const Tag = onClick ? 'button' : 'span'
  const ringId = `ring-${useId().replace(/:/g, '')}`
  return (
    <Tag className={`off-badge ${className}`} onClick={onClick} aria-label={onClick ? `Clearance sale, up to ${maxOff}% off` : undefined}>
      <svg className="off-ring" viewBox="0 0 120 120" aria-hidden="true">
        <defs>
          <path id={ringId} d="M60,60 m-49,0 a49,49 0 1,1 98,0 a49,49 0 1,1 -98,0" />
        </defs>
        <text>
          <textPath href={`#${ringId}`} textLength="306" lengthAdjust="spacing">
            CLEARANCE SALE ✦ CLEARANCE SALE ✦
          </textPath>
        </text>
      </svg>
      <span className="off-core">
        <span>Up to</span>
        <strong>{maxOff}%</strong>
        <span>off</span>
      </span>
    </Tag>
  )
}

/** Split panel: dark offer card on the left, auto-sliding sale products on the right. */
export function SalePanel({ products, maxOff, onShop }) {
  const inStock = products.filter((p) => p.in_stock).length
  return (
    <section className="container sale" aria-labelledby="sale-title">
      <div className="sale-panel">
        <div className="sale-copy">
          <p className="sale-eyebrow">
            <SparkleIcon width={14} height={14} /> Limited time offer
          </p>
          <h2 id="sale-title" className="sale-title">
            Clearance Sale <em>is live</em>
          </h2>
          <p className="sale-sub">
            {maxOff ? `Up to ${maxOff}% off on last pieces.` : 'Our lowest prices on last pieces.'} Once they’re gone, they’re gone.
          </p>
          <div className="sale-actions">
            <button className="btn sale-cta" onClick={onShop}>
              Explore deals <ArrowRightIcon width={17} height={17} />
            </button>
            <span className="sale-count">
              {inStock} {inStock === 1 ? 'style' : 'styles'} left
            </span>
          </div>
          {maxOff > 0 && <OffBadge maxOff={maxOff} className="sale-badge" />}
        </div>
        <div className="sale-shelf">
          <SaleCarousel products={products} />
        </div>
      </div>
    </section>
  )
}

function SaleCarousel({ products }) {
  const track = useRef(null)
  const root = useRef(null)
  const resumeTimer = useRef(null)
  const [held, setHeld] = useState(false) // user is interacting
  const [visible, setVisible] = useState(true) // carousel is on screen and tab is active
  const [index, setIndex] = useState(0)

  const step = () => {
    const el = track.current
    const first = el?.firstElementChild
    if (!first) return 0
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0
    return first.getBoundingClientRect().width + gap
  }

  const go = (dir) => {
    const el = track.current
    if (!el) return
    const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4
    const atStart = el.scrollLeft <= 4
    let left = el.scrollLeft + dir * step()
    if (dir > 0 && atEnd) left = 0
    if (dir < 0 && atStart) left = el.scrollWidth
    el.scrollTo({ left, behavior: 'smooth' })
  }

  // Pause while touched/hovered, resume a little after the user lets go
  const hold = () => {
    setHeld(true)
    clearTimeout(resumeTimer.current)
    resumeTimer.current = setTimeout(() => setHeld(false), RESUME_AFTER_MS)
  }
  useEffect(() => () => clearTimeout(resumeTimer.current), [])

  // Only autoplay when the carousel is on screen and the tab is visible
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting && !document.hidden), { threshold: 0.3 })
    if (root.current) io.observe(root.current)
    const onVis = () => setVisible(!document.hidden)
    document.addEventListener('visibilitychange', onVis)
    return () => {
      io.disconnect()
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])

  useEffect(() => {
    if (held || !visible || products.length < 2 || prefersReducedMotion()) return
    const t = setInterval(() => go(1), AUTOPLAY_MS)
    return () => clearInterval(t)
  }, [held, visible, products.length])

  const onScroll = () => {
    const s = step()
    if (s) setIndex(Math.min(products.length - 1, Math.round(track.current.scrollLeft / s)))
  }

  return (
    <div
      ref={root}
      className="sale-carousel"
      role="region"
      aria-roledescription="carousel"
      aria-label="Clearance offers"
      onPointerDown={hold}
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={hold}
    >
      <div className="sale-track" ref={track} onScroll={onScroll}>
        {products.map((p, i) => (
          <SaleItem key={p.id} product={p} eager={i < 2} />
        ))}
      </div>
      {products.length > 1 && (
        <div className="sale-controls">
          <div className="sale-progress" aria-hidden="true">
            {products.map((p, i) => (
              <span key={p.id} className={i === index ? 'on' : ''} />
            ))}
          </div>
          <div className="sale-arrows">
            <button className="round-btn" onClick={() => go(-1)} aria-label="Previous offer">
              <BackIcon width={18} height={18} />
            </button>
            <button className="round-btn" onClick={() => go(1)} aria-label="Next offer">
              <NextIcon width={18} height={18} />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function SaleItem({ product: p, eager }) {
  const off = discountPercent(p)
  const price = displayPrice(p)
  return (
    <Link to={`/p/${p.id}`} className={`sale-item ${p.in_stock ? '' : 'is-out'}`}>
      <div className="sale-item-media">
        <ProductImage path={p.images[0]} thumb alt={p.title} backdrop eager={eager} />
        {off > 0 && <span className="sale-ribbon">-{off}%</span>}
        {!p.in_stock && <span className="soldout">Sold out</span>}
      </div>
      <div className="sale-item-body">
        <p className="sale-item-title">{p.title}</p>
        <p className="sale-item-price">
          {price == null ? <span className="price-request">{PRICE_ON_REQUEST}</span> : <strong>{formatPrice(price)}</strong>}
          {off > 0 && <s>{formatPrice(strikePrice(p))}</s>}
        </p>
      </div>
    </Link>
  )
}
