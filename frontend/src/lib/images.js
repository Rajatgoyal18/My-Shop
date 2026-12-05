// Photos ko upload se pehle phone pe hi chhota (compress) kar dete hain:
// 5 MB ki photo ~150 KB ban jaati hai → free storage zyada chalega aur site fast khulegi.

const FULL_MAX = 1400
const THUMB_MAX = 600

async function loadImage(file) {
  if ('createImageBitmap' in window) {
    try {
      return await createImageBitmap(file, { imageOrientation: 'from-image' })
    } catch {
      /* fall back to <img> */
    }
  }
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Ye photo open nahi ho payi. Koi doosri photo try karein.'))
    img.src = URL.createObjectURL(file)
  })
}

function draw(src, max) {
  const w = src.width
  const h = src.height
  const scale = Math.min(1, max / Math.max(w, h))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(w * scale)
  canvas.height = Math.round(h * scale)
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(src, 0, 0, canvas.width, canvas.height)
  return canvas
}

const toBlob = (canvas, type, q) => new Promise((r) => canvas.toBlob(r, type, q))

// Safari webp encode nahi karta → JPEG fallback
async function encode(canvas, quality) {
  let blob = await toBlob(canvas, 'image/webp', quality)
  if (!blob || blob.type !== 'image/webp') blob = await toBlob(canvas, 'image/jpeg', quality)
  return blob
}

export async function processImage(file) {
  const src = await loadImage(file)
  const full = await encode(draw(src, FULL_MAX), 0.82)
  const thumb = await encode(draw(src, THUMB_MAX), 0.75)
  src.close?.()
  return { full, thumb, ext: full.type === 'image/webp' ? 'webp' : 'jpg' }
}

export const blobToDataUrl = (blob) =>
  new Promise((resolve) => {
    const r = new FileReader()
    r.onload = () => resolve(r.result)
    r.readAsDataURL(blob)
  })
