import { SHOP, NEW_BADGE_DAYS, CATEGORIES, SIZE_PRESETS } from '../config'

// Sizes always display smallest → largest, regardless of the order they were ticked.
// Unknown/custom sizes go last, keeping their original order.
const SIZE_ORDER = [...SIZE_PRESETS.kids, ...SIZE_PRESETS.adult]
const sizeRank = (s) => {
  const i = SIZE_ORDER.indexOf(s)
  return i === -1 ? SIZE_ORDER.length : i
}
export const sortSizes = (sizes = []) => [...sizes].sort((a, b) => sizeRank(a) - sizeRank(b))

const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })

export const formatPrice = (n) => inr.format(Number(n) || 0)

export function discountPercent(p) {
  if (!p.mrp || p.mrp <= p.price) return 0
  return Math.round(((p.mrp - p.price) / p.mrp) * 100)
}

export function isNew(p) {
  if (!p.created_at) return false
  return Date.now() - new Date(p.created_at).getTime() < NEW_BADGE_DAYS * 86400000
}

export const categoryLabel = (id) => CATEGORIES.find((c) => c.id === id)?.label || id

export const telLink = () => `tel:${SHOP.phone.replace(/[^\d+]/g, '')}`

export function whatsappLink(product) {
  let text = `Namaste ${SHOP.name}! 🙏`
  if (product) {
    text += `\n\nI’m interested in this item:\n*${product.title}*`
    if (product.brand) text += ` (${product.brand})`
    text += `\nPrice: ${formatPrice(product.price)}`
    if (product.sizes?.length) text += `\nSize: `
    text += `\n\n${window.location.origin}/p/${product.id}`
  }
  return `https://wa.me/${SHOP.whatsapp}?text=${encodeURIComponent(text)}`
}

export function uid() {
  if (globalThis.crypto?.randomUUID) return crypto.randomUUID()
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10)
}
