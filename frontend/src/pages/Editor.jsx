import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { CATEGORIES } from '../config'
import { getProduct, saveProduct, deleteProduct, imageUrl } from '../lib/store'
import { uid, sortSizes, sizeSectionsFor, PRICE_ON_REQUEST } from '../lib/format'
import { toast } from '../components/Toast'
import { BackIcon, CameraIcon, CloseIcon, StarIcon, TrashIcon, CheckIcon, PlusIcon } from '../components/Icons'

const MAX_PHOTOS = 6
const EMPTY = { title: '', price: '', mrp: '', categories: [], brand: '', description: '', sizes: [], in_stock: true }

const toPhotos = (paths) => paths.map((path) => ({ key: path.slice(-40) + uid(), path, preview: imageUrl(path, { thumb: true }) }))
const str = (n) => (n != null ? String(n) : '')
const newColour = (from = {}) => ({
  key: uid(),
  id: uid(),
  color: '',
  price: from.price || '',
  mrp: from.mrp || '',
  sizes: from.sizes || [],
  sizePrices: {},
  showSizePrices: false,
  in_stock: true,
  photos: [],
})

/** Checks a price / MRP pair. Both are optional but must make sense when filled in. */
function priceErrors(price, mrp) {
  const e = {}
  if (price !== '' && !(Number(price) > 0)) e.price = 'Enter a valid price or leave it empty'
  if (mrp !== '' && !(Number(mrp) > 0)) e.mrp = 'Enter a valid MRP or leave it empty'
  else if (price !== '' && mrp !== '' && Number(mrp) < Number(price)) e.mrp = 'MRP cannot be lower than the price'
  return e
}

export default function Editor() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [original, setOriginal] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [photos, setPhotos] = useState([]) // { key, path?, file?, preview }
  const [colours, setColours] = useState([]) // see newColour()
  const [loaded, setLoaded] = useState(!id)
  const [saving, setSaving] = useState('')
  const [errors, setErrors] = useState({})
  const hasColours = colours.length > 0

  useEffect(() => {
    if (!id) return
    getProduct(id).then((p) => {
      if (!p) {
        toast('Item not found', 'error')
        return navigate('/admin')
      }
      setOriginal(p)
      setForm({
        title: p.title || '',
        price: str(p.price),
        mrp: str(p.mrp),
        categories: p.categories || [],
        brand: p.brand || '',
        description: p.description || '',
        sizes: p.sizes || [],
        in_stock: p.in_stock,
      })
      if (p.variants.length) {
        setColours(
          p.variants.map((v) => ({
            key: uid(),
            id: v.id,
            color: v.color,
            price: str(v.price),
            mrp: str(v.mrp),
            sizes: v.sizes,
            sizePrices: Object.fromEntries(Object.entries(v.size_prices).map(([s, n]) => [s, String(n)])),
            showSizePrices: Object.keys(v.size_prices).length > 0,
            in_stock: v.in_stock,
            photos: toPhotos(v.images),
          }))
        )
      } else {
        setPhotos(toPhotos(p.images))
      }
      setLoaded(true)
    })
  }, [id, navigate])

  // Free the in-memory previews of new photos when leaving the page
  const latest = useRef({ photos, colours })
  latest.current = { photos, colours }
  useEffect(
    () => () => {
      const { photos: ps, colours: cs } = latest.current
      ;[...ps, ...cs.flatMap((c) => c.photos)].forEach((ph) => ph.file && URL.revokeObjectURL(ph.preview))
    },
    []
  )

  const clearError = (...keys) => setErrors((er) => ({ ...er, ...Object.fromEntries(keys.map((k) => [k, undefined])) }))

  const set = (key) => (e) => {
    const value = e?.target ? (e.target.type === 'checkbox' ? e.target.checked : e.target.value) : e
    setForm((f) => ({ ...f, [key]: value }))
    clearError(key)
  }

  function toggleCategory(c) {
    setForm((f) => ({ ...f, categories: f.categories.includes(c) ? f.categories.filter((x) => x !== c) : [...f.categories, c] }))
    clearError('categories')
  }

  const toggleIn = (list, s) => (list.includes(s) ? list.filter((x) => x !== s) : [...list, s])

  // ── colours ──
  const updateColour = (key, change) => setColours((cs) => cs.map((c) => (c.key === key ? { ...c, ...(typeof change === 'function' ? change(c) : change) } : c)))

  function addColour() {
    setColours((cs) => {
      // The first colour starts from what was already filled in for the item
      if (!cs.length) {
        return [{ ...newColour(form), in_stock: form.in_stock, photos }]
      }
      // Later colours copy the last colour's price and sizes (usually the same); photos are new
      return [...cs, newColour(cs[cs.length - 1])]
    })
    if (!colours.length) setPhotos([])
    clearError('photos')
  }

  function removeColour(key) {
    const c = colours.find((x) => x.key === key)
    const name = c.color || 'this colour'
    if ((c.photos.length || c.color) && !window.confirm(`Remove ${name}?`)) return
    if (colours.length === 1) {
      // Back to a single-colour item: keep this colour's details on the item
      setForm((f) => ({ ...f, price: c.price, mrp: c.mrp, sizes: c.sizes, in_stock: c.in_stock }))
      setPhotos(c.photos)
    } else {
      c.photos.forEach((ph) => ph.file && URL.revokeObjectURL(ph.preview))
    }
    setColours((cs) => cs.filter((x) => x.key !== key))
  }

  function moveColour(key, dir) {
    setColours((cs) => {
      const i = cs.findIndex((x) => x.key === key)
      const j = i + dir
      if (j < 0 || j >= cs.length) return cs
      const next = [...cs]
      ;[next[i], next[j]] = [next[j], next[i]]
      return next
    })
  }

  function validate() {
    const e = {}
    if (!form.title.trim()) e.title = 'Enter the item name'
    if (!form.categories.length) e.categories = 'Choose at least one category'
    if (hasColours) {
      const names = new Set()
      for (const c of colours) {
        const name = c.color.trim().toLowerCase()
        if (!name) e[`${c.key}-color`] = 'Enter the colour name'
        else if (names.has(name)) e[`${c.key}-color`] = 'This colour is already added'
        names.add(name)
        if (!c.photos.length) e[`${c.key}-photos`] = 'Add at least one photo of this colour'
        const pe = priceErrors(c.price, c.mrp)
        if (pe.price) e[`${c.key}-price`] = pe.price
        if (pe.mrp) e[`${c.key}-mrp`] = pe.mrp
        if (c.showSizePrices) {
          for (const s of c.sizes) {
            const v = c.sizePrices[s]
            if (v && !(Number(v) > 0)) e[`${c.key}-sizeprices`] = `Enter a valid price for ${s} or leave it empty`
          }
        }
      }
    } else {
      Object.assign(e, priceErrors(form.price, form.mrp))
      if (!photos.length) e.photos = 'Add at least one photo'
    }
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function submit(e) {
    e.preventDefault()
    if (!validate()) {
      toast('Some details are missing', 'error')
      return
    }
    const cats = CATEGORIES.map((c) => c.id).filter((c) => form.categories.includes(c)) // keep CATEGORIES order
    const num = (v) => (v !== '' ? Number(v) : null)
    const photoList = (list) => list.map((ph) => (ph.file ? { file: ph.file } : { path: ph.path }))
    try {
      setSaving('Saving…')
      const fields = {
        title: form.title.trim(),
        categories: cats,
        brand: form.brand.trim() || null,
        description: form.description.trim() || null,
        price: num(form.price),
        mrp: num(form.mrp),
        sizes: sortSizes(form.sizes, cats),
        in_stock: form.in_stock,
      }
      await saveProduct({
        id,
        fields,
        images: hasColours ? [] : photoList(photos),
        variants: colours.map((c) => ({
          id: c.id,
          color: c.color.trim(),
          price: num(c.price),
          mrp: num(c.mrp),
          sizes: sortSizes(c.sizes, cats),
          size_prices: c.showSizePrices ? Object.fromEntries(Object.entries(c.sizePrices).filter(([s, v]) => v && c.sizes.includes(s)).map(([s, v]) => [s, Number(v)])) : {},
          in_stock: c.in_stock,
          images: photoList(c.photos),
        })),
        onProgress: (done, total) => total && setSaving(done < total ? `Uploading photos (${done + 1}/${total})…` : 'Saving…'),
      })
      toast(id ? 'Changes saved ✓' : 'Item added ✓')
      navigate('/admin')
    } catch (err) {
      console.error(err)
      toast(err.message || 'Could not save. Check your internet and try again.', 'error')
      setSaving('')
    }
  }

  async function remove() {
    if (!window.confirm(`Delete "${form.title}" permanently?`)) return
    try {
      await deleteProduct(original || { id, images: photos.filter((p) => p.path).map((p) => p.path) })
      toast('Item deleted')
      navigate('/admin')
    } catch {
      toast('Delete failed', 'error')
    }
  }

  if (!loaded) return <p className="muted center">Loading…</p>

  return (
    <form className="editor" onSubmit={submit} noValidate>
      <div className="editor-head">
        <Link to="/admin" className="back-link">
          <BackIcon width={18} height={18} /> Back
        </Link>
        <h1>{id ? 'Edit item' : 'New item'}</h1>
      </div>

      {!hasColours && (
        <section className="panel">
          <h2 className="panel-title">1. Photos</h2>
          <p className="muted small">The first photo is the cover. Tap ⭐ on any photo to make it the cover.</p>
          <PhotoGrid photos={photos} onChange={setPhotos} error={errors.photos} onAdded={() => clearError('photos')} />
        </section>
      )}

      <section className="panel">
        <h2 className="panel-title">{hasColours ? '1' : '2'}. Details</h2>

        <label className="field">
          <span>Item name *</span>
          <input value={form.title} onChange={set('title')} placeholder="e.g. Cotton Printed Kurti" className={errors.title ? 'invalid' : ''} />
          {errors.title && <em className="field-error">{errors.title}</em>}
        </label>

        <div className="field">
          <span>Category * <small className="muted">choose one or more</small></span>
          <div className={`category-picker ${errors.categories ? 'invalid' : ''}`}>
            {CATEGORIES.map((c) => {
              const on = form.categories.includes(c.id)
              return (
                <button
                  type="button"
                  key={c.id}
                  className={`category-option ${on ? 'active' : ''} ${c.id === 'clearance' ? 'is-clearance' : ''}`}
                  onClick={() => toggleCategory(c.id)}
                  aria-pressed={on}
                >
                  <span className="tick">{on && <CheckIcon width={14} height={14} />}</span>
                  {c.label}
                </button>
              )
            })}
          </div>
          {errors.categories && <em className="field-error">{errors.categories}</em>}
        </div>

        {!hasColours && (
          <PriceFields price={form.price} mrp={form.mrp} onPrice={set('price')} onMrp={set('mrp')} errors={errors} />
        )}

        <label className="field">
          <span>Brand / Company <small className="muted">optional</small></span>
          <input value={form.brand} onChange={set('brand')} placeholder="e.g. Peter England" />
        </label>

        {!hasColours && (
          <div className="field">
            <span>Sizes available <small className="muted">optional</small></span>
            <SizePicker categories={form.categories} sizes={form.sizes} onToggle={(s) => setForm((f) => ({ ...f, sizes: toggleIn(f.sizes, s) }))} />
          </div>
        )}

        <label className="field">
          <span>Description <small className="muted">optional</small></span>
          <textarea rows={4} value={form.description} onChange={set('description')} placeholder="Fabric, occasion, fit…" />
        </label>

        {!hasColours && (
          <label className="switch switch-lg">
            <input type="checkbox" checked={form.in_stock} onChange={set('in_stock')} />
            <span className="switch-ui" />
            <span className="switch-text">{form.in_stock ? 'In stock' : 'Sold out — shown with a “Sold out” tag'}</span>
          </label>
        )}
      </section>

      <section className="panel">
        <h2 className="panel-title">{hasColours ? '2' : '3'}. Colours <small className="muted">optional</small></h2>
        {hasColours ? (
          <p className="muted small">
            Each colour has its own photos, price and sizes. Customers pick a colour on the item page. The first colour is shown on the item card.
          </p>
        ) : (
          <p className="muted small">
            Does this item come in different colours (same name, different photos or price)? Add each colour here.
            The photos, price and sizes above become the first colour.
          </p>
        )}

        {colours.map((c, i) => (
          <ColourCard
            key={c.key}
            colour={c}
            index={i}
            count={colours.length}
            categories={form.categories}
            errors={errors}
            onChange={(change) => updateColour(c.key, change)}
            onRemove={() => removeColour(c.key)}
            onMove={(dir) => moveColour(c.key, dir)}
            clearError={clearError}
            toggleIn={toggleIn}
          />
        ))}

        <button type="button" className="btn btn-ghost add-colour" onClick={addColour}>
          <PlusIcon width={18} height={18} /> {hasColours ? 'Add another colour' : 'Add colours'}
        </button>
      </section>

      <div className="editor-actions">
        {id && (
          <button type="button" className="btn btn-danger-ghost" onClick={remove} disabled={!!saving}>
            <TrashIcon /> Delete
          </button>
        )}
        <button className="btn btn-primary btn-lg" disabled={!!saving}>
          {saving || (id ? 'Save changes' : 'Add item')}
        </button>
      </div>
    </form>
  )
}

function ColourCard({ colour: c, index, count, categories, errors, onChange, onRemove, onMove, clearError, toggleIn }) {
  const err = (k) => errors[`${c.key}-${k}`]
  return (
    <div className={`colour-card ${c.in_stock ? '' : 'is-out'}`}>
      <div className="colour-head">
        <span className="colour-num">{index + 1}</span>
        <label className="field colour-name">
          <span className="sr-only">Colour name</span>
          <input
            value={c.color}
            onChange={(e) => {
              onChange({ color: e.target.value })
              clearError(`${c.key}-color`)
            }}
            placeholder="Colour name, e.g. White Black"
            className={err('color') ? 'invalid' : ''}
          />
          {err('color') && <em className="field-error">{err('color')}</em>}
        </label>
        <div className="colour-tools">
          {count > 1 && (
            <>
              <button type="button" className="icon-pill" onClick={() => onMove(-1)} disabled={index === 0} aria-label="Move colour up">
                <BackIcon width={16} height={16} style={{ transform: 'rotate(90deg)' }} />
              </button>
              <button type="button" className="icon-pill" onClick={() => onMove(1)} disabled={index === count - 1} aria-label="Move colour down">
                <BackIcon width={16} height={16} style={{ transform: 'rotate(-90deg)' }} />
              </button>
            </>
          )}
          <button type="button" className="icon-pill danger" onClick={onRemove} aria-label="Remove colour">
            <TrashIcon width={16} height={16} />
          </button>
        </div>
      </div>

      <p className="label">Photos of this colour</p>
      <PhotoGrid photos={c.photos} onChange={(fn) => onChange((cur) => ({ photos: typeof fn === 'function' ? fn(cur.photos) : fn }))} error={err('photos')} onAdded={() => clearError(`${c.key}-photos`)} />

      <PriceFields
        price={c.price}
        mrp={c.mrp}
        onPrice={(e) => {
          onChange({ price: e.target.value })
          clearError(`${c.key}-price`)
        }}
        onMrp={(e) => {
          onChange({ mrp: e.target.value })
          clearError(`${c.key}-mrp`)
        }}
        errors={{ price: err('price'), mrp: err('mrp') }}
      />

      <div className="field">
        <span>Sizes of this colour <small className="muted">optional</small></span>
        <SizePicker categories={categories} sizes={c.sizes} onToggle={(s) => onChange((cur) => ({ sizes: toggleIn(cur.sizes, s) }))} />
      </div>

      {c.sizes.length > 1 && (
        <div className="field">
          <label className="check-line">
            <input type="checkbox" checked={c.showSizePrices} onChange={(e) => onChange({ showSizePrices: e.target.checked })} />
            Some sizes have a different price
          </label>
          {c.showSizePrices && (
            <div className="size-prices">
              {sortSizes(c.sizes, categories).map((s) => (
                <label key={s} className="size-price">
                  <span>{s}</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min="1"
                    value={c.sizePrices[s] || ''}
                    placeholder={c.price || '—'}
                    onChange={(e) => {
                      onChange((cur) => ({ sizePrices: { ...cur.sizePrices, [s]: e.target.value } }))
                      clearError(`${c.key}-sizeprices`)
                    }}
                  />
                </label>
              ))}
              <em className="field-hint">Leave a size empty to use the colour’s price{c.price ? ` (₹${c.price})` : ''}.</em>
              {err('sizeprices') && <em className="field-error">{err('sizeprices')}</em>}
            </div>
          )}
        </div>
      )}

      <label className="switch">
        <input type="checkbox" checked={c.in_stock} onChange={(e) => onChange({ in_stock: e.target.checked })} />
        <span className="switch-ui" />
        <span className="switch-text">{c.in_stock ? 'In stock' : 'This colour is sold out'}</span>
      </label>
    </div>
  )
}

function PriceFields({ price, mrp, onPrice, onMrp, errors }) {
  return (
    <div className="field-row">
      <label className="field">
        <span>Price (₹) <small className="muted">optional</small></span>
        <input type="number" inputMode="numeric" min="1" value={price} onChange={onPrice} placeholder="999" className={errors.price ? 'invalid' : ''} />
        {errors.price ? <em className="field-error">{errors.price}</em> : <em className="field-hint">Leave price and MRP empty to show “{PRICE_ON_REQUEST}”</em>}
      </label>
      <label className="field">
        <span>MRP (₹) <small className="muted">optional</small></span>
        <input type="number" inputMode="numeric" min="1" value={mrp} onChange={onMrp} placeholder="1299" className={errors.mrp ? 'invalid' : ''} />
        {errors.mrp ? <em className="field-error">{errors.mrp}</em> : <em className="field-hint">If higher than price, a “% off” badge is shown</em>}
      </label>
    </div>
  )
}

/** Photo picker: add, remove and choose the cover. onChange receives a new list or an updater function. */
function PhotoGrid({ photos, onChange, error, onAdded }) {
  const input = useRef(null)

  function addFiles(list) {
    const files = Array.from(list || []).filter((f) => f.type.startsWith('image/'))
    const room = MAX_PHOTOS - photos.length
    if (files.length > room) toast(`Maximum ${MAX_PHOTOS} photos`, 'error')
    const added = files.slice(0, room).map((file) => ({ key: uid(), file, preview: URL.createObjectURL(file) }))
    onChange((ps) => [...ps, ...added])
    onAdded?.()
  }

  function removePhoto(key) {
    onChange((ps) => {
      const ph = ps.find((x) => x.key === key)
      if (ph?.file) URL.revokeObjectURL(ph.preview)
      return ps.filter((x) => x.key !== key)
    })
  }

  const makeCover = (key) => onChange((ps) => [ps.find((x) => x.key === key), ...ps.filter((x) => x.key !== key)])

  return (
    <>
      <div className="photo-grid">
        {photos.map((ph, i) => (
          <div key={ph.key} className={`photo ${i === 0 ? 'cover' : ''}`}>
            <img src={ph.preview} alt="" />
            {i === 0 ? (
              <span className="photo-cover-tag">Cover</span>
            ) : (
              <button type="button" className="photo-btn star" onClick={() => makeCover(ph.key)} aria-label="Make cover photo">
                <StarIcon width={16} height={16} />
              </button>
            )}
            <button type="button" className="photo-btn remove" onClick={() => removePhoto(ph.key)} aria-label="Remove photo">
              <CloseIcon width={16} height={16} />
            </button>
          </div>
        ))}
        {photos.length < MAX_PHOTOS && (
          <button type="button" className={`photo-add ${error ? 'invalid' : ''}`} onClick={() => input.current?.click()}>
            <CameraIcon width={28} height={28} />
            <span>{photos.length ? 'Add more' : 'Add photos'}</span>
            <span className="small muted">{photos.length}/{MAX_PHOTOS}</span>
          </button>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          addFiles(e.target.files)
          e.target.value = ''
        }}
      />
      {error && <p className="field-error">{error}</p>}
    </>
  )
}

function SizePicker({ categories, sizes, onToggle }) {
  const sections = sizeSectionsFor(categories)
  const shown = sections.flatMap((sec) => sec.groups.flatMap((g) => g.sizes))
  // Sizes saved earlier that are no longer in the lists (e.g. old "6-8Y") stay visible so they can be removed
  const extra = sizes.filter((s) => !shown.includes(s))
  return (
    <>
      {sections.map((sec) => (
        <div key={sec.title} className="size-section">
          {sections.length > 1 && <p className="size-section-title">{sec.title}</p>}
          {sec.groups.map((g) => (
            <div key={g.label} className="size-group">
              <p className="size-group-label">{g.label}</p>
              <div className="size-picker">
                {g.sizes.map((s) => (
                  <button type="button" key={s} className={`size ${sizes.includes(s) ? 'active' : ''}`} onClick={() => onToggle(s)}>
                    {sizes.includes(s) && <CheckIcon width={14} height={14} />}
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      ))}
      {extra.length > 0 && (
        <div className="size-group">
          <p className="size-group-label">Older sizes (tap to remove)</p>
          <div className="size-picker">
            {extra.map((s) => (
              <button type="button" key={s} className="size active" onClick={() => onToggle(s)}>
                <CheckIcon width={14} height={14} />
                {s}
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  )
}
