import { SHOP, NEW_BADGE_DAYS, CATEGORIES, SIZE_GROUPS } from '../config'

// ───────── categories ─────────

export const categoryLabel = (id) => CATEGORIES.find((c) => c.id === id)?.label || id
export const categoryLabels = (ids = []) => ids.map(categoryLabel).join(', ')

// ───────── sizes ─────────

// Which size groups apply to an item: Gents & Ladies for men/women, Kids for kids,
// both when only "Clearance Zone" (or nothing) is chosen.
export function sizeSectionsFor(categories = []) {
  const adult = categories.includes('men') || categories.includes('women')
  const kids = categories.includes('kids')
  const both = !adult && !kids
  return [
    (adult || both) && { title: 'Gents & Ladies', groups: SIZE_GROUPS.adult },
    (kids || both) && { title: 'Kids', groups: SIZE_GROUPS.kids },
  ].filter(Boolean)
}

// Sizes always display in the configured order, regardless of the order they were ticked.
// Unknown or old sizes go last, keeping their original order.
export function sortSizes(sizes = [], categories = []) {
  const order = [...new Set(sizeSectionsFor(categories).flatMap((s) => s.groups.flatMap((g) => g.sizes)))]
  const rank = (x) => {
    const i = order.indexOf(x)
    return i === -1 ? order.length : i
  }
  return [...sizes].sort((a, b) => rank(a) - rank(b))
}

// ───────── prices (both price and MRP are optional) ─────────

const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })

export const formatPrice = (n) => inr.format(Number(n) || 0)

/** The price a customer pays: selling price, else MRP, else null ("price on request"). */
export const displayPrice = (p) => p.price ?? p.mrp ?? null

/** MRP to show struck through, only when it is higher than the selling price. */
export const strikePrice = (p) => (p.price != null && p.mrp != null && p.mrp > p.price ? p.mrp : null)

export function discountPercent(p) {
  const mrp = strikePrice(p)
  return mrp ? Math.round(((mrp - p.price) / mrp) * 100) : 0
}

export const PRICE_ON_REQUEST = 'Price on request'
export const priceText = (p) => (displayPrice(p) == null ? PRICE_ON_REQUEST : formatPrice(displayPrice(p)))

export function isNew(p) {
  if (!p.created_at) return false
  return Date.now() - new Date(p.created_at).getTime() < NEW_BADGE_DAYS * 86400000
}

export const telLink = () => `tel:${SHOP.phone.replace(/[^\d+]/g, '')}`

export function whatsappLink(product) {
  let text = `Namaste ${SHOP.name}! 🙏`
  if (product) {
    text += `\n\nI’m interested in this item:\n*${product.title}*`
    if (product.brand) text += ` (${product.brand})`
    if (displayPrice(product) != null) text += `\nPrice: ${formatPrice(displayPrice(product))}`
    if (product.sizes?.length) text += `\nSize: `
    text += `\n\n${window.location.origin}/p/${product.id}`
  }
  return `https://wa.me/${SHOP.whatsapp}?text=${encodeURIComponent(text)}`
}

export function uid() {
  if (globalThis.crypto?.randomUUID) return crypto.randomUUID()
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10)
}
