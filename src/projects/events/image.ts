import { MAX_IMAGE_LENGTH } from './custom'
import { fitWithin, loadImage } from '../../lib/image'

// Client-side downscale for hand-added event images (browser only: canvas).
// The result is stored inline in the custom_events row as a JPEG data URL, so
// it must stay under MAX_IMAGE_LENGTH (mirrored by the SQL check). Tries
// 800 px at quality 0.7 first, then lower quality, then smaller sizes.

const ATTEMPTS: { max: number; quality: number }[] = [
  { max: 800, quality: 0.7 },
  { max: 800, quality: 0.6 },
  { max: 800, quality: 0.5 },
  { max: 640, quality: 0.5 },
  { max: 480, quality: 0.5 },
  { max: 360, quality: 0.45 },
]

/** Downscale + JPEG-encode a picked image. Throws a user-facing message. */
export async function compressImage(file: Blob): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Scegli un file immagine.')
  const img = await loadImage(file, 'Questa immagine non si legge.')
  const w = img.naturalWidth
  const h = img.naturalHeight
  if (!w || !h) throw new Error('Questa immagine non si legge.')
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Le immagini non sono supportate su questo dispositivo.')
  for (const { max, quality } of ATTEMPTS) {
    const size = fitWithin(w, h, max)
    canvas.width = size.width
    canvas.height = size.height
    // JPEG has no alpha: paint white under transparent PNGs.
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, size.width, size.height)
    ctx.drawImage(img, 0, 0, size.width, size.height)
    const out = canvas.toDataURL('image/jpeg', quality)
    if (out.startsWith('data:image/jpeg') && out.length <= MAX_IMAGE_LENGTH) return out
  }
  throw new Error('L’immagine è troppo grande anche dopo averla ridotta.')
}
