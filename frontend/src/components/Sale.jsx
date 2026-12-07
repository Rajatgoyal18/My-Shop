import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import ProductImage from './ProductImage'
import { discountPercent, displayPrice, formatPrice, strikePrice, PRICE_ON_REQUEST } from '../lib/format'
import { ArrowRightIcon, BackIcon, FlameIcon, NextIcon } from './Icons'

const AUTOPLAY_MS = 3200
const RESUME_AFTER_MS = 6000

const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** Highest discount among sale items, used for "Up to X% off". 0 when no item has an MRP. */
export const maxDiscount = (items) => items.reduce((m, p) => Math.max(m, discountPercent(p)), 0)

/** Thin scrolling strip above the header, like a sale announcement bar. */
export function SaleTicker({ maxOff, onClick }) {
  const phrases = ['Clearance Sale', maxOff ? `Up to ${maxOff}% off` : 'Prices slashed', 'Limited stock', 'Order on WhatsApp']
  // Repeat enough times that one half of the track is wider than any screen
  const half = Array.from({ length: 3 }, () => phrases).flat()
  return (
    <a
      href="/?c=clearance"
      className="ticker"
      aria-label={`Clearance sale${maxOff ? `, up to ${maxOff}% off` : ''}. Shop now`}
      onClick={(e) => {
        e.preventDefault()
        onClick()
      }}
    >
      <div className="ticker-track" aria-hidden="true">
        {[...half, ...half].map((t, i) => (
          <span key={i} className="ticker-item">
            {t}
            <span className="ticker-star">✦</span>
          </span>
        ))}
      </div>
    </a>
  )
}

/** Big sale banner with an auto-sliding carousel of sale products. */
export function SaleHero({ products, maxOff, onShop }) {
  return (
    <section className="sale" aria-labelledby="sale-title">
      <div className="container">
        <div className="sale-card">
          <div className="sale-pattern" aria-hidden="true" />
          <div className="sale-copy">
            <span className="sale-live">
              <span className="sale-live-dot" /> Live now
            </span>
            <h2 id="sale-title" className="sale-title">
              Clearance <em>Sale</em>
            </h2>
            <p className="sale-off">
              {maxOff ? (
                <>
                  Up to <strong>{maxOff}%</strong> off
                </>
              ) : (
                'Prices slashed'
              )}
            </p>
            <p className="sale-sub">Last pieces at our lowest prices. Once they’re gone, they’re gone.</p>
            <div className="sale-actions">
              <button className="btn sale-cta" onClick={onShop}>
                Shop the sale <ArrowRightIcon width={18} height={18} />
              </button>
              <span className="sale-count">
                <FlameIcon width={16} height={16} /> {products.length} {products.length === 1 ? 'style' : 'styles'}
              </span>
            </div>
          </div>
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
        <>
          <button className="sale-nav prev" onClick={() => go(-1)} aria-label="Previous offer">
            <BackIcon />
          </button>
          <button className="sale-nav next" onClick={() => go(1)} aria-label="Next offer">
            <NextIcon />
          </button>
          <div className="sale-progress" aria-hidden="true">
            {products.map((p, i) => (
              <span key={p.id} className={i === index ? 'on' : ''} />
            ))}
          </div>
        </>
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
          {strikePrice(p) && <s>{formatPrice(strikePrice(p))}</s>}
        </p>
      </div>
    </Link>
  )
}
