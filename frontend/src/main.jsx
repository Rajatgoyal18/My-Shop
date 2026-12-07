import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Navigate, useParams } from 'react-router-dom'
import Home from './pages/Home'
import Product from './pages/Product'
import { AdminShell, Dashboard } from './pages/Admin'
import Editor from './pages/Editor'
import { Toaster } from './components/Toast'
import EnvBanner from './components/EnvBanner'
import './styles.css'

function OldProductLink() {
  const { id } = useParams()
  return <Navigate to={`/p/${id}`} replace />
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <EnvBanner />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/p/:id" element={<Product />} />
        <Route path="/product/:id" element={<OldProductLink />} />
        <Route path="/admin" element={<AdminShell />}>
          <Route index element={<Dashboard />} />
          <Route path="new" element={<Editor />} />
          <Route path="edit/:id" element={<Editor />} />
        </Route>
        <Route path="/admin/login" element={<Navigate to="/admin" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toaster />
    </BrowserRouter>
  </React.StrictMode>
)
