import { useEffect } from 'react'

// Set VITE_APP_ENV=test on the test deployment. Production leaves it unset.
export const APP_ENV = import.meta.env.VITE_APP_ENV || 'production'
export const isTestEnv = APP_ENV === 'test'

export default function EnvBanner() {
  useEffect(() => {
    if (!isTestEnv) return
    // Keep the test site out of search engines
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex, nofollow'
    document.head.appendChild(meta)
    return () => meta.remove()
  }, [])

  if (!isTestEnv) return null
  return (
    <div className="env-banner" role="note">
      TEST SITE — not the live shop
    </div>
  )
}
