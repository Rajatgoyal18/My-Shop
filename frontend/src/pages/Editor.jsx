import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { CATEGORIES } from '../config'
import { getProduct, saveProduct, deleteProduct, imageUrl } from '../lib/store'
import { uid, sortSizes, sizeSectionsFor, PRICE_ON_REQUEST } from '../lib/format'
import { toast } from '../components/Toast'
import { BackIcon, CameraIcon, CloseIcon, StarIcon, TrashIcon, CheckIcon } from '../components/Icons'

const MAX_PHOTOS = 6
const EMPTY = { title: '', price: '', mrp: '', categories: [], brand: '', description: '', sizes: [], in_stock: true }

export default function Editor() {
  const { id } = useParams()
  const navigate = useNavigate()
  const fileInput = useRef(null)
  const [form, setForm] = useState(EMPTY)
  const [photos, setPhotos] = useState([]) // { key, path?, file?, preview }
  const [loaded, setLoaded] = useState(!id)
  const [saving, setSaving] = useState('')
  const [errors, setErrors] = useState({})

  useEffect(() => {
    if (!id) return
    getProduct(id).then((p) => {
      if (!p) {
        toast('Item not found', 'error')
        return navigate('/admin')
      }
      setForm({
        title: p.title || '',
        price: p.price != null ? String(p.price) : '',
        mrp: p.mrp != null ? String(p.mrp) : '',
        categories: p.categories || [],
        brand: p.brand || '',
        description: p.description || '',
        sizes: p.sizes || [],
        in_stock: p.in_stock,
      })
      setPhotos(p.images.map((path) => ({ key: path.slice(-40) + uid(), path, preview: imageUrl(path, { thumb: true }) })))
      setLoaded(true)
    })
  }, [id, navigate])

  useEffect(() => () => photos.forEach((ph) => ph.file && URL.revokeObjectURL(ph.preview)), []) // eslint-disable-line

  const set = (key) => (e) => {
    const value = e?.target ? (e.target.type === 'checkbox' ? e.target.checked : e.target.value) : e
    setForm((f) => ({ ...f, [key]: value }))
    setErrors((er) => ({ ...er, [key]: undefined }))
  }

  function addFiles(list) {
    const files = Array.from(list || []).filter((f) => f.type.startsWith('image/'))
    const room = MAX_PHOTOS - photos.length
    if (files.length > room) toast(`Maximum ${MAX_PHOTOS} photos per item`, 'error')
    const added = files.slice(0, room).map((file) => ({ key: uid(), file, preview: URL.createObjectURL(file) }))
    setPhotos((ps) => [...ps, ...added])
    setErrors((er) => ({ ...er, photos: undefined }))
  }

  function removePhoto(key) {
    setPhotos((ps) => {
      const ph = ps.find((x) => x.key === key)
      if (ph?.file) URL.revokeObjectURL(ph.preview)
      return ps.filter((x) => x.key !== key)
    })
  }

  const makeCover = (key) => setPhotos((ps) => [ps.find((x) => x.key === key), ...ps.filter((x) => x.key !== key)])

  function toggleCategory(c) {
    setForm((f) => ({ ...f, categories: f.categories.includes(c) ? f.categories.filter((x) => x !== c) : [...f.categories, c] }))
    setErrors((er) => ({ ...er, categories: undefined }))
  }

  function toggleSize(s) {
    setForm((f) => ({ ...f, sizes: f.sizes.includes(s) ? f.sizes.filter((x) => x !== s) : [...f.sizes, s] }))
  }

  function validate() {
    const e = {}
    if (!form.title.trim()) e.title = 'Enter the item name'
    // Price and MRP are both optional, but must be valid when filled in
    if (form.price !== '' && !(Number(form.price) > 0)) e.price = 'Enter a valid price or leave it empty'
    if (form.mrp !== '' && !(Number(form.mrp) > 0)) e.mrp = 'Enter a valid MRP or leave it empty'
    else if (form.price !== '' && form.mrp !== '' && Number(form.mrp) < Number(form.price)) e.mrp = 'MRP cannot be lower than the price'
    if (!form.categories.length) e.categories = 'Choose at least one category'
    if (!photos.length) e.photos = 'Add at least one photo'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function submit(e) {
    e.preventDefault()
    if (!validate()) {
      toast('Some details are missing', 'error')
      return
    }
    try {
      setSaving('Saving…')
      const fields = {
        title: form.title.trim(),
        price: form.price !== '' ? Number(form.price) : null,
        mrp: form.mrp !== '' ? Number(form.mrp) : null,
        // keep the order of CATEGORIES, not the order they were tapped
        categories: CATEGORIES.map((c) => c.id).filter((c) => form.categories.includes(c)),
        brand: form.brand.trim() || null,
        description: form.description.trim() || null,
        sizes: sortSizes(form.sizes, form.categories),
        in_stock: form.in_stock,
      }
      await saveProduct({
        id,
        fields,
        images: photos.map((ph) => (ph.file ? { file: ph.file } : { path: ph.path })),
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
      await deleteProduct({ id, images: photos.filter((p) => p.path).map((p) => p.path) })
      toast('Item deleted')
      navigate('/admin')
    } catch {
      toast('Delete failed', 'error')
    }
  }

  if (!loaded) return <p className="muted center">Loading…</p>

  const sizeSections = sizeSectionsFor(form.categories)
  const shownSizes = sizeSections.flatMap((sec) => sec.groups.flatMap((g) => g.sizes))
  // Sizes saved earlier that are no longer in the lists (e.g. old "6-8Y") stay visible so they can be removed
  const extraSizes = form.sizes.filter((s) => !shownSizes.includes(s))

  return (
    <form className="editor" onSubmit={submit} noValidate>
      <div className="editor-head">
        <Link to="/admin" className="back-link">
          <BackIcon width={18} height={18} /> Back
        </Link>
        <h1>{id ? 'Edit item' : 'New item'}</h1>
      </div>

      <section className="panel">
        <h2 className="panel-title">1. Photos</h2>
        <p className="muted small">The first photo is the cover. Tap ⭐ on any photo to make it the cover.</p>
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
            <button type="button" className={`photo-add ${errors.photos ? 'invalid' : ''}`} onClick={() => fileInput.current?.click()}>
              <CameraIcon width={28} height={28} />
              <span>{photos.length ? 'Add more' : 'Add photos'}</span>
              <span className="small muted">{photos.length}/{MAX_PHOTOS}</span>
            </button>
          )}
        </div>
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => {
            addFiles(e.target.files)
            e.target.value = ''
          }}
        />
        {errors.photos && <p className="field-error">{errors.photos}</p>}
      </section>

      <section className="panel">
        <h2 className="panel-title">2. Details</h2>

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

        <div className="field-row">
          <label className="field">
            <span>Price (₹) <small className="muted">optional</small></span>
            <input type="number" inputMode="numeric" min="1" value={form.price} onChange={set('price')} placeholder="999" className={errors.price ? 'invalid' : ''} />
            {errors.price ? <em className="field-error">{errors.price}</em> : <em className="field-hint">Leave price and MRP empty to show “{PRICE_ON_REQUEST}”</em>}
          </label>
          <label className="field">
            <span>MRP (₹) <small className="muted">optional</small></span>
            <input type="number" inputMode="numeric" min="1" value={form.mrp} onChange={set('mrp')} placeholder="1299" className={errors.mrp ? 'invalid' : ''} />
            {errors.mrp ? <em className="field-error">{errors.mrp}</em> : <em className="field-hint">If higher than price, a “% off” badge is shown</em>}
          </label>
        </div>

        <label className="field">
          <span>Brand / Company <small className="muted">optional</small></span>
          <input value={form.brand} onChange={set('brand')} placeholder="e.g. Peter England" />
        </label>

        <div className="field">
          <span>Sizes available <small className="muted">optional</small></span>
          {sizeSections.map((sec) => (
            <div key={sec.title} className="size-section">
              {sizeSections.length > 1 && <p className="size-section-title">{sec.title}</p>}
              {sec.groups.map((g) => (
                <div key={g.label} className="size-group">
                  <p className="size-group-label">{g.label}</p>
                  <div className="size-picker">
                    {g.sizes.map((s) => (
                      <button type="button" key={s} className={`size ${form.sizes.includes(s) ? 'active' : ''}`} onClick={() => toggleSize(s)}>
                        {form.sizes.includes(s) && <CheckIcon width={14} height={14} />}
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ))}
          {extraSizes.length > 0 && (
            <div className="size-group">
              <p className="size-group-label">Older sizes (tap to remove)</p>
              <div className="size-picker">
                {extraSizes.map((s) => (
                  <button type="button" key={s} className="size active" onClick={() => toggleSize(s)}>
                    <CheckIcon width={14} height={14} />
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <label className="field">
          <span>Description <small className="muted">optional</small></span>
          <textarea rows={4} value={form.description} onChange={set('description')} placeholder="Fabric, colour, occasion…" />
        </label>

        <label className="switch switch-lg">
          <input type="checkbox" checked={form.in_stock} onChange={set('in_stock')} />
          <span className="switch-ui" />
          <span className="switch-text">{form.in_stock ? 'In stock' : 'Sold out — shown with a “Sold out” tag'}</span>
        </label>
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
