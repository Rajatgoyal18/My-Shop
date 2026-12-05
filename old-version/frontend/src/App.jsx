import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import Header from './components/Header'

function App() {
  const navigate = useNavigate()
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState('home')
  const [isDark, setIsDark] = useState(() => localStorage.getItem('zshop_theme') === 'dark')
  const [isAdmin, setIsAdmin] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [searchCategory, setSearchCategory] = useState('all')

  useEffect(() => {
    // Check if user is admin (run once)
    const token = localStorage.getItem('zshop_token')
    setIsAdmin(!!token)
  }, [])

  useEffect(() => {
    // Apply and persist dark mode
    if (isDark) {
      document.documentElement.setAttribute('data-theme', 'dark')
      localStorage.setItem('zshop_theme', 'dark')
    } else {
      document.documentElement.removeAttribute('data-theme')
      localStorage.setItem('zshop_theme', 'light')
    }
  }, [isDark])

  useEffect(() => {
    fetchProducts()
  }, [activeTab, searchTerm, searchCategory])

  async function fetchProducts() {
    setLoading(true)
    setError('')
    try {
      let url = `${import.meta.env.VITE_API_URL || 'http://localhost:4000'}/api/products`
      const params = new URLSearchParams()

      if (searchTerm.trim()) {
        params.append('search', searchTerm.trim())
      }

      if (activeTab !== 'home' && activeTab !== 'all') {
        params.append('category', activeTab)
      } else if (searchCategory !== 'all') {
        params.append('category', searchCategory)
      }

      if (params.toString()) {
        url += `?${params.toString()}`
      }

      const res = await axios.get(url)
      setProducts(res.data)
    } catch (err) {
      setError('Unable to load products. Make sure backend server is running.')
    } finally {
      setLoading(false)
    }
  }

  function handleSearch(search, category) {
    setSearchTerm(search)
    setSearchCategory(category)
    setActiveTab('home')
  }

  const tabs = [
    { id: 'home', label: 'Home' },
    { id: 'men', label: 'Men' },
    { id: 'women', label: 'Women' },
    { id: 'kids', label: 'Kids' },
  ]

  return (
    <div className={`app ${isDark ? 'dark' : 'light'}`}>
      <Header
        onSearch={handleSearch}
        isDark={isDark}
        setIsDark={setIsDark}
        isAdmin={isAdmin}
        tabs={tabs}
        activeTab={activeTab}
        onTabClick={(id) => {
          setActiveTab(id)
          setSearchTerm('')
          setSearchCategory('all')
        }}
      />

      <main className="main-content">
        {error && <div className="error-message">{error}</div>}
        {loading && <p className="loading">Loading products...</p>}

        <div className="products-section">
          <div className="product-grid">
            {products.length === 0 && !loading ? (
              <div className="empty-state">No products found. Try another search.</div>
            ) : (
              products.map((p) => (
                <article key={p.id} className="product-card" onClick={() => navigate(`/product/${p.id}`)}>
                  <img src={p.images[0] || 'https://via.placeholder.com/300x300?text=No+image'} alt={p.title} />
                  <div className="product-info">
                    <h3>{p.title}</h3>
                    <p className="company">{p.company}</p>
                    <p className="description">{p.description}</p>
                    <div className="product-footer">
                      <span className="price">₹{p.price}</span>
                      <small className="category">{p.category}</small>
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

export default App
