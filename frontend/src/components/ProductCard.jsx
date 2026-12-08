import { Link } from 'react-router-dom'
import ProductImage from './ProductImage'
import { formatPrice, discountPercent, isNew, displayPrice, strikePrice, PRICE_ON_REQUEST } from '../lib/format'
import { ArrowRightIcon } from './Icons'
import { pricesDiffer } from '../lib/variants'

/** "From" before the price when colours or sizes cost different amounts. */
const From = ({ p }) => (pricesDiffer(p) ? <span className="card-from">From</span> : null)
const colourText = (p) => (p.variants?.length > 1 ? `${p.variants.length} colours` : '')

const MAX_SIZES_SHOWN = 4
// On mouse/trackpad devices, hovering a card shows its second photo. Skipped on phones to save data.
const canHover = typeof window !== 'undefined' && window.matchMedia?.('(hover: hover)').matches

export default function ProductCard({ product: p, index = 0 }) {
  const off = discountPercent(p)
  const price = displayPrice(p)
  const onSale = p.categories.includes('clearance')
  const extraSizes = p.sizes.length - MAX_SIZES_SHOWN

  return (
    <Link
      to={`/p/${p.id}`}
      className={`card ${p.in_stock ? '' : 'is-out'}`}
      // gentle staggered entrance for the first rows only
      style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}
    >
      <div className="card-media">
        <ProductImage path={p.images[0]} thumb alt={p.title} backdrop eager={index < 4} />
        {canHover && (p.variants?.[1]?.images[0] || p.images[1]) && (
          <ProductImage path={p.variants?.[1]?.images[0] || p.images[1]} thumb alt="" className="card-alt" />
        )}
        {/* one badge at a time: Sale beats New */}
        {onSale ? (
          <span className="badge badge-clearance">Sale</span>
        ) : (
          isNew(p) && <span className="badge badge-new">New</span>
        )}
        {!p.in_stock && <span className="soldout">Sold out</span>}
      </div>
      <div className="card-body">
        {p.brand && <p className="card-brand">{p.brand}</p>}
        <h3 className="card-title">{p.title}</h3>
        <p className="card-price">
          {price != null && <From p={p} />}
          {price == null ? <span className="price-request">{PRICE_ON_REQUEST}</span> : <strong>{formatPrice(price)}</strong>}
          {off > 0 && (
            <>
              <s>{formatPrice(strikePrice(p))}</s>
              <span className="card-off">{off}% off</span>
            </>
          )}
        </p>
        {colourText(p) && <p className="card-colours">{colourText(p)}</p>}
        {p.sizes.length > 0 && (
          <p className="card-sizes">
            {p.sizes.slice(0, MAX_SIZES_SHOWN).join(' · ')}
            {extraSizes > 0 && <span> +{extraSizes}</span>}
          </p>
        )}
      </div>
    </Link>
  )
}

/** Wide row for the list view: photo on the left, full details on the right. */
export function ProductListItem({ product: p, index = 0 }) {
  const off = discountPercent(p)
  const price = displayPrice(p)
  const onSale = p.categories.includes('clearance')
  return (
    <Link to={`/p/${p.id}`} className={`litem ${p.in_stock ? '' : 'is-out'}`} style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}>
      <div className="litem-media card-media">
        <ProductImage path={p.images[0]} thumb alt={p.title} backdrop eager={index < 3} />
        {onSale ? <span className="badge badge-clearance">Sale</span> : isNew(p) && <span className="badge badge-new">New</span>}
        {!p.in_stock && <span className="soldout">Sold out</span>}
      </div>
      <div className="litem-body">
        {p.brand && <p className="card-brand">{p.brand}</p>}
        <h3 className="litem-title">{p.title}</h3>
        <p className="card-price litem-price">
          {price != null && <From p={p} />}
          {price == null ? <span className="price-request">{PRICE_ON_REQUEST}</span> : <strong>{formatPrice(price)}</strong>}
          {off > 0 && (
            <>
              <s>{formatPrice(strikePrice(p))}</s>
              <span className="card-off">{off}% off</span>
            </>
          )}
        </p>
        {colourText(p) && <p className="card-colours">{p.variants.map((v) => v.color).join(' · ')}</p>}
        {p.description && <p className="litem-desc">{p.description}</p>}
        {p.sizes.length > 0 && (
          <div className="litem-sizes" aria-label="Sizes">
            {p.sizes.map((s) => (
              <span key={s}>{s}</span>
            ))}
          </div>
        )}
        <span className="litem-cta">
          {p.in_stock ? 'View details' : 'Sold out — view item'} <ArrowRightIcon width={14} height={14} />
        </span>
      </div>
    </Link>
  )
}

export function CardSkeleton() {
  return (
    <div className="card skeleton" aria-hidden="true">
      <div className="card-media shimmer" />
      <div className="card-body">
        <div className="line shimmer" style={{ width: '40%' }} />
        <div className="line shimmer" style={{ width: '85%' }} />
        <div className="line shimmer" style={{ width: '30%' }} />
      </div>
    </div>
  )
}
