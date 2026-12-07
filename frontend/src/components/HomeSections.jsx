import { CATEGORIES, SHOP } from '../config'
import ProductImage from './ProductImage'
import { ArrowRightIcon, BagCheckIcon, StoreIcon, WhatsAppIcon } from './Icons'

/** Large picture tiles for each category that has items. The photo is the newest item in it. */
export function CategoryTiles({ products, counts, onPick }) {
  const tiles = CATEGORIES.filter((c) => counts[c.id] > 0).map((c) => ({
    ...c,
    cover: products.find((p) => p.categories.includes(c.id) && p.images.length)?.images[0],
  }))
  if (tiles.length < 2) return null
  return (
    <section className="container cat-section" aria-labelledby="cat-title">
      <div className="section-head">
        <h2 id="cat-title">Shop by category</h2>
      </div>
      <div className={`cat-grid cols-${tiles.length}`}>
        {tiles.map((t) => (
          <button key={t.id} className={`cat-tile ${t.id === 'clearance' ? 'is-sale' : ''}`} onClick={() => onPick(t.id)}>
            <ProductImage path={t.cover} thumb alt="" />
            <span className="cat-shade" />
            <span className="cat-text">
              <span className="cat-name">{t.label}</span>
              <span className="cat-count">
                {counts[t.id]} {counts[t.id] === 1 ? 'style' : 'styles'} <ArrowRightIcon width={14} height={14} />
              </span>
            </span>
          </button>
        ))}
      </div>
    </section>
  )
}

/** Three reasons to trust the shop / how ordering works. */
export function TrustStrip() {
  const items = [
    { icon: StoreIcon, title: 'Visit our store', text: SHOP.address.split(',').slice(-3, -1).join(',').trim() || SHOP.address },
    { icon: WhatsAppIcon, title: 'Order on WhatsApp', text: 'Send us the item, we confirm in minutes' },
    { icon: BagCheckIcon, title: 'Reserve & pick up', text: 'We keep your size ready at the counter' },
  ]
  return (
    <section className="container trust" aria-label="How ordering works">
      {items.map(({ icon: Icon, title, text }) => (
        <div key={title} className="trust-item">
          <span className="trust-icon">
            <Icon width={20} height={20} />
          </span>
          <span>
            <strong>{title}</strong>
            <span className="muted">{text}</span>
          </span>
        </div>
      ))}
    </section>
  )
}
