import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { SHOP, CATEGORIES } from '../config'
import { listProducts, peekProducts } from '../lib/store'
import { telLink, whatsappLink, displayPrice, categoryLabel, categoryLabels } from '../lib/format'
import ProductCard, { CardSkeleton } from '../components/ProductCard'
import { TopBar, Footer, WhatsAppFab } from '../components/Layout'
import { SaleHero, SaleTicker, maxDiscount } from '../components/Sale'
import { CategoryTiles, TrustStrip } from '../components/HomeSections'
import { SearchIcon, CloseIcon, PhoneIcon, WhatsAppIcon } from '../components/Icons'

const SORTS = {
  new: { label: 'Newest first', fn: (a, b) => new Date(b.created_at) - new Date(a.created_at) },
  // Items without a price always go last
  low: { label: 'Price: low to high', fn: (a, b) => (displayPrice(a) ?? Infinity) - (displayPrice(b) ?? Infinity) },
  high: { label: 'Price: high to low', fn: (a, b) => (displayPrice(b) ?? -Infinity) - (displayPrice(a) ?? -Infinity) },
}

export default function Home() {
  const [products, setProducts] = useState(peekProducts())
  const [error, setError] = useState('')
  const [params, setParams] = useSearchParams()
  const shopRef = useRef(null)
  const cat = params.get('c') || 'all'
  const q = params.get('q') || ''
  const sort = SORTS[params.get('s')] ? params.get('s') : 'new'

  useEffect(() => {
    document.title = `${SHOP.name} — ${SHOP.tagline}`
    listProducts({ force: true })
      .then(setProducts)
      .catch(() => setError('Could not load products. Please check your internet connection and try again.'))
  }, [])

  function update(key, value) {
    const next = new URLSearchParams(params)
    if (!value || value === 'all' || (key === 's' && value === 'new')) next.delete(key)
    else next.set(key, value)
    setParams(next, { replace: true })
  }

  // Used by category tiles and the sale CTA: filter, then bring the product grid into view
  function showCategory(id) {
    const next = new URLSearchParams()
    if (id !== 'all') next.set('c', id)
    setParams(next, { replace: true })
    requestAnimationFrame(() => shopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  const counts = useMemo(() => {
    const c = { all: products?.length || 0 }
    for (const p of products || []) for (const id of p.categories) c[id] = (c[id] || 0) + 1
    return c
  }, [products])

  const sale = useMemo(() => {
    const items = (products || []).filter((p) => p.categories.includes('clearance'))
    // In-stock first, biggest discounts first
    items.sort((a, b) => (a.in_stock === b.in_stock ? maxDiscount([b]) - maxDiscount([a]) : a.in_stock ? -1 : 1))
    return { items, maxOff: maxDiscount(items.filter((p) => p.in_stock)) }
  }, [products])
  const saleActive = sale.items.some((p) => p.in_stock)

  const visible = useMemo(() => {
    if (!products) return null
    const words = q.toLowerCase().split(/\s+/).filter(Boolean)
    return products
      .filter((p) => cat === 'all' || p.categories.includes(cat))
      .filter((p) => {
        if (!words.length) return true
        const hay = `${p.title} ${p.brand || ''} ${p.description || ''} ${categoryLabels(p.categories)}`.toLowerCase()
        return words.every((w) => hay.includes(w))
      })
      .sort((a, b) => (a.in_stock === b.in_stock ? SORTS[sort].fn(a, b) : a.in_stock ? -1 : 1))
  }, [products, cat, q, sort])

  // Hide empty categories, but never the one currently selected
  const chips = [{ id: 'all', label: 'All' }, ...CATEGORIES].filter((c) => c.id === 'all' || c.id === cat || counts[c.id] > 0)
  const gridTitle = q ? `Results for “${q}”` : cat === 'all' ? 'All products' : categoryLabel(cat)

  return (
    <div className="page">
      {saleActive && <SaleTicker maxOff={sale.maxOff} onClick={() => showCategory('clearance')} />}
      <TopBar />

      {saleActive ? (
        <SaleHero products={sale.items} maxOff={sale.maxOff} onShop={() => showCategory('clearance')} />
      ) : (
        <section className="hero">
          <div className="container hero-inner">
            <p className="eyebrow">New arrivals every week</p>
            <h1>
              Style for the <em>whole family</em>
            </h1>
            <p className="hero-sub">
              Browse our latest collection. See something you like? Call or WhatsApp us and we’ll keep it ready for you.
            </p>
            <div className="hero-actions">
              <a className="btn btn-wa" href={whatsappLink()} target="_blank" rel="noreferrer">
                <WhatsAppIcon /> WhatsApp us
              </a>
              <a className="btn btn-ghost" href={telLink()}>
                <PhoneIcon /> {SHOP.phone}
              </a>
            </div>
          </div>
        </section>
      )}

      {products && <CategoryTiles products={products} counts={counts} onPick={showCategory} />}
      <TrustStrip />

      <div className="filters" ref={shopRef} id="shop">
        <div className="container">
          <label className="search">
            <SearchIcon />
            <input
              type="search"
              placeholder="Search saree, shirt, brand…"
              value={q}
              onChange={(e) => update('q', e.target.value)}
              aria-label="Search products"
            />
            {q && (
              <button className="search-clear" onClick={() => update('q', '')} aria-label="Clear search">
                <CloseIcon width={16} height={16} />
              </button>
            )}
          </label>
          <div className="filter-row">
            <div className="chips" role="tablist">
              {chips.map((c) => (
                <button
                  key={c.id}
                  role="tab"
                  aria-selected={cat === c.id}
                  className={`chip ${c.id === 'clearance' ? 'chip-clearance' : ''} ${cat === c.id ? 'active' : ''}`}
                  onClick={() => update('c', c.id)}
                >
                  {c.label}
                  <span className="chip-count">{counts[c.id] || 0}</span>
                </button>
              ))}
            </div>
            <select className="sort" value={sort} onChange={(e) => update('s', e.target.value)} aria-label="Sort">
              {Object.entries(SORTS).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <main className="container section">
        {visible && visible.length > 0 && (
          <div className="grid-head">
            <h2>{gridTitle}</h2>
            <span className="muted">
              {visible.length} {visible.length === 1 ? 'item' : 'items'}
            </span>
          </div>
        )}
        {error && <div className="alert">{error}</div>}
        {!visible && !error && (
          <div className="grid">
            {Array.from({ length: 8 }, (_, i) => <CardSkeleton key={i} />)}
          </div>
        )}
        {visible && visible.length === 0 && (
          <div className="empty">
            <p className="empty-title">No items found</p>
            <p className="muted">{q ? 'Try a different search or clear the filters.' : 'New arrivals coming soon!'}</p>
            {(q || cat !== 'all') && (
              <button className="btn btn-ghost" onClick={() => setParams({}, { replace: true })}>
                Clear filters
              </button>
            )}
          </div>
        )}
        {visible && visible.length > 0 && (
          <div className="grid">
            {visible.map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} />
            ))}
          </div>
        )}
      </main>

      <Footer />
      <WhatsAppFab />
    </div>
  )
}
