import { Link } from 'react-router-dom'
import ProductImage from './ProductImage'
import { formatPrice, discountPercent, isNew, displayPrice, strikePrice, PRICE_ON_REQUEST } from '../lib/format'

export default function ProductCard({ product: p }) {
  const off = discountPercent(p)
  return (
    <Link to={`/p/${p.id}`} className={`card ${p.in_stock ? '' : 'is-out'}`}>
      <div className="card-media">
        <ProductImage path={p.images[0]} thumb alt={p.title} backdrop />
        <div className="card-badges">
          {p.categories.includes('clearance') && <span className="badge badge-clearance">Clearance</span>}
          {isNew(p) && <span className="badge badge-new">New</span>}
          {off > 0 && <span className="badge badge-off">{off}% off</span>}
        </div>
        {!p.in_stock && <span className="soldout">Sold out</span>}
      </div>
      <div className="card-body">
        {p.brand && <p className="card-brand">{p.brand}</p>}
        <h3 className="card-title">{p.title}</h3>
        <p className="card-price">
          {displayPrice(p) == null ? (
            <span className="price-request">{PRICE_ON_REQUEST}</span>
          ) : (
            <strong>{formatPrice(displayPrice(p))}</strong>
          )}
          {off > 0 && <s>{formatPrice(strikePrice(p))}</s>}
        </p>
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
