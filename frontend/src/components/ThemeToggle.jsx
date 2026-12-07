import { useEffect, useState } from 'react'
import { MoonIcon, SunIcon } from './Icons'

const KEY = 'gg-theme'
const COLORS = { light: '#f8f5f0', dark: '#121110' }

const current = () => document.documentElement.dataset.theme || 'light'

function apply(theme) {
  document.documentElement.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', COLORS[theme])
}

/** Sun/moon button. The first theme comes from index.html (saved choice, else the phone's setting). */
export default function ThemeToggle({ className = 'icon-pill' }) {
  const [theme, setTheme] = useState(current)

  // Follow the phone's setting until the visitor picks a theme themselves
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)')
    if (!mq) return
    const onChange = (e) => {
      if (localStorage.getItem(KEY)) return
      const next = e.matches ? 'dark' : 'light'
      apply(next)
      setTheme(next)
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  function toggle() {
    const next = theme === 'dark' ? 'light' : 'dark'
    apply(next)
    setTheme(next)
    try {
      localStorage.setItem(KEY, next)
    } catch {
      /* private mode */
    }
  }

  const dark = theme === 'dark'
  return (
    <button className={className} onClick={toggle} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'} title={dark ? 'Light mode' : 'Dark mode'}>
      {dark ? <SunIcon width={18} height={18} /> : <MoonIcon width={18} height={18} />}
    </button>
  )
}
