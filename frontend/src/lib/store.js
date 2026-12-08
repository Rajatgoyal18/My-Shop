import { supabase, isDemo } from './supabase'
import { processImage, blobToDataUrl } from './images'
import { uid, sortSizes } from './format'
import { allImages, normalizeVariant, summarize } from './variants'

const BUCKET = 'product-images'
let cache = null

// ───────────── images ─────────────

const thumbPathOf = (path) => path.replace(/(\.\w+)$/, '.thumb$1')

export function imageUrl(path, { thumb = false } = {}) {
  if (!path) return null
  if (path.startsWith('data:') || path.startsWith('http')) return path
  const p = thumb ? thumbPathOf(path) : path
  return supabase.storage.from(BUCKET).getPublicUrl(p).data.publicUrl
}

async function uploadImage(file) {
  const { full, thumb, ext } = await processImage(file)
  if (isDemo) return blobToDataUrl(full)
  const path = `${uid()}.${ext}`
  const opts = { contentType: full.type, cacheControl: '31536000', upsert: false }
  const a = await supabase.storage.from(BUCKET).upload(path, full, opts)
  if (a.error) throw a.error
  const b = await supabase.storage.from(BUCKET).upload(thumbPathOf(path), thumb, opts)
  if (b.error) throw b.error
  return path
}

async function removeImages(paths) {
  if (isDemo) return
  const real = paths.filter((p) => p && !p.startsWith('data:') && !p.startsWith('http'))
  if (!real.length) return
  // Best effort: a failed photo cleanup must not fail the product save
  await supabase.storage.from(BUCKET).remove(real.flatMap((p) => [p, thumbPathOf(p)]))
}

// ───────────── products ─────────────

const toNumber = (v) => (v === null || v === undefined || v === '' ? null : Number(v))

function normalize(row) {
  // Older rows (and old demo data) have a single `category`; newer ones have `categories`.
  const categories = row.categories?.length ? row.categories : row.category ? [row.category] : []
  const variants = (Array.isArray(row.variants) ? row.variants : []).map((v) => normalizeVariant(v, categories))
  const p = {
    ...row,
    categories,
    price: toNumber(row.price),
    mrp: toNumber(row.mrp),
    sizes: sortSizes(row.sizes || [], categories),
    images: row.images || [],
    in_stock: row.in_stock !== false,
    variants,
  }
  // With colours, the item's photos/price/sizes/stock always follow its colours
  return variants.length ? { ...p, ...summarize(variants, categories) } : p
}

export const peekProducts = () => cache

export async function listProducts({ force = false } = {}) {
  if (cache && !force) return cache
  if (isDemo) {
    cache = demoLoad()
  } else {
    const { data, error } = await supabase.from('products').select('*').order('created_at', { ascending: false })
    if (error) throw error
    cache = data.map(normalize)
  }
  return cache
}

export async function getProduct(id) {
  const hit = cache?.find((p) => String(p.id) === String(id))
  if (hit) return hit
  if (isDemo) return demoLoad().find((p) => p.id === id) || null
  const { data, error } = await supabase.from('products').select('*').eq('id', id).maybeSingle()
  if (error) throw error
  return data ? normalize(data) : null
}

/**
 * images: ordered list of { path } (already uploaded) or { file } (new)
 * variants: optional colours, each { color, price, mrp, sizes, size_prices, in_stock, images }
 *           with images in the same { path } / { file } form
 * onProgress(done, total) called while uploading photos
 */
export async function saveProduct({ id, fields, images = [], variants = [], onProgress }) {
  const newCount = [images, ...variants.map((v) => v.images)].flat().filter((i) => i.file).length
  let done = 0
  onProgress?.(0, newCount)
  async function upload(list) {
    const paths = []
    for (const img of list) {
      if (img.file) {
        paths.push(await uploadImage(img.file))
        onProgress?.(++done, newCount)
      } else {
        paths.push(img.path)
      }
    }
    return paths
  }

  let row
  if (variants.length) {
    const saved = []
    for (const v of variants) saved.push(normalizeVariant({ ...v, images: await upload(v.images) }, fields.categories))
    row = { ...fields, variants: saved, ...summarize(saved, fields.categories) }
  } else {
    row = { ...fields, variants: [], images: await upload(images) }
  }
  const paths = allImages(row)
  let saved
  let removed = []

  if (isDemo) {
    const list = demoLoad()
    if (id) {
      const i = list.findIndex((p) => p.id === id)
      saved = { ...list[i], ...row }
      list[i] = saved
    } else {
      saved = { id: uid(), created_at: new Date().toISOString(), ...row }
      list.unshift(saved)
    }
    demoSave(list)
  } else if (id) {
    const old = await getProduct(id)
    removed = (old ? allImages(old) : []).filter((p) => !paths.includes(p))
    const { data, error } = await supabase.from('products').update(row).eq('id', id).select().single()
    if (error) throw error
    saved = data
  } else {
    const { data, error } = await supabase.from('products').insert(row).select().single()
    if (error) throw error
    saved = data
  }

  await removeImages(removed).catch(() => {})
  cache = null
  return normalize(saved)
}

/** Marks the whole item (every colour) in stock or sold out. */
export async function setInStock(id, in_stock) {
  const current = await getProduct(id)
  const variants = (current?.variants || []).map((v) => ({ ...v, in_stock }))
  const change = variants.length ? { in_stock, variants } : { in_stock }
  if (isDemo) {
    const list = demoLoad()
    const p = list.find((x) => x.id === id)
    if (p) Object.assign(p, change)
    demoSave(list)
  } else {
    const { error } = await supabase.from('products').update(change).eq('id', id)
    if (error) throw error
  }
  cache = cache?.map((p) => (p.id === id ? { ...p, ...change } : p)) || null
}

export async function deleteProduct(product) {
  if (isDemo) {
    demoSave(demoLoad().filter((p) => p.id !== product.id))
  } else {
    const { error } = await supabase.from('products').delete().eq('id', product.id)
    if (error) throw error
    await removeImages(allImages(product)).catch(() => {})
  }
  cache = cache?.filter((p) => p.id !== product.id) || null
}

// ───────────── admin auth ─────────────

const DEMO_SESSION = 'gg_demo_session'

export async function getAdminSession() {
  if (isDemo) return localStorage.getItem(DEMO_SESSION) ? { email: localStorage.getItem(DEMO_SESSION) } : null
  const { data } = await supabase.auth.getSession()
  if (!data.session) return null
  const { data: ok } = await supabase.rpc('is_admin')
  return ok ? { email: data.session.user.email } : null
}

export async function signIn(email, password) {
  if (isDemo) {
    localStorage.setItem(DEMO_SESSION, email || 'demo@shop')
    return { email }
  }
  const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
  if (error) throw new Error('Incorrect email or password.')
  const { data: ok } = await supabase.rpc('is_admin')
  if (!ok) {
    await supabase.auth.signOut()
    throw new Error('This account does not have admin access.')
  }
  return { email: data.user.email }
}

export async function signOut() {
  if (isDemo) localStorage.removeItem(DEMO_SESSION)
  else await supabase.auth.signOut()
}

// ───────────── demo mode (no Supabase) ─────────────

const DEMO_KEY = 'gg_demo_products_v2'

function demoLoad() {
  try {
    const raw = localStorage.getItem(DEMO_KEY)
    if (raw) return JSON.parse(raw).map(normalize)
  } catch {
    /* reseed */
  }
  const seed = demoSeed()
  localStorage.setItem(DEMO_KEY, JSON.stringify(seed))
  return seed.map(normalize)
}

function demoSave(list) {
  try {
    localStorage.setItem(DEMO_KEY, JSON.stringify(list))
  } catch {
    throw new Error('Demo storage is full — delete a few items.')
  }
}

function art(emoji, c1, c2) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="800" height="1000" fill="url(#g)"/><text x="400" y="560" font-size="340" text-anchor="middle">${emoji}</text></svg>`
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
}

function demoSeed() {
  const day = 86400000
  const at = (d) => new Date(Date.now() - d * day).toISOString()
  return [
    { id: 'd1', title: 'Banarasi Silk Saree', brand: 'Kashi Weaves', categories: ['women'], price: 4499, mrp: 5999, sizes: ['Free Size'], in_stock: true, created_at: at(1), description: 'Pure Banarasi silk with zari border. Comes with unstitched blouse piece.', images: [art('🥻', '#f6d6d6', '#c9707f'), art('✨', '#f3e1c7', '#c79a5b')] },
    { id: 'd2', title: 'Classic Denim Jacket', brand: 'Goyal Fashion', categories: ['men', 'clearance'], price: 2299, mrp: 2999, sizes: ['M', 'L', 'XL', '100', '105'], in_stock: true, created_at: at(2), description: '100% cotton denim, modern fit with reinforced stitching.', images: [art('🧥', '#d7e3f1', '#5c7fa8')] },
    { id: 'd3', title: 'Kids Party Frock', brand: 'Little Star', categories: ['kids'], price: 899, mrp: null, sizes: ['2', 'S', 'M'], in_stock: true, created_at: at(4), description: 'Soft net frock with satin lining, perfect for birthdays.', images: [art('👗', '#fde7f0', '#e58db3')] },
    { id: 'd4', title: 'Cotton Formal Shirt', brand: 'Peter Fort', categories: ['men'], price: 1199, mrp: 1599, sizes: ['S', 'M', 'L', 'XL', 'XXL'], in_stock: false, created_at: at(14), description: 'Breathable cotton, wrinkle-resistant. Ideal for office wear.', images: [art('👔', '#e8eef0', '#8aa4ad')] },
    { id: 'd5', title: 'Anarkali Kurta Set', brand: 'Rang Riwaaz', categories: ['women'], price: null, mrp: null, sizes: ['S', 'M', 'L', 'XL'], in_stock: true, created_at: at(20), description: 'Rayon anarkali with dupatta and palazzo. Hand block print.', images: [art('👘', '#efe3f6', '#9a6fb5')] },
    { id: 'd6', title: 'Boys Track Suit', brand: 'Sporty Kids', categories: ['kids', 'clearance'], price: 749, mrp: 999, sizes: ['22', '24', '26'], in_stock: true, created_at: at(30), description: 'Comfortable polyester track suit for school and play.', images: [art('👕', '#ddf1e6', '#58a57f')] },
  ]
}
