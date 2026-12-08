import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { SHOP } from '../config'
import { listProducts, peekProducts } from '../lib/store'
import { categoryLabel } from '../lib/format'
import { categoryPath, sortProducts } from '../lib/catalog'
import { CardSkeleton } from '../components/ProductCard'
import { TopBar, Footer, WhatsAppFab } from '../components/Layout'
import { AnnouncementBar, SalePanel, maxDiscount } from '../components/Sale'
import { CategoryCircles, ProductRow } from '../components/HomeSections'
import { Reveal } from '../components/Motion'

// Home page rows, in this order. Each row shows the newest in-stock items first.
// Clearance has no row: the sale panel at the top already shows those items.
const ROWS = ['men', 'women', 'kids']
const ROW_LIMIT = 10

export default function Home() {
  const [products, setProducts] = useState(peekProducts())
  const [error, setError] = useState('')
  const [params] = useSearchParams()
  const navigate = useNavigate()

  useEffect(() => {
    document.title = `${SHOP.name} — ${SHOP.tagline}`
    listProducts({ force: true })
      .then(setProducts)
      .catch(() => setError('Could not load products. Please check your internet connection and try again.'))
  }, [])

  const sale = useMemo(() => {
    const items = (products || []).filter((p) => p.categories.includes('clearance'))
    // In-stock first, biggest discounts first
    items.sort((a, b) => (a.in_stock === b.in_stock ? maxDiscount([b]) - maxDiscount([a]) : a.in_stock ? -1 : 1))
    const active = items.some((p) => p.in_stock)
    return { items, active, maxOff: maxDiscount(items.filter((p) => p.in_stock)) }
  }, [products])

  const counts = useMemo(() => {
    const c = {}
    for (const p of products || []) for (const id of p.categories) c[id] = (c[id] || 0) + 1
    return c
  }, [products])

  const rows = useMemo(
    () =>
      ROWS.map((id) => {
        const all = sortProducts((products || []).filter((p) => p.categories.includes(id)))
        return { id, title: categoryLabel(id), total: all.length, items: all.slice(0, ROW_LIMIT) }
      }).filter((r) => r.total > 0),
    [products]
  )

  // Links from before the site had separate pages (/?c=men, /?q=saree) still work
  if (params.get('c')) return <Navigate to={categoryPath(params.get('c'))} replace />
  if (params.get('q')) return <Navigate to={`/search?q=${encodeURIComponent(params.get('q'))}`} replace />

  const open = (id) => navigate(id === 'all' ? '/shop' : categoryPath(id))

  return (
    <div className="page">
      <AnnouncementBar saleActive={sale.active} maxOff={sale.maxOff} onSale={() => open('clearance')} />
      <TopBar />
      {/* The sale leads the page while it runs, like a big online sale banner */}
      {sale.active && <SalePanel products={sale.items} maxOff={sale.maxOff} onShop={() => open('clearance')} />}
      {products && (
        <Reveal>
          <CategoryCircles products={products} counts={counts} onPick={open} />
        </Reveal>
      )}

      <main className="container section shop">
        {error && <div className="alert">{error}</div>}
        {!products && !error && (
          <div className="grid">
            {Array.from({ length: 8 }, (_, i) => <CardSkeleton key={i} />)}
          </div>
        )}
        {products && rows.length === 0 && (
          <div className="empty">
            <p className="empty-title">New arrivals coming soon!</p>
            <p className="muted">Call or WhatsApp us to ask about the latest stock.</p>
          </div>
        )}
        {rows.length > 0 && (
          <div className="prows">
            {rows.map((r) => (
              <Reveal key={r.id}>
                <ProductRow {...r} onViewAll={() => open(r.id)} />
              </Reveal>
            ))}
            <div className="all-cta">
              <Link to="/shop" className="btn btn-ghost btn-lg">
                Browse all products
              </Link>
            </div>
          </div>
        )}
      </main>

      <Footer />
      <WhatsAppFab />
    </div>
  )
}
