import { Link } from 'react-router-dom'
import ProductImage from './ProductImage'
import { formatPrice, discountPercent, isNew, displayPrice, strikePrice, PRICE_ON_REQUEST } from '../lib/format'

const MAX_SIZES_SHOWN = 4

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
          {price == null ? <span className="price-request">{PRICE_ON_REQUEST}</span> : <strong>{formatPrice(price)}</strong>}
          {off > 0 && (
            <>
              <s>{formatPrice(strikePrice(p))}</s>
              <span className="card-off">{off}% off</span>
            </>
          )}
        </p>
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
