import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { SHOP } from '../config'
import { getProduct, listProducts, imageUrl } from '../lib/store'
import { formatPrice, discountPercent, isNew, categoryLabel, telLink, whatsappLink, priceText, displayPrice, strikePrice, PRICE_ON_REQUEST } from '../lib/format'

// The category used for "More in …": the first real one, falling back to Clearance Zone
const mainCategory = (p) => p.categories.find((c) => c !== 'clearance') || p.categories[0]
import ProductImage from '../components/ProductImage'
import ProductCard from '../components/ProductCard'
import { TopBar, Footer } from '../components/Layout'
import { toast } from '../components/Toast'
import { BackIcon, NextIcon, ShareIcon, PhoneIcon, WhatsAppIcon, CloseIcon, FlameIcon } from '../components/Icons'

export default function Product() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [product, setProduct] = useState()
  const [related, setRelated] = useState([])
  const [index, setIndex] = useState(0)
  const [zoom, setZoom] = useState(null)
  // Gallery box follows the cover photo's shape (clamped so very tall/wide photos stay usable)
  const [ratio, setRatio] = useState(4 / 5)
  const track = useRef(null)

  function onCoverLoad(e) {
    const { naturalWidth: w, naturalHeight: h } = e.currentTarget
    if (w && h) setRatio(Math.min(1.5, Math.max(0.6, w / h)))
  }

  useEffect(() => {
    let alive = true
    setProduct(undefined)
    setIndex(0)
    setRatio(4 / 5)
    window.scrollTo(0, 0)
    getProduct(id)
      .then((p) => {
        if (!alive) return
        setProduct(p)
        if (p) document.title = `${p.title} — ${SHOP.name}`
        return listProducts().then((all) => {
          if (alive && p) setRelated(all.filter((x) => x.categories.includes(mainCategory(p)) && x.id !== p.id && x.in_stock).slice(0, 4))
        })
      })
      .catch(() => alive && setProduct(null))
    return () => {
      alive = false
    }
  }, [id])

  function goTo(i) {
    const el = track.current
    if (!el) return
    el.scrollTo({ left: i * el.clientWidth, behavior: 'smooth' })
  }

  function onScroll() {
    const el = track.current
    if (el) setIndex(Math.round(el.scrollLeft / el.clientWidth))
  }

  async function share() {
    const url = `${window.location.origin}/p/${product.id}`
    const data = { title: product.title, text: `${product.title} – ${priceText(product)} at ${SHOP.name}`, url }
    try {
      if (navigator.share) await navigator.share(data)
      else {
        await navigator.clipboard.writeText(url)
        toast('Link copied!')
      }
    } catch {
      /* user cancelled */
    }
  }

  const back = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate('/'))

  if (product === undefined) {
    return (
      <div className="page">
        <TopBar />
        <main className="container section">
          <div className="pdp">
            <div className="pdp-gallery shimmer" style={{ aspectRatio: '4/5', borderRadius: 20 }} />
            <div>
              <div className="line shimmer" style={{ width: '30%', height: 14 }} />
              <div className="line shimmer" style={{ width: '80%', height: 32, marginTop: 12 }} />
              <div className="line shimmer" style={{ width: '40%', height: 28, marginTop: 16 }} />
            </div>
          </div>
        </main>
      </div>
    )
  }

  if (product === null) {
    return (
      <div className="page">
        <TopBar />
        <main className="container section empty">
          <p className="empty-title">This item is no longer available</p>
          <p className="muted">It may have been sold or removed.</p>
          <Link to="/" className="btn btn-primary">See all products</Link>
        </main>
        <Footer />
      </div>
    )
  }

  const p = product
  const off = discountPercent(p)
  const images = p.images.length ? p.images : [null]

  return (
    <div className="page has-cta">
      <TopBar />
      <main className="container section">
        <button className="back-link" onClick={back}>
          <BackIcon width={18} height={18} /> Back
        </button>

        <div className="pdp">
          <div className="pdp-gallery">
            <div className="gallery-main">
              <div className="gallery-track" ref={track} onScroll={onScroll}>
                {images.map((path, i) => (
                  <button
                    key={i}
                    className="gallery-slide"
                    style={{ aspectRatio: ratio }}
                    onClick={() => path && setZoom(i)}
                    aria-label={`View photo ${i + 1} full screen`}
                  >
                    <ProductImage
                      path={path}
                      alt={`${p.title} photo ${i + 1}`}
                      eager={i === 0}
                      onLoad={i === 0 ? onCoverLoad : undefined}
                    />
                  </button>
                ))}
              </div>
              {!p.in_stock && <span className="soldout soldout-lg">Sold out</span>}
              {images.length > 1 && (
                <>
                  <button className="gallery-nav prev" onClick={() => goTo(Math.max(0, index - 1))} disabled={index === 0} aria-label="Previous photo">
                    <BackIcon />
                  </button>
                  <button className="gallery-nav next" onClick={() => goTo(Math.min(images.length - 1, index + 1))} disabled={index === images.length - 1} aria-label="Next photo">
                    <NextIcon />
                  </button>
                  <div className="dots">
                    {images.map((_, i) => <span key={i} className={i === index ? 'on' : ''} />)}
                  </div>
                </>
              )}
            </div>
            {images.length > 1 && (
              <div className="thumbs">
                {images.map((path, i) => (
                  <button key={i} className={`thumb ${i === index ? 'active' : ''}`} onClick={() => goTo(i)} aria-label={`Photo ${i + 1}`}>
                    <ProductImage path={path} thumb alt="" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="pdp-info">
            <div className="pdp-tags">
              {p.categories.map((c) => (
                <Link key={c} to={`/?c=${c}`} className={`tag ${c === 'clearance' ? 'tag-clearance' : ''}`}>
                  {categoryLabel(c)}
                </Link>
              ))}
              {isNew(p) && <span className="tag tag-new">New arrival</span>}
              {p.in_stock ? <span className="tag tag-ok">In stock</span> : <span className="tag tag-out">Sold out</span>}
            </div>
            {p.categories.includes('clearance') && (
              <Link to="/?c=clearance" className="pdp-sale">
                <FlameIcon width={16} height={16} />
                <span>
                  <strong>Clearance sale</strong> · limited stock, lowest price
                </span>
              </Link>
            )}
            {p.brand && <p className="pdp-brand">{p.brand}</p>}
            <h1 className="pdp-title">{p.title}</h1>

            <div className="pdp-price">
              {displayPrice(p) == null ? (
                <span className="price-request">{PRICE_ON_REQUEST}</span>
              ) : (
                <strong>{formatPrice(displayPrice(p))}</strong>
              )}
              {off > 0 && (
                <>
                  <s>{formatPrice(strikePrice(p))}</s>
                  <span className="save">{off}% off</span>
                </>
              )}
            </div>
            {off > 0 && <p className="pdp-saving">You save {formatPrice(strikePrice(p) - p.price)}</p>}

            {p.sizes.length > 0 && (
              <div className="pdp-block">
                <p className="label">Available sizes</p>
                <div className="size-list">
                  {p.sizes.map((s) => <span key={s} className="size">{s}</span>)}
                </div>
              </div>
            )}

            {p.description && (
              <div className="pdp-block">
                <p className="label">Details</p>
                <p className="pdp-desc">{p.description}</p>
              </div>
            )}

            <div className="order-box">
              <p className="order-title">How to order</p>
              <p className="muted">
                Message us on WhatsApp or give us a call with your size and colour — we’ll keep the item
                ready for you.
              </p>
              <div className="cta-row">
                <a className="btn btn-wa btn-lg" href={whatsappLink(p)} target="_blank" rel="noreferrer">
                  <WhatsAppIcon /> Order on WhatsApp
                </a>
                <a className="btn btn-ghost btn-lg" href={telLink()}>
                  <PhoneIcon /> Call to order
                </a>
              </div>
              <button className="share-link" onClick={share}>
                <ShareIcon width={16} height={16} /> Share this item
              </button>
            </div>
          </div>
        </div>

        {related.length > 0 && (
          <section className="related">
            <div className="section-head">
              <h2>More in {categoryLabel(mainCategory(p))}</h2>
              <Link to={`/?c=${mainCategory(p)}`}>See all →</Link>
            </div>
            <div className="grid">
              {related.map((r) => <ProductCard key={r.id} product={r} />)}
            </div>
          </section>
        )}
      </main>

      <div className="cta-bar">
        <a className="btn btn-ghost" href={telLink()} aria-label="Call">
          <PhoneIcon />
        </a>
        <a className="btn btn-wa" href={whatsappLink(p)} target="_blank" rel="noreferrer">
          <WhatsAppIcon /> Order on WhatsApp
        </a>
        <button className="btn btn-ghost" onClick={share} aria-label="Share">
          <ShareIcon />
        </button>
      </div>

      <Footer />

      {zoom !== null && (
        <div className="lightbox" onClick={() => setZoom(null)}>
          <button className="lightbox-close" aria-label="Close">
            <CloseIcon />
          </button>
          <img src={imageUrl(images[zoom])} alt={p.title} onClick={(e) => e.stopPropagation()} />
          {images.length > 1 && (
            <>
              <button className="gallery-nav prev" onClick={(e) => { e.stopPropagation(); setZoom((zoom - 1 + images.length) % images.length) }} aria-label="Previous">
                <BackIcon />
              </button>
              <button className="gallery-nav next" onClick={(e) => { e.stopPropagation(); setZoom((zoom + 1) % images.length) }} aria-label="Next">
                <NextIcon />
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}
