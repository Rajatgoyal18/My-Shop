import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { SHOP } from '../config'
import { listProducts, peekProducts } from '../lib/store'
import { categoryLabel, discountPercent, displayPrice, sortSizes } from '../lib/format'
import { CATEGORY_PAGES, SORTS, searchProducts, sortProducts } from '../lib/catalog'
import ProductCard, { CardSkeleton, ProductListItem } from '../components/ProductCard'
import { TopBar, Footer, WhatsAppFab } from '../components/Layout'
import { maxDiscount } from '../components/Sale'
import { CheckIcon, CloseIcon, FilterIcon, GridIcon, ListIcon } from '../components/Icons'

const VIEW_KEY = 'gg-view'

// Price bands shown in the filter panel (rupees, upper bound exclusive)
const PRICES = [
  { id: 'u500', label: 'Under ₹500', min: 0, max: 500 },
  { id: '500-1000', label: '₹500 – ₹1,000', min: 500, max: 1000 },
  { id: '1000-2000', label: '₹1,000 – ₹2,000', min: 1000, max: 2000 },
  { id: '2000-5000', label: '₹2,000 – ₹5,000', min: 2000, max: 5000 },
  { id: 'o5000', label: 'Over ₹5,000', min: 5000, max: Infinity },
]
const DISCOUNTS = [10, 25, 40, 50]

const inBand = (p, id) => {
  const band = PRICES.find((b) => b.id === id)
  const price = displayPrice(p)
  return band && price != null && price >= band.min && price < band.max
}
const list = (v) => (v || '').split(',').filter(Boolean)

/**
 * Product listing page. Three modes:
 *  - a category page (/men, /women, /kids, /sale)  → cat = 'men' | 'women' | 'kids' | 'clearance'
 *  - all products (/shop)                           → cat = 'all'
 *  - search results (/search?q=…)                   → cat undefined
 * Every filter lives in the URL, so a filtered page can be shared or reloaded.
 * Desktop shows the filters in a left column; phones open them from a "Filters" button.
 */
export default function Listing({ cat }) {
  const isSearch = !cat
  const [products, setProducts] = useState(peekProducts())
  const [error, setError] = useState('')
  const [params, setParams] = useSearchParams()
  const [view, setView] = useState(() => localStorage.getItem(VIEW_KEY) || 'grid')
  const [sheet, setSheet] = useState(false)

  const q = params.get('q') || ''
  const defaultSort = cat === 'clearance' ? 'off' : 'new'
  const sort = SORTS[params.get('s')] ? params.get('s') : defaultSort
  const f = {
    in: isSearch || cat === 'all' ? list(params.get('in')) : [],
    size: list(params.get('size')),
    price: list(params.get('price')),
    brand: list(params.get('brand')),
    off: Number(params.get('off')) || 0,
    stock: params.get('stock') === '1',
  }
  const activeCount = f.in.length + f.size.length + f.price.length + f.brand.length + (f.off ? 1 : 0) + (f.stock ? 1 : 0)

  useEffect(() => {
    listProducts()
      .then(setProducts)
      .catch(() => setError('Could not load products. Please check your internet connection and try again.'))
  }, [])

  const title = isSearch ? (q ? `Results for “${q}”` : 'Search') : cat === 'all' ? 'All products' : cat === 'clearance' ? 'Clearance Sale' : categoryLabel(cat)
  useEffect(() => {
    document.title = `${isSearch ? (q ? `${q} — Search` : 'Search') : title} — ${SHOP.name}`
    window.scrollTo(0, 0)
  }, [cat, q])

  // The phone filter sheet: lock the page behind it, close on Escape
  useEffect(() => {
    if (!sheet) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e) => e.key === 'Escape' && setSheet(false)
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [sheet])

  function set(key, value) {
    const next = new URLSearchParams(params)
    if (value === '' || value == null || value === 0 || (key === 's' && value === defaultSort)) next.delete(key)
    else next.set(key, value)
    setParams(next, { replace: true })
  }
  const toggle = (key, value) => set(key, (f[key].includes(value) ? f[key].filter((x) => x !== value) : [...f[key], value]).join(','))
  const clearFilters = () => {
    const next = new URLSearchParams()
    if (q) next.set('q', q)
    if (params.get('s')) next.set('s', params.get('s'))
    setParams(next, { replace: true })
  }
  function changeView(v) {
    setView(v)
    try {
      localStorage.setItem(VIEW_KEY, v)
    } catch {
      /* private mode */
    }
  }

  // Everything this page is about, before the visitor's filters
  const base = useMemo(() => {
    if (!products) return null
    if (isSearch) return searchProducts(products, q)
    return cat === 'all' ? products : products.filter((p) => p.categories.includes(cat))
  }, [products, cat, q])

  const filtered = useMemo(() => {
    if (!base) return null
    return base.filter(
      (p) =>
        (!f.in.length || f.in.some((c) => p.categories.includes(c))) &&
        (!f.stock || p.in_stock) &&
        (!f.size.length || p.sizes.some((s) => f.size.includes(s))) &&
        (!f.price.length || f.price.some((id) => inBand(p, id))) &&
        (!f.brand.length || f.brand.includes(p.brand)) &&
        (!f.off || discountPercent(p) >= f.off)
    )
  }, [base, params])

  const items = useMemo(() => filtered && sortProducts(filtered, sort), [filtered, sort])

  // Options offered in the panel, each with how many of this page's items match it
  const options = useMemo(() => {
    if (!base) return null
    const count = (fn) => base.filter(fn).length
    const cats = [...new Set(base.flatMap((p) => p.categories))]
    return {
      cats: isSearch || cat === 'all' ? CATEGORY_PAGES.filter((c) => cats.includes(c.id)).map((c) => ({ ...c, n: count((p) => p.categories.includes(c.id)) })) : [],
      sizes: sortSizes([...new Set(base.flatMap((p) => p.sizes))], cat && cat !== 'all' ? [cat] : cats),
      prices: PRICES.map((b) => ({ ...b, n: count((p) => inBand(p, b.id)) })).filter((b) => b.n > 0),
      discounts: DISCOUNTS.map((d) => ({ d, n: count((p) => discountPercent(p) >= d) })).filter((x) => x.n > 0),
      brands: [...new Set(base.map((p) => p.brand).filter(Boolean))]
        .sort((a, b) => a.localeCompare(b))
        .map((b) => ({ b, n: count((p) => p.brand === b) })),
      inStock: count((p) => p.in_stock),
    }
  }, [base, cat])

  // Removable pills for each active filter, shown above the results
  const pills = [
    ...f.in.map((c) => ({ key: `in-${c}`, label: CATEGORY_PAGES.find((x) => x.id === c)?.nav || c, off: () => toggle('in', c) })),
    ...(f.stock ? [{ key: 'stock', label: 'In stock', off: () => set('stock', '') }] : []),
    ...f.price.map((id) => ({ key: `p-${id}`, label: PRICES.find((b) => b.id === id)?.label || id, off: () => toggle('price', id) })),
    ...(f.off ? [{ key: 'off', label: `${f.off}% off or more`, off: () => set('off', 0) }] : []),
    ...f.brand.map((b) => ({ key: `b-${b}`, label: b, off: () => toggle('brand', b) })),
    ...f.size.map((s) => ({ key: `s-${s}`, label: `Size ${s}`, off: () => toggle('size', s) })),
  ]

  const saleOff = cat === 'clearance' && base ? maxDiscount(base.filter((p) => p.in_stock)) : 0
  const showResults = !isSearch || q
  const hasFilters = options && base.length > 0

  const panel = hasFilters && <Filters f={f} options={options} toggle={toggle} set={set} activeCount={activeCount} clear={clearFilters} />

  return (
    <div className="page">
      <TopBar />
      <main className="container section plp">
        <nav className="crumbs" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{isSearch ? 'Search' : cat === 'all' ? 'All products' : CATEGORY_PAGES.find((c) => c.id === cat)?.nav}</span>
        </nav>

        <header className={`plp-head ${cat === 'clearance' ? 'is-sale' : ''}`}>
          <h1>{title}</h1>
          {cat === 'clearance' && saleOff > 0 && <p className="plp-sub">Up to {saleOff}% off on last pieces. Once they’re gone, they’re gone.</p>}
        </header>

        {isSearch && !q && (
          <div className="empty">
            <p className="empty-title">What are you looking for?</p>
            <p className="muted">Type a name, brand or size in the search bar above — for example “saree”, “kurta” or “kids”.</p>
            <QuickLinks />
          </div>
        )}

        {error && <div className="alert">{error}</div>}

        {showResults && (
          <div className={`plp-layout ${hasFilters ? 'has-side' : ''}`}>
            {hasFilters && (
              <aside className="plp-side" aria-label="Filters">
                {panel}
              </aside>
            )}

            <div className="plp-main">
              <div className="plp-bar">
                {hasFilters && (
                  <button className={`filter-btn ${activeCount ? 'on' : ''}`} onClick={() => setSheet(true)}>
                    <FilterIcon width={17} height={17} /> Filters
                    {activeCount > 0 && <span className="filter-n">{activeCount}</span>}
                  </button>
                )}
                <span className="plp-count">
                  {items ? `${items.length} ${items.length === 1 ? 'item' : 'items'}` : 'Loading…'}
                </span>
                <div className="plp-tools">
                  <select className="sort" value={sort} onChange={(e) => set('s', e.target.value)} aria-label="Sort">
                    {Object.entries(SORTS).map(([k, v]) => (
                      <option key={k} value={k}>{v.label}</option>
                    ))}
                  </select>
                  <div className="view-toggle" role="group" aria-label="Layout">
                    <button className={view === 'grid' ? 'on' : ''} onClick={() => changeView('grid')} aria-label="Grid view" aria-pressed={view === 'grid'}>
                      <GridIcon width={17} height={17} />
                    </button>
                    <button className={view === 'list' ? 'on' : ''} onClick={() => changeView('list')} aria-label="List view" aria-pressed={view === 'list'}>
                      <ListIcon width={17} height={17} />
                    </button>
                  </div>
                </div>
              </div>

              {pills.length > 0 && (
                <div className="active-pills">
                  {pills.map((p) => (
                    <button key={p.key} className="active-pill" onClick={p.off} aria-label={`Remove filter ${p.label}`}>
                      {p.label} <CloseIcon width={12} height={12} />
                    </button>
                  ))}
                  <button className="link-btn clear-all" onClick={clearFilters}>Clear all</button>
                </div>
              )}

              {!items && !error && (
                <div className="grid">
                  {Array.from({ length: 6 }, (_, i) => <CardSkeleton key={i} />)}
                </div>
              )}

              {items && items.length === 0 && (
                <div className="empty">
                  <p className="empty-title">No items found</p>
                  <p className="muted">
                    {activeCount ? 'Try removing a filter.' : isSearch ? 'Try another word, or browse a category.' : 'New arrivals coming soon!'}
                  </p>
                  {activeCount ? (
                    <button className="btn btn-ghost" onClick={clearFilters}>Clear filters</button>
                  ) : (
                    <QuickLinks />
                  )}
                </div>
              )}

              {items && items.length > 0 &&
                (view === 'list' ? (
                  <div className="plist">
                    {items.map((p, i) => (
                      <ProductListItem key={p.id} product={p} index={i} />
                    ))}
                  </div>
                ) : (
                  <div className="grid">
                    {items.map((p, i) => (
                      <ProductCard key={p.id} product={p} index={i} />
                    ))}
                  </div>
                ))}
            </div>
          </div>
        )}
      </main>

      {sheet && hasFilters && (
        <div className="sheet-wrap" onClick={() => setSheet(false)}>
          <div className="sheet" role="dialog" aria-modal="true" aria-label="Filters" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-head">
              <strong>Filters</strong>
              <button className="icon-pill" onClick={() => setSheet(false)} aria-label="Close filters">
                <CloseIcon width={18} height={18} />
              </button>
            </div>
            <div className="sheet-body">{panel}</div>
            <div className="sheet-foot">
              <button className="btn btn-ghost" onClick={clearFilters} disabled={!activeCount}>Clear all</button>
              <button className="btn btn-primary" onClick={() => setSheet(false)}>
                Show {items?.length ?? 0} {items?.length === 1 ? 'item' : 'items'}
              </button>
            </div>
          </div>
        </div>
      )}

      <Footer />
      <WhatsAppFab />
    </div>
  )
}

/** The filter options. The same panel sits in the desktop sidebar and in the phone sheet. */
function Filters({ f, options, toggle, set, activeCount, clear }) {
  return (
    <div className="filters">
      <div className="filters-head">
        <span>Filters</span>
        {activeCount > 0 && (
          <button className="link-btn" onClick={clear}>Clear all</button>
        )}
      </div>

      {options.cats.length > 1 && (
        <FilterGroup title="Category">
          {options.cats.map((c) => (
            <Check key={c.id} on={f.in.includes(c.id)} onClick={() => toggle('in', c.id)} label={c.nav} n={c.n} sale={c.id === 'clearance'} />
          ))}
        </FilterGroup>
      )}

      <FilterGroup title="Availability">
        <Check on={f.stock} onClick={() => set('stock', f.stock ? '' : '1')} label="In stock only" n={options.inStock} />
      </FilterGroup>

      {options.prices.length > 0 && (
        <FilterGroup title="Price">
          {options.prices.map((b) => (
            <Check key={b.id} on={f.price.includes(b.id)} onClick={() => toggle('price', b.id)} label={b.label} n={b.n} />
          ))}
        </FilterGroup>
      )}

      {options.discounts.length > 0 && (
        <FilterGroup title="Discount">
          {options.discounts.map(({ d, n }) => (
            <Check key={d} radio on={f.off === d} onClick={() => set('off', f.off === d ? 0 : d)} label={`${d}% off or more`} n={n} />
          ))}
        </FilterGroup>
      )}

      {options.sizes.length > 0 && (
        <FilterGroup title="Size">
          <div className="size-grid">
            {options.sizes.map((s) => (
              <button key={s} className={`size-opt ${f.size.includes(s) ? 'on' : ''}`} onClick={() => toggle('size', s)} aria-pressed={f.size.includes(s)}>
                {s}
              </button>
            ))}
          </div>
        </FilterGroup>
      )}

      {options.brands.length > 1 && (
        <FilterGroup title="Brand">
          {options.brands.map(({ b, n }) => (
            <Check key={b} on={f.brand.includes(b)} onClick={() => toggle('brand', b)} label={b} n={n} />
          ))}
        </FilterGroup>
      )}
    </div>
  )
}

function FilterGroup({ title, children }) {
  return (
    <fieldset className="fgroup">
      <legend>{title}</legend>
      <div className="fgroup-body">{children}</div>
    </fieldset>
  )
}

function Check({ on, onClick, label, n, radio, sale }) {
  return (
    <button className={`fcheck ${on ? 'on' : ''} ${radio ? 'is-radio' : ''} ${sale ? 'is-sale' : ''}`} onClick={onClick} role={radio ? 'radio' : 'checkbox'} aria-checked={on}>
      <span className="fbox" aria-hidden="true">{on && !radio && <CheckIcon width={12} height={12} />}</span>
      <span className="flabel">{label}</span>
      {n != null && <span className="fcount">{n}</span>}
    </button>
  )
}

function QuickLinks() {
  return (
    <div className="quick-links">
      {CATEGORY_PAGES.map((c) => (
        <Link key={c.id} to={c.path} className={`chip ${c.id === 'clearance' ? 'chip-clearance' : ''}`}>
          {c.nav}
        </Link>
      ))}
    </div>
  )
}
