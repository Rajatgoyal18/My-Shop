import { useEffect, useRef, useState } from 'react'
import { CATEGORY_PAGES } from '../lib/catalog'
import ProductImage from './ProductImage'
import ProductCard from './ProductCard'
import { ArrowRightIcon, BackIcon, NextIcon } from './Icons'

/** One horizontal, swipeable row of products for a category, with "View all". */
export function ProductRow({ id, title, items, total, onViewAll, viewAllLabel = 'View all' }) {
  const track = useRef(null)
  const go = (dir) => track.current?.scrollBy({ left: dir * track.current.clientWidth * 0.85, behavior: 'smooth' })
  return (
    <section className={`prow ${id === 'clearance' ? 'is-sale' : ''}`} aria-labelledby={`row-${id}`}>
      <div className="section-head">
        <div className="grid-title">
          <h2 id={`row-${id}`}>{title}</h2>
          {total != null && <span className="muted">{total} {total === 1 ? 'item' : 'items'}</span>}
        </div>
        <div className="prow-tools">
          <button className="link-btn" onClick={onViewAll}>
            {viewAllLabel} <ArrowRightIcon width={15} height={15} />
          </button>
          {items.length > 2 && (
            <span className="prow-arrows">
              <button className="round-btn" onClick={() => go(-1)} aria-label={`Scroll ${title} left`}>
                <BackIcon width={18} height={18} />
              </button>
              <button className="round-btn" onClick={() => go(1)} aria-label={`Scroll ${title} right`}>
                <NextIcon width={18} height={18} />
              </button>
            </span>
          )}
        </div>
      </div>
      <div className="prow-track" ref={track}>
        {items.map((p, i) => (
          <ProductCard key={p.id} product={p} index={i} />
        ))}
        {total > items.length && (
          <button className="prow-more" onClick={onViewAll}>
            <span>See all {total}</span>
            <ArrowRightIcon width={20} height={20} />
          </button>
        )}
      </div>
    </section>
  )
}

/** Round photo per category (newest item in it), like a store's department row. */
export function CategoryCircles({ products, counts, onPick }) {
  const items = CATEGORY_PAGES.filter((c) => counts[c.id] > 0).map((c) => ({
    ...c,
    cover: products.find((p) => p.categories.includes(c.id) && p.images.length)?.images[0],
  }))
  // The Sale circle cycles through the sale items' photos (in-stock first)
  const saleCovers = products
    .filter((p) => p.categories.includes('clearance') && p.images.length)
    .sort((a, b) => (a.in_stock === b.in_stock ? 0 : a.in_stock ? -1 : 1))
    .slice(0, 8)
    .map((p) => p.images[0])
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
        {items.map((c, i) => (
          <button
            key={c.id}
            className={`cat ${c.id === 'clearance' ? 'is-sale' : ''}`}
            style={{ '--i': i }}
            onClick={() => onPick(c.id)}
          >
            <span className="cat-frame">
              <span className="cat-img">
                {c.id === 'clearance' && saleCovers.length > 1 ? (
                  <CoverCycle paths={saleCovers} />
                ) : (
                  <ProductImage path={c.cover} thumb alt="" />
                )}
              </span>
            </span>
            <span className="cat-name">{c.id === 'clearance' ? 'Sale' : c.label}</span>
            <span className="cat-count">{counts[c.id]} items</span>
          </button>
        ))}
      </div>
    </section>
  )
}

const CYCLE_MS = 3000

/** Photos stacked on top of each other; a new one fades in every 3 seconds. */
function CoverCycle({ paths }) {
  const [i, setI] = useState(0)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setInterval(() => {
      if (!document.hidden) setI((n) => (n + 1) % paths.length)
    }, CYCLE_MS)
    return () => clearInterval(t)
  }, [paths.length])
  return (
    <span className="cover-cycle">
      {paths.map((p, n) => (
        <span key={p} className={`cover-slide ${n === i ? 'on' : ''}`}>
          <ProductImage path={p} thumb alt="" eager={n < 2} />
        </span>
      ))}
    </span>
  )
}
