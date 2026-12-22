import { loadImg, ctx2d } from './util'

// From any image file to a data URL the editor can use (HEIC, TIFF, PSD, raw previews included).

/** A picked file whose bytes the browser could not read (iCloud/Drive placeholder not downloaded, moved, locked). */
export class UnreadableFile extends Error {}

/**
 * Copy the file's bytes into memory first. An <img> pointed straight at a File re-reads it from disk with a
 * short timeout; a file still downloading from iCloud Drive / Google Drive then fails with ERR_TIMED_OUT.
 * arrayBuffer() waits for the provider instead.
 */
export async function inMemory(file: File): Promise<Blob> {
  try {
    return new Blob([await file.arrayBuffer()], { type: file.type })
  } catch {
    throw new UnreadableFile(file.name)
  }
}

export async function downscale(file: Blob, max: number) {
  const url = URL.createObjectURL(file)
  try {
    const img = await loadImg(url)
    // An SVG without width/height has no intrinsic size in some browsers: draw it at the max size.
    const iw = img.naturalWidth || max,
      ih = img.naturalHeight || max
    const s = Math.min(1, max / Math.max(iw, ih))
    const c = document.createElement('canvas')
    c.width = Math.round(iw * s)
    c.height = Math.round(ih * s)
    const ctx = ctx2d(c)
    const png = /^image\/(png|gif|webp|avif|svg|x-icon|vnd\.microsoft\.icon)/.test(file.type)
    if (!png) {
      ctx.fillStyle = '#fff'
      ctx.fillRect(0, 0, c.width, c.height)
    }
    ctx.drawImage(img, 0, 0, c.width, c.height)
    return png ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.88)
  } finally {
    URL.revokeObjectURL(url)
  }
}

export const HEIC = /\.(heic|heif)$/i

export const TIFF = /\.tiff?$/i

/** What the image picker offers: every browser image type plus formats only we decode (HEIC, TIFF, camera RAW, PSD). */
export const IMAGE_ACCEPT =
  'image/*,.heic,.heif,.tif,.tiff,.dng,.cr2,.cr3,.nef,.nrw,.arw,.srf,.sr2,.raf,.orf,.rw2,.pef,.srw,.x3f,.psd,.psb,.svg'

export const isHeic = (f: File) => /^image\/hei[cf]/.test(f.type) || HEIC.test(f.name)

export const isTiff = (f: File) => f.type === 'image/tiff' || TIFF.test(f.name)

/** TIFF (Chrome/Firefox can't): first page through UTIF (~100 KB, lazy). */
export async function tiffToPng(file: File): Promise<Blob> {
  const mod = await import('utif2')
  // CommonJS package: the namespace or its default, depending on the bundler interop.
  const UTIF = (mod.default as typeof mod | undefined) ?? mod
  const buf = await file.arrayBuffer()
  const [page] = UTIF.decode(buf)
  if (!page) throw new Error('empty tiff')
  UTIF.decodeImage(buf, page)
  const rgba = UTIF.toRGBA8(page)
  const c = document.createElement('canvas')
  c.width = page.width
  c.height = page.height
  ctx2d(c).putImageData(
    new ImageData(new Uint8ClampedArray(rgba.subarray(0, page.width * page.height * 4)), page.width, page.height),
    0,
    0,
  )
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('tiff'))), 'image/png'))
}

/**
 * Photoshop PSD/PSB: the flattened composite stored at the end of the file (8-bit RGB, grayscale or CMYK,
 * raw or PackBits). Needs "Maximize compatibility", Photoshop's default; layers are not read.
 */
export async function psdToPng(file: File): Promise<Blob> {
  const b = new Uint8Array(await file.arrayBuffer())
  const v = new DataView(b.buffer)
  if (v.getUint32(0) !== 0x38425053) throw new Error('not psd') // "8BPS"
  const psb = v.getUint16(4) === 2
  const ch = v.getUint16(12),
    h = v.getUint32(14),
    w = v.getUint32(18),
    depth = v.getUint16(22),
    mode = v.getUint16(24)
  if (depth !== 8 || ![1, 3, 4].includes(mode)) throw new Error('psd mode')
  let o = 26
  o += 4 + v.getUint32(o) // colour mode data
  o += 4 + v.getUint32(o) // image resources
  o += psb ? 8 + Number(v.getBigUint64(o)) : 4 + v.getUint32(o) // layer and mask info
  const comp = v.getUint16(o)
  o += 2
  const planes = Math.min(ch, mode === 4 ? 4 : mode === 3 ? 3 : 1)
  const plane = () => new Uint8Array(w * h)
  const out = Array.from({ length: ch }, plane)
  if (comp === 0) {
    for (let c = 0; c < ch; c++, o += w * h) out[c]!.set(b.subarray(o, o + w * h))
  } else if (comp === 1) {
    const cs = psb ? 4 : 2
    const counts: number[] = []
    for (let r = 0; r < ch * h; r++, o += cs) counts.push(psb ? v.getUint32(o) : v.getUint16(o))
    for (let r = 0; r < ch * h; r++) {
      const dst = out[Math.floor(r / h)]!
      let di = (r % h) * w
      const end = o + counts[r]!
      while (o < end) {
        const n = (b[o++]! << 24) >> 24
        if (n >= 0) {
          dst.set(b.subarray(o, o + n + 1), di)
          di += n + 1
          o += n + 1
        } else if (n !== -128) {
          dst.fill(b[o++]!, di, di + 1 - n)
          di += 1 - n
        }
      }
    }
  } else throw new Error('psd compression')
  const rgba = new Uint8ClampedArray(w * h * 4)
  for (let i = 0, p = 0; i < w * h; i++, p += 4) {
    if (planes === 1) rgba[p] = rgba[p + 1] = rgba[p + 2] = out[0]![i]!
    else if (mode === 4) {
      // PSD stores CMYK inverted (0 = full ink).
      const k = out[3]![i]! / 255
      rgba[p] = out[0]![i]! * k
      rgba[p + 1] = out[1]![i]! * k
      rgba[p + 2] = out[2]![i]! * k
    } else {
      rgba[p] = out[0]![i]!
      rgba[p + 1] = out[1]![i]!
      rgba[p + 2] = out[2]![i]!
    }
    rgba[p + 3] = 255
  }
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  ctx2d(c).putImageData(new ImageData(rgba, w, h), 0, 0)
  return new Promise((res, rej) => c.toBlob((x) => (x ? res(x) : rej(new Error('psd'))), 'image/png'))
}

/**
 * Camera RAW (DNG, CR2/CR3, NEF, ARW, RAF, ORF, RW2...) and PSD carry a JPEG preview inside: take the
 * largest embedded JPEG (SOI ff d8 ff ... EOI ff d9). No RAW development, but the preview is what the camera
 * showed, usually full size.
 */
export async function embeddedJpeg(file: File): Promise<Blob> {
  const b = new Uint8Array(await file.arrayBuffer())
  let best: [number, number] | null = null
  for (let i = 0; i < b.length - 3; i++) {
    if (b[i] !== 0xff || b[i + 1] !== 0xd8 || b[i + 2] !== 0xff) continue
    // Walk the JPEG segments to its end instead of searching for ff d9 (thumbnails nest inside EXIF).
    let j = i + 2
    let end = -1
    while (j < b.length - 1) {
      if (b[j] !== 0xff) break
      const m = b[j + 1]!
      if (m === 0xd9) {
        end = j + 2
        break
      }
      if (m === 0xd8 || (m >= 0xd0 && m <= 0xd7) || m === 0x01 || m === 0xff) {
        j += m === 0xff ? 1 : 2
        continue
      }
      const len = (b[j + 2]! << 8) | b[j + 3]!
      if (m === 0xda) {
        // Entropy-coded scan: skip to the next marker that is not a stuffed byte or restart.
        j += 2 + len
        while (j < b.length - 1 && !(b[j] === 0xff && b[j + 1] !== 0 && (b[j + 1]! < 0xd0 || b[j + 1]! > 0xd7))) j++
        continue
      }
      j += 2 + len
    }
    if (end > 0) {
      if (!best || end - i > best[1] - best[0]) best = [i, end]
      i = end - 1
    }
  }
  if (!best || best[1] - best[0] < 2048) throw new Error('no preview')
  return new Blob([b.slice(best[0], best[1])], { type: 'image/jpeg' })
}

/**
 * Any image file to a downscaled data URL. Native decode first (covers JPEG, PNG, GIF, WebP, AVIF, BMP, ICO,
 * SVG and, in Safari, HEIC/TIFF); then HEIC via heic-to (libheif, ~3 MB, lazy, runtime-cached by the service
 * worker on first use), TIFF via UTIF, and finally the embedded JPEG preview of camera RAW / PSD files.
 */
export async function importImage(original: File, max: number) {
  const file = new File([await inMemory(original)], original.name, { type: original.type })
  try {
    return await downscale(file, max)
  } catch (err) {
    const asJpeg = (blob: Blob, ext: string) =>
      downscale(new File([blob], file.name.replace(/\.[^.]+$/, ext), { type: blob.type }), max)
    if (isHeic(file)) {
      const { heicTo } = await import('heic-to')
      return asJpeg(await heicTo({ blob: file, type: 'image/jpeg', quality: 0.9 }), '.jpg')
    }
    if (isTiff(file)) {
      try {
        return await asJpeg(await tiffToPng(file), '.png')
      } catch {
        /* some TIFFs (JPEG-in-TIFF, DNG-like) still have a preview: fall through */
      }
    }
    if (/\.ps[db]$/i.test(file.name) || file.type === 'image/vnd.adobe.photoshop') {
      try {
        return await asJpeg(await psdToPng(file), '.png')
      } catch {
        /* 16-bit, Lab, no composite: fall back to the embedded thumbnail below */
      }
    }
    try {
      return await asJpeg(await embeddedJpeg(file), '.jpg')
    } catch {
      throw err
    }
  }
}
