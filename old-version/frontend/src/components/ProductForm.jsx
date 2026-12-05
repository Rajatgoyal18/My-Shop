import React, {useEffect, useState} from 'react'
import API from '../api'

export default function ProductForm({ product, onCreated, onCancel }){
  const [title, setTitle] = useState('')
  const [desc, setDesc] = useState('')
  const [price, setPrice] = useState('')
  const [category, setCategory] = useState('men')
  const [files, setFiles] = useState(null)
  const [error, setError] = useState('')
  const isEdit = !!product

  useEffect(() => {
    if (product) {
      setTitle(product.title || '')
      setDesc(product.description || '')
      setPrice(product.price || '')
      setCategory(product.category || 'men')
    } else {
      setTitle('')
      setDesc('')
      setPrice('')
      setCategory('men')
    }
    setFiles(null)
    setError('')
  }, [product])

  const [company, setCompany] = useState('')

  useEffect(() => {
    if (product) {
      setTitle(product.title || '')
      setDesc(product.description || '')
      setPrice(product.price || '')
      setCategory(product.category || 'men')
      setCompany(product.company || '')
    } else {
      setTitle('')
      setDesc('')
      setPrice('')
      setCategory('men')
      setCompany('')
    }
    setFiles(null)
    setError('')
  }, [product])

  async function submit(e){
    e.preventDefault()
    if (!title.trim() || !price || !category || !company.trim()) {
      setError('Please enter title, price, category, and company.')
      return
    }
    if (Number(price) <= 0) {
      setError('Price must be greater than zero.')
      return
    }
    setError('')
    const token = localStorage.getItem('zshop_token')
    const form = new FormData()
    form.append('title', title)
    form.append('description', desc)
    form.append('price', price)
    form.append('category', category)
    form.append('company', company)
    if (files) for (const f of files) form.append('images', f)

    if (isEdit) {
      await API.put(`/api/products/${product.id}`, form, { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' } })
    } else {
      await API.post('/api/products', form, { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' } })
    }
    setTitle(''); setDesc(''); setPrice(''); setFiles(null); setCompany('')
    if (onCreated) onCreated()
    if (onCancel) onCancel()
  }

  return (
    <form onSubmit={submit} className="product-form">
      {error && <div className="error-message" style={{marginBottom:12}}>{error}</div>}
      <input className="input-field" placeholder="Title" value={title} onChange={e=>setTitle(e.target.value)} />
      <input className="input-field" placeholder="Company" value={company} onChange={e=>setCompany(e.target.value)} />
      <textarea className="textarea-field" placeholder="Description" value={desc} onChange={e=>setDesc(e.target.value)} />
      <input className="input-field" placeholder="Price" type="number" min="0" value={price} onChange={e=>setPrice(e.target.value)} />
      <select className="input-field" value={category} onChange={e=>setCategory(e.target.value)}>
        <option value="men">Men</option>
        <option value="women">Women</option>
        <option value="kids">Kids</option>
      </select>
      <input className="input-field" type="file" multiple onChange={e=>setFiles(e.target.files)} />
      <div style={{display:'flex', gap:8, marginTop:8}}>
        <button className="btn-primary" type="submit">{isEdit ? 'Update' : 'Create'}</button>
        {isEdit && <button className="btn-secondary" type="button" onClick={onCancel}>Cancel</button>}
        {!isEdit && <button className="btn-secondary" type="button" onClick={onCancel}>Close</button>}
      </div>
    </form>
  )
}
