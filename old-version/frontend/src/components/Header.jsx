import React, { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'

export default function Header({ onSearch, isDark, setIsDark, isAdmin, onAddProduct, tabs = [], activeTab, onTabClick }) {
  const [searchTerm, setSearchTerm] = useState('')
  const [category, setCategory] = useState('all')
  const navigate = useNavigate()
  const location = useLocation()
  const isAdminRoute = location.pathname.startsWith('/admin')

  function handleSearch(e) {
    e.preventDefault()
    if (onSearch) onSearch(searchTerm, category)
  }

  function handleLogout() {
    localStorage.removeItem('zshop_token')
    window.location.reload()
  }

  function handleAdd() {
    if (typeof onAddProduct === 'function') return onAddProduct()
    // default: go to admin page and indicate modal should open
    navigate('/admin?openAdd=true')
  }

  return (
    <header className="app-header">
      <div className="header-top">
        <div className="header-content">
          <div className="logo-section">
            <h1 className="logo" onClick={() => navigate('/')} role="button">Goyal Garments</h1>
          </div>

          <form className="search-section" onSubmit={handleSearch}>
            <select
              className="category-select"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="all">All</option>
              <option value="men">Men</option>
              <option value="women">Women</option>
              <option value="kids">Kids</option>
            </select>

            <input
              type="text"
              className="search-input"
              placeholder="Search garments, company, description..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />

            <button type="submit" className="search-button" aria-label="Search">
              🔍
            </button>
          </form>

          <div className="header-actions">
            {isAdmin && (
              <button className="btn-add" onClick={handleAdd} title="Add product">
                + Add Product
              </button>
            )}

            <button
              className="theme-toggle"
              onClick={() => setIsDark(!isDark)}
              title={isDark ? 'Light mode' : 'Dark mode'}
            >
              {isDark ? '☀️' : '🌙'}
            </button>

            {isAdmin ? (
              <button className="btn-secondary" onClick={handleLogout}>
                Logout
              </button>
            ) : (
              <a href="/admin/login" className="btn-secondary">
                Login
              </a>
            )}
          </div>
        </div>
      </div>

      <nav className="header-nav">
        <ul className="nav-menu">
          {tabs && tabs.length > 0 && tabs.map((t) => (
            <li key={t.id}>
              <button
                className={`nav-link ${activeTab === t.id ? 'active' : ''}`}
                onClick={() => {
                  if (onTabClick) onTabClick(t.id)
                }}
              >
                {t.label}
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  )
}
