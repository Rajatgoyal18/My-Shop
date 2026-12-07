import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Navigate, useParams } from 'react-router-dom'
import Home from './pages/Home'
import Product from './pages/Product'
import Listing from './pages/Listing'
import { AdminShell, Dashboard } from './pages/Admin'
import Editor from './pages/Editor'
import { Toaster } from './components/Toast'
import EnvBanner from './components/EnvBanner'
import { Ambient } from './components/Motion'
import './styles.css'

function OldProductLink() {
  const { id } = useParams()
  return <Navigate to={`/p/${id}`} replace />
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <Ambient />
      <EnvBanner />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/men" element={<Listing key="men" cat="men" />} />
        <Route path="/women" element={<Listing key="women" cat="women" />} />
        <Route path="/kids" element={<Listing key="kids" cat="kids" />} />
        <Route path="/sale" element={<Listing key="sale" cat="clearance" />} />
        <Route path="/shop" element={<Listing key="all" cat="all" />} />
        <Route path="/search" element={<Listing key="search" />} />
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
