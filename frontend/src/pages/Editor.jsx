import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { CATEGORIES, SIZE_PRESETS } from '../config'
import { getProduct, saveProduct, deleteProduct, imageUrl } from '../lib/store'
import { uid, sortSizes } from '../lib/format'
import { toast } from '../components/Toast'
import { BackIcon, CameraIcon, CloseIcon, StarIcon, TrashIcon, CheckIcon } from '../components/Icons'

const MAX_PHOTOS = 6
const EMPTY = { title: '', price: '', mrp: '', category: '', brand: '', description: '', sizes: [], in_stock: true }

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
        price: String(p.price ?? ''),
        mrp: p.mrp ? String(p.mrp) : '',
        category: p.category || '',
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

  function toggleSize(s) {
    setForm((f) => ({ ...f, sizes: f.sizes.includes(s) ? f.sizes.filter((x) => x !== s) : [...f.sizes, s] }))
  }

  function validate() {
    const e = {}
    if (!form.title.trim()) e.title = 'Enter the item name'
    if (!(Number(form.price) > 0)) e.price = 'Enter a valid price'
    if (form.mrp && Number(form.mrp) < Number(form.price)) e.mrp = 'MRP cannot be lower than the price'
    if (!form.category) e.category = 'Choose a category'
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
        price: Number(form.price),
        mrp: form.mrp ? Number(form.mrp) : null,
        category: form.category,
        brand: form.brand.trim() || null,
        description: form.description.trim() || null,
        sizes: sortSizes(form.sizes),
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

  const sizeOptions = form.category === 'kids' ? SIZE_PRESETS.kids : SIZE_PRESETS.adult
  const extraSizes = form.sizes.filter((s) => !sizeOptions.includes(s))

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
          <span>Category *</span>
          <div className={`segmented ${errors.category ? 'invalid' : ''}`}>
            {CATEGORIES.map((c) => (
              <button type="button" key={c.id} className={form.category === c.id ? 'active' : ''} onClick={() => set('category')(c.id)}>
                {c.label}
              </button>
            ))}
          </div>
          {errors.category && <em className="field-error">{errors.category}</em>}
        </div>

        <div className="field-row">
          <label className="field">
            <span>Price (₹) *</span>
            <input type="number" inputMode="numeric" min="1" value={form.price} onChange={set('price')} placeholder="999" className={errors.price ? 'invalid' : ''} />
            {errors.price && <em className="field-error">{errors.price}</em>}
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
          <div className="size-picker">
            {[...sizeOptions, ...extraSizes].map((s) => (
              <button type="button" key={s} className={`size ${form.sizes.includes(s) ? 'active' : ''}`} onClick={() => toggleSize(s)}>
                {form.sizes.includes(s) && <CheckIcon width={14} height={14} />}
                {s}
              </button>
            ))}
          </div>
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
