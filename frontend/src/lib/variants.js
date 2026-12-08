import { displayPrice, sortSizes, uid } from './format'

// An item can come in several colours ("variants"). Each colour has its own photos,
// price, MRP, sizes and stock, and may charge a different price for some sizes.
// The item's own images / price / mrp / sizes / in_stock then summarise its colours,
// so cards, filters and sorting work the same for every item.

const num = (v) => (v === null || v === undefined || v === '' ? null : Number(v))

export function normalizeVariant(v, categories = []) {
  const sizes = sortSizes(v.sizes || [], categories)
  const sizePrices = {}
  for (const [size, price] of Object.entries(v.size_prices || {})) {
    if (sizes.includes(size) && num(price) > 0) sizePrices[size] = num(price)
  }
  return {
    id: v.id || uid(),
    color: String(v.color || '').trim(),
    images: v.images || [],
    price: num(v.price),
    mrp: num(v.mrp),
    sizes,
    size_prices: sizePrices,
    in_stock: v.in_stock !== false,
  }
}

/**
 * Item-level fields for an item with colours:
 * cover photos = first colour's, price = cheapest colour that is in stock,
 * sizes = every colour's sizes together, in stock = any colour in stock.
 */
export function summarize(variants, categories = []) {
  const inStock = variants.filter((v) => v.in_stock)
  const pool = inStock.length ? inStock : variants
  const cheapest = [...pool].sort((a, b) => (displayPrice(a) ?? Infinity) - (displayPrice(b) ?? Infinity))[0]
  return {
    images: variants[0]?.images || [],
    price: cheapest?.price ?? null,
    mrp: cheapest?.mrp ?? null,
    sizes: sortSizes([...new Set(variants.flatMap((v) => v.sizes))], categories),
    in_stock: inStock.length > 0,
  }
}

/** True when the colours do not all cost the same (cards then say "From ₹…"). */
export function pricesDiffer(p) {
  if (!p.variants?.length) return false
  const all = p.variants.flatMap((v) => [displayPrice(v), ...Object.values(v.size_prices || {})])
  return new Set(all.map(String)).size > 1
}

/**
 * What the product page shows for the chosen colour and size.
 * A size with its own price overrides the colour's price (the MRP stays the colour's).
 */
export function viewOf(product, variantIndex = 0, size = '') {
  const v = product.variants?.[variantIndex]
  const base = v || product
  const sizePrice = (size && v?.size_prices?.[size]) || null
  return {
    color: v?.color || '',
    images: base.images.length ? base.images : product.images,
    price: sizePrice ?? base.price,
    mrp: base.mrp,
    sizes: base.sizes,
    in_stock: base.in_stock,
  }
}

/** Every photo the item uses, across all colours (for cleanup when photos are removed). */
export const allImages = (p) => [...new Set([...(p.images || []), ...(p.variants || []).flatMap((v) => v.images || [])])]
