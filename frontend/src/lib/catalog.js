import { CATEGORIES } from '../config'
import { categoryLabels, discountPercent, displayPrice } from './format'

// ── Category pages ─────────────────────────────────────────────
// Each category has its own page. Clearance Zone lives at /sale.
const SLUGS = { men: 'men', women: 'women', kids: 'kids', clearance: 'sale' }

export const categoryPath = (id) => `/${SLUGS[id] || id}`

/** Short names used in the header menu. */
export const NAV_LABEL = { men: 'Men', women: 'Women', kids: 'Kids', clearance: 'Sale' }

/** Category pages, in menu order: Sale comes first, right after Home. */
export const CATEGORY_PAGES = [...CATEGORIES]
  .sort((a, b) => (a.id === 'clearance' ? -1 : b.id === 'clearance' ? 1 : 0))
  .map((c) => ({ ...c, path: categoryPath(c.id), nav: NAV_LABEL[c.id] || c.label }))

// ── Sorting ────────────────────────────────────────────────────
export const SORTS = {
  new: { label: 'Newest first', fn: (a, b) => new Date(b.created_at) - new Date(a.created_at) },
  // Items without a price always go last
  low: { label: 'Price: low to high', fn: (a, b) => (displayPrice(a) ?? Infinity) - (displayPrice(b) ?? Infinity) },
  high: { label: 'Price: high to low', fn: (a, b) => (displayPrice(b) ?? -Infinity) - (displayPrice(a) ?? -Infinity) },
  off: { label: 'Biggest discount', fn: (a, b) => discountPercent(b) - discountPercent(a) },
}

/** Sold-out items always sink to the bottom, whatever the sort. */
export const sortProducts = (list, key = 'new') =>
  [...list].sort((a, b) => (a.in_stock === b.in_stock ? (SORTS[key] || SORTS.new).fn(a, b) : a.in_stock ? -1 : 1))

// ── Search ─────────────────────────────────────────────────────
// Words that mean a category rather than text to look for. Without this,
// "men" would also match every "women" item.
const CATEGORY_WORDS = {
  men: 'men', mens: 'men', man: 'men', gents: 'men', male: 'men',
  women: 'women', womens: 'women', woman: 'women', ladies: 'women', lady: 'women', female: 'women',
  kids: 'kids', kid: 'kids', children: 'kids', child: 'kids', baby: 'kids', boys: 'kids', girls: 'kids', boy: 'kids', girl: 'kids',
  sale: 'clearance', clearance: 'clearance', offer: 'clearance', offers: 'clearance', discount: 'clearance',
}

const words = (text) =>
  String(text || '')
    .toLowerCase()
    .replace(/[’']/g, '')
    .split(/[^a-z0-9]+/)
    .filter(Boolean)

/**
 * Every word of the query must match. A category word ("men", "ladies", "sale")
 * matches items in that category; any other word matches the start of a word in the
 * title, brand, description or sizes ("sar" finds "saree", "kurta" finds "kurtas").
 */
export function searchProducts(products, query) {
  const terms = words(query)
  if (!terms.length) return []
  return products.filter((p) => {
    const colours = (p.variants || []).map((v) => v.color).join(' ')
    const hay = words(`${p.title} ${p.brand || ''} ${p.description || ''} ${categoryLabels(p.categories)} ${p.sizes.join(' ')} ${colours}`)
    return terms.every((t) => {
      const cat = CATEGORY_WORDS[t]
      if (cat) return p.categories.includes(cat)
      return hay.some((w) => w.startsWith(t) || (t.length > 3 && t.endsWith('s') && w.startsWith(t.slice(0, -1))))
    })
  })
}

// ── Related products ───────────────────────────────────────────
const STOP = new Set(['set', 'and', 'with', 'the', 'for', 'kids', 'boys', 'girls', 'mens', 'womens', 'pack'])
const keyWords = (p) => new Set(words(p.title).filter((w) => w.length > 2 && !STOP.has(w)))

/**
 * Items most like this one: shared words in the name (saree ↔ saree, kurta ↔ kurta),
 * same brand, same categories and a similar price. Ties are broken by newest.
 */
export function relatedProducts(product, all, limit = 8) {
  const mine = keyWords(product)
  const price = displayPrice(product)
  const mainCats = product.categories.filter((c) => c !== 'clearance')
  return all
    .filter((x) => x.id !== product.id && x.in_stock)
    // Stay in the same department: no men's kurta under a women's saree
    .filter((x) => !mainCats.length || mainCats.some((c) => x.categories.includes(c)))
    .map((x) => {
      let score = 0
      for (const w of keyWords(x)) if (mine.has(w)) score += 4
      if (product.brand && x.brand === product.brand) score += 2
      for (const c of mainCats) if (x.categories.includes(c)) score += 3
      if (product.categories.includes('clearance') && x.categories.includes('clearance')) score += 1
      const xp = displayPrice(x)
      if (price && xp) {
        const ratio = Math.min(price, xp) / Math.max(price, xp)
        if (ratio > 0.6) score += 2 * ratio
      }
      return { x, score }
    })
    .filter((r) => r.score >= 3)
    .sort((a, b) => b.score - a.score || new Date(b.x.created_at) - new Date(a.x.created_at))
    .slice(0, limit)
    .map((r) => r.x)
}
