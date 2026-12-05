import React, { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import axios from 'axios'
import Header from '../components/Header'

function ProductDetails() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedImageIdx, setSelectedImageIdx] = useState(0)
  const [isDark, setIsDark] = useState(() => localStorage.getItem('zshop_theme') === 'dark')
  const [isAdmin, setIsAdmin] = useState(false)

  useEffect(() => {
    const token = localStorage.getItem('zshop_token')
    setIsAdmin(!!token)
  }, [])

  useEffect(() => {
    if (isDark) {
      document.documentElement.setAttribute('data-theme', 'dark')
      localStorage.setItem('zshop_theme', 'dark')
    } else {
      document.documentElement.removeAttribute('data-theme')
      localStorage.setItem('zshop_theme', 'light')
    }
  }, [isDark])

  useEffect(() => {
    fetchProduct()
  }, [id])

  async function fetchProduct() {
    setLoading(true)
    setError('')
    try {
      const res = await axios.get(
        `${import.meta.env.VITE_API_URL || 'http://localhost:4000'}/api/products/${id}`
      )
      setProduct(res.data)
    } catch (err) {
      setError('Failed to load product details. Please try again.')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="app">
        <Header isDark={isDark} setIsDark={setIsDark} isAdmin={isAdmin} />
        <main className="product-details-container">
          <p className="loading">Loading product details...</p>
        </main>
      </div>
    )
  }

  if (error || !product) {
    return (
      <div className="app">
        <Header isDark={isDark} setIsDark={setIsDark} isAdmin={isAdmin} />
        <main className="product-details-container">
          <div className="error-message">{error || 'Product not found'}</div>
          <button onClick={() => navigate('/')} className="btn-primary">
            Back to Products
          </button>
        </main>
      </div>
    )
  }

  const images = product.images && product.images.length > 0
    ? product.images
    : ['https://via.placeholder.com/400x400?text=No+image']

  const currentImage = images[selectedImageIdx]

  return (
    <div className="app">
      <Header isDark={isDark} setIsDark={setIsDark} isAdmin={isAdmin} />
      
      <main className="product-details-container">
        <button onClick={() => navigate('/')} className="back-button">
          ← Back
        </button>

        <div className="product-details-wrapper">
          {/* Main Image Gallery */}
          <div className="gallery-section">
            <div className="main-image-container">
              <img 
                src={currentImage} 
                alt={product.title}
                className="main-image"
              />
            </div>

            {/* Thumbnail Gallery */}
            {images.length > 1 && (
              <div className="thumbnail-gallery">
                {images.map((img, idx) => (
                  <button
                    key={idx}
                    className={`thumbnail ${idx === selectedImageIdx ? 'active' : ''}`}
                    onClick={() => setSelectedImageIdx(idx)}
                  >
                    <img src={img} alt={`View ${idx + 1}`} />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Details */}
          <div className="details-section">
            <h1 className="product-title">{product.title}</h1>
            
            <div className="product-meta">
              <span className="brand">{product.company}</span>
              <span className="category-tag">{product.category}</span>
            </div>

            <p className="product-description">{product.description}</p>

            <div className="price-section">
              <span className="price-label">Price</span>
              <span className="price-value">₹{product.price}</span>
            </div>

            <div className="action-buttons">
              <button className="btn-primary btn-large">
                Add to Cart
              </button>
              <button className="btn-secondary btn-large">
                Add to Wishlist
              </button>
            </div>

            <div className="product-specs">
              <div className="spec-item">
                <span className="spec-label">Product ID</span>
                <span className="spec-value">{product.id}</span>
              </div>
              <div className="spec-item">
                <span className="spec-label">Category</span>
                <span className="spec-value">{product.category.charAt(0).toUpperCase() + product.category.slice(1)}</span>
              </div>
              <div className="spec-item">
                <span className="spec-label">Available Images</span>
                <span className="spec-value">{images.length}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Full Image Grid */}
        {images.length > 1 && (
          <div className="full-gallery-section">
            <h2>All Images</h2>
            <div className="image-grid">
              {images.map((img, idx) => (
                <div 
                  key={idx} 
                  className="image-grid-item"
                  onClick={() => setSelectedImageIdx(idx)}
                >
                  <img src={img} alt={`Product ${idx + 1}`} />
                  <div className="image-number">{idx + 1}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

export default ProductDetails
