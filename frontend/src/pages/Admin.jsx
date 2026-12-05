import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { Link, Outlet, useNavigate } from 'react-router-dom'
import { SHOP, CATEGORIES } from '../config'
import { isDemo } from '../lib/supabase'
import { getAdminSession, signIn, signOut, listProducts, setInStock, deleteProduct } from '../lib/store'
import { formatPrice, categoryLabel } from '../lib/format'
import ProductImage from '../components/ProductImage'
import { toast } from '../components/Toast'
import { PlusIcon, EditIcon, TrashIcon, LogoutIcon, SearchIcon } from '../components/Icons'

const SessionCtx = createContext(null)
export const useAdmin = () => useContext(SessionCtx)

export function AdminShell() {
  const [session, setSession] = useState(undefined)

  useEffect(() => {
    document.title = `Admin — ${SHOP.name}`
    getAdminSession().then(setSession).catch(() => setSession(null))
  }, [])

  async function logout() {
    await signOut()
    setSession(null)
  }

  return (
    <div className="admin">
      <header className="admin-top">
        <div className="container admin-top-inner">
          <Link to="/admin" className="brand brand-sm">
            <span className="brand-mark">{SHOP.name.charAt(0)}</span>
            <span className="brand-text">
              <span className="brand-name">{SHOP.name}</span>
              <span className="brand-tag">Owner panel</span>
            </span>
          </Link>
          <div className="topbar-actions">
            <Link to="/" className="pill-btn pill-text" target="_blank">View shop</Link>
            {session && (
              <button className="pill-btn" onClick={logout} aria-label="Logout">
                <LogoutIcon width={17} height={17} />
              </button>
            )}
          </div>
        </div>
      </header>
      {isDemo && (
        <div className="demo-banner">
          Demo mode — Supabase abhi connect nahi hai. Data sirf is browser mein save ho raha hai.
        </div>
      )}
      <main className="container admin-main">
        {session === undefined ? (
          <p className="muted center">Loading…</p>
        ) : session ? (
          <SessionCtx.Provider value={session}>
            <Outlet />
          </SessionCtx.Provider>
        ) : (
          <Login onDone={setSession} />
        )}
      </main>
    </div>
  )
}

function Login({ onDone }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      onDone(await signIn(email, password))
    } catch (err) {
      setError(err.message || 'Login nahi ho paaya.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="login panel" onSubmit={submit}>
      <h1>Namaste 🙏</h1>
      <p className="muted">Naye items daalne ke liye login karein.</p>
      <label className="field">
        <span>Email</span>
        <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required={!isDemo} />
      </label>
      <label className="field">
        <span>Password</span>
        <div className="input-with-btn">
          <input type={show ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required={!isDemo} />
          <button type="button" onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button>
        </div>
      </label>
      {error && <div className="alert">{error}</div>}
      <button className="btn btn-primary btn-lg btn-block" disabled={busy}>
        {busy ? 'Logging in…' : 'Login'}
      </button>
      {isDemo && <p className="muted small">Demo mode: koi bhi email/password chalega.</p>}
    </form>
  )
}

export function Dashboard() {
  const navigate = useNavigate()
  const [products, setProducts] = useState(null)
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('all')

  useEffect(() => {
    listProducts({ force: true }).then(setProducts).catch(() => toast('Products load nahi hue', 'error'))
  }, [])

  const stats = useMemo(() => {
    const list = products || []
    return { total: list.length, inStock: list.filter((p) => p.in_stock).length }
  }, [products])

  const visible = (products || []).filter((p) => {
    if (cat !== 'all' && p.category !== cat) return false
    const s = q.trim().toLowerCase()
    return !s || `${p.title} ${p.brand || ''}`.toLowerCase().includes(s)
  })

  async function toggleStock(p) {
    const next = !p.in_stock
    setProducts((list) => list.map((x) => (x.id === p.id ? { ...x, in_stock: next } : x)))
    try {
      await setInStock(p.id, next)
      toast(next ? 'In stock mark kiya' : 'Sold out mark kiya')
    } catch {
      setProducts((list) => list.map((x) => (x.id === p.id ? { ...x, in_stock: !next } : x)))
      toast('Update nahi hua, dobara try karein', 'error')
    }
  }

  async function remove(p) {
    if (!window.confirm(`"${p.title}" ko hamesha ke liye delete karein?`)) return
    try {
      await deleteProduct(p)
      setProducts((list) => list.filter((x) => x.id !== p.id))
      toast('Item delete ho gaya')
    } catch {
      toast('Delete nahi hua, dobara try karein', 'error')
    }
  }

  return (
    <div className="dash">
      <div className="dash-head">
        <div>
          <h1>Your items</h1>
          <p className="muted">
            {stats.total} items · {stats.inStock} in stock · {stats.total - stats.inStock} sold out
          </p>
        </div>
        <button className="btn btn-primary btn-lg" onClick={() => navigate('/admin/new')}>
          <PlusIcon /> Naya item daalein
        </button>
      </div>

      <div className="dash-filters">
        <label className="search">
          <SearchIcon />
          <input type="search" placeholder="Item dhoondein…" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <div className="chips">
          {[{ id: 'all', label: 'All' }, ...CATEGORIES].map((c) => (
            <button key={c.id} className={`chip ${cat === c.id ? 'active' : ''}`} onClick={() => setCat(c.id)}>
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {!products && <p className="muted center">Loading…</p>}
      {products && visible.length === 0 && (
        <div className="empty panel">
          <p className="empty-title">{products.length ? 'Koi item nahi mila' : 'Abhi koi item nahi hai'}</p>
          <p className="muted">Upar "Naya item daalein" dabake pehla item daalein.</p>
        </div>
      )}

      <ul className="admin-list">
        {visible.map((p) => (
          <li key={p.id} className={`admin-row ${p.in_stock ? '' : 'is-out'}`}>
            <Link to={`/admin/edit/${p.id}`} className="admin-thumb">
              <ProductImage path={p.images[0]} thumb alt="" />
            </Link>
            <Link to={`/admin/edit/${p.id}`} className="admin-info">
              <span className="admin-title">{p.title}</span>
              <span className="muted small">
                {formatPrice(p.price)} · {categoryLabel(p.category)} · {p.images.length} photo{p.images.length === 1 ? '' : 's'}
              </span>
            </Link>
            <label className="switch" title={p.in_stock ? 'In stock' : 'Sold out'}>
              <input type="checkbox" checked={p.in_stock} onChange={() => toggleStock(p)} />
              <span className="switch-ui" />
              <span className="switch-text">{p.in_stock ? 'In stock' : 'Sold out'}</span>
            </label>
            <div className="admin-actions">
              <Link to={`/admin/edit/${p.id}`} className="icon-btn" aria-label="Edit">
                <EditIcon width={18} height={18} />
              </Link>
              <button className="icon-btn danger" onClick={() => remove(p)} aria-label="Delete">
                <TrashIcon width={18} height={18} />
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
