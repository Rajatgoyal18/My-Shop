import React, { useState } from 'react'
import API from '../api'
import { useNavigate } from 'react-router-dom'

export default function AdminLogin() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const nav = useNavigate()

  async function submit(e) {
    e.preventDefault()
    setError('')
    try {
      const res = await API.post('/api/auth/login', { email, password })
      localStorage.setItem('zshop_token', res.data.token)
      nav('/admin')
    } catch (err) {
      setError('Login failed. Check email and password.')
    }
  }

  return (
    <div className="login-container">
      <div className="login-card">
        <h1 className="login-title">Goyal Garments Admin</h1>
        <h2 className="login-subtitle">Admin Login</h2>

        {error && <div className="error-message">{error}</div>}

        <form onSubmit={submit} className="login-form">
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              className="input-field"
              placeholder="admin@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              className="input-field"
              type="password"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button className="btn-primary" type="submit" style={{ width: '100%' }}>
            Login
          </button>
        </form>

        <p className="login-note">
          Backend URL: {import.meta.env.VITE_API_URL || 'http://localhost:4000'}
        </p>
      </div>
    </div>
  )
}

