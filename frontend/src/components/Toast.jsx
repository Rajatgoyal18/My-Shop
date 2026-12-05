import { useEffect, useState } from 'react'

export function toast(message, type = 'ok') {
  window.dispatchEvent(new CustomEvent('app-toast', { detail: { message, type, id: Date.now() } }))
}

export function Toaster() {
  const [item, setItem] = useState(null)
  useEffect(() => {
    let timer
    const onToast = (e) => {
      setItem(e.detail)
      clearTimeout(timer)
      timer = setTimeout(() => setItem(null), 2800)
    }
    window.addEventListener('app-toast', onToast)
    return () => {
      window.removeEventListener('app-toast', onToast)
      clearTimeout(timer)
    }
  }, [])
  if (!item) return null
  return (
    <div className={`toast toast-${item.type}`} role="status" key={item.id}>
      {item.message}
    </div>
  )
}
