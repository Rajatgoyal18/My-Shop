import React, { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import API from '../api'
import Header from '../components/Header'
import Modal from '../components/Modal'
import ProductForm from '../components/ProductForm'

export default function AdminDashboard() {
  const [products, setProducts] = useState([])
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [isDark, setIsDark] = useState(() => localStorage.getItem('zshop_theme') === 'dark')
  const [showModal, setShowModal] = useState(false)
  const location = useLocation()

  const isAdmin = !!localStorage.getItem('zshop_token')

  useEffect(() => {
    // Apply dark mode class and persist preference
    if (isDark) {
      document.documentElement.setAttribute('data-theme', 'dark')
      localStorage.setItem('zshop_theme', 'dark')
    } else {
      document.documentElement.removeAttribute('data-theme')
      localStorage.setItem('zshop_theme', 'light')
    }
    fetchProducts()
  }, [isDark])

  useEffect(() => {
    // If admin page is opened with ?openAdd=true open modal
    const params = new URLSearchParams(location.search)
    if (params.get('openAdd') === 'true') {
      setSelectedProduct(null)
      setShowModal(true)
    }
  }, [location.search])

  async function fetchProducts(query = '') {
    try {
      const url = query ? `/api/products?search=${encodeURIComponent(query)}` : '/api/products'
      const res = await API.get(url)
      setProducts(res.data)
      setSelectedProduct(null)
      setError('')
    } catch (err) {
      setError('Unable to load products. Make sure backend is running.')
    }
  }

  async function deleteProduct(id) {
    try {
      const token = localStorage.getItem('zshop_token')
      await API.delete(`/api/products/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      setMessage('Product deleted')
      fetchProducts(search)
    } catch {
      setError('Delete failed. Check admin login and backend status.')
    }
  }

  function logout() {
    localStorage.removeItem('zshop_token')
    window.location.href = '/'
  }

  function openAddModal() {
    setSelectedProduct(null)
    setShowModal(true)
  }

  return (
    <div className={`admin-dashboard ${isDark ? 'dark' : 'light'}`}>
      <Header
        onSearch={(term) => {
          setSearch(term)
          fetchProducts(term)
        }}
        isDark={isDark}
        setIsDark={setIsDark}
        isAdmin={isAdmin}
        onAddProduct={openAddModal}
        tabs={[
          { id: 'home', label: 'Home' },
          { id: 'men', label: 'Men' },
          { id: 'women', label: 'Women' },
          { id: 'kids', label: 'Kids' },
        ]}
        activeTab={null}
        onTabClick={(id) => window.location.assign(`/?tab=${id}`)}
      />

      <main className="admin-main">
        {message && <div className="success-message">{message}</div>}
        {error && <div className="error-message">{error}</div>}

        {/* Product form is now a modal triggered by Add Product or Edit */}
        {showModal && (
          <Modal title={selectedProduct ? 'Edit Product' : 'Create Product'} onClose={() => setShowModal(false)}>
            <ProductForm
              product={selectedProduct}
              onCreated={() => {
                setMessage(selectedProduct ? 'Product updated' : 'Product created')
                fetchProducts(search)
                setShowModal(false)
              }}
              onCancel={() => setShowModal(false)}
            />
          </Modal>
        )}

        <div className="admin-products-section">
          <h2>All Products ({products.length})</h2>

          <div className="product-grid">
            {products.length === 0 ? (
              <div className="empty-state">No products found</div>
            ) : (
              products.map((p) => (
                <article key={p.id} className="product-card admin-product-card">
                  <img
                    src={
                      p.images[0] ||
                      'https://via.placeholder.com/300x300?text=No+image'
                    }
                    alt={p.title}
                  />
                  <div className="product-info">
                    <h3>{p.title}</h3>
                    <p className="company">{p.company}</p>
                    <p className="description">{p.description}</p>
                    <div className="product-footer">
                      <span className="price">₹{p.price}</span>
                      <small className="category">{p.category}</small>
                    </div>
                    <div className="admin-actions-group">
                      <button
                        className="btn-edit"
                        onClick={() => {
                          setSelectedProduct(p)
                          setShowModal(true)
                        }}
                      >
                        Edit
                      </button>
                      <button
                        className="btn-delete"
                        onClick={() => deleteProduct(p.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </article>
              ))
            )}
          </div>
        </div>
      </main>
    </div>
  )
}

