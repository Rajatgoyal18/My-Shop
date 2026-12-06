import { useState } from 'react'
import { imageUrl } from '../lib/store'
import { HangerIcon } from './Icons'

export default function ProductImage({ path, thumb = false, alt = '', className = '', eager = false, onLoad, backdrop = false }) {
  const [failed, setFailed] = useState(false)
  const [usedFull, setUsedFull] = useState(false)
  const src = path ? imageUrl(path, { thumb: thumb && !usedFull }) : null

  if (!src || failed) {
    return (
      <div className={`img-placeholder ${className}`} aria-label={alt}>
        <HangerIcon width={36} height={36} />
      </div>
    )
  }
  const img = (
    <img
      src={src}
      alt={alt}
      className={className}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      onLoad={onLoad}
      // if the thumbnail is missing, fall back to the full image
      onError={() => (thumb && !usedFull ? setUsedFull(true) : setFailed(true))}
    />
  )
  if (!backdrop) return img
  // Show the whole photo, and fill any empty space with a blurred copy of it (same URL, no extra download)
  return (
    <>
      <img src={src} alt="" aria-hidden="true" className="img-backdrop" loading={eager ? 'eager' : 'lazy'} decoding="async" />
      {img}
    </>
  )
}
