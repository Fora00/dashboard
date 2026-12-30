import type { ImageEl } from './doc'
import { colorHex, ed, pk, PW, PH, nextZ, pageAt, compact } from './state'
import { importImage, UnreadableFile } from './imageFiles'
import { kindOf } from './kind'
import { MAX_PX, photoEl } from './photoLayout'
import { loadImg, ctx2d, clamp, mulberry32, hex2rgb, uid, r1 } from './util'
import { pushHistory, save, markEdited, cloneDoc } from './history'
import { render, ensureSelVisible } from './view'

// Photos on the page: photocopy effects, and adding files.

/** The photocopy look is stored as JPEG (its noise makes a PNG several times heavier), the 1-bit looks as PNG. */
export async function processImage(el: ImageEl) {
  if (el.mode === 'orig' && !el.invert) {
    el.src = el.orig
    return
  }
  const img = await loadImg(el.orig)
  const w = img.naturalWidth,
    hgt = img.naturalHeight
  const c = document.createElement('canvas')
  c.width = w
  c.height = hgt
  const ctx = ctx2d(c)
  ctx.drawImage(img, 0, 0)
  const id = ctx.getImageData(0, 0, w, hgt),
    d = id.data
  const C = clamp(el.contrast, -100, 200)
  const k = (259 * (C + 255)) / (255 * (259 - Math.min(C, 254)))
  const g = new Float32Array(w * hgt)
  for (let i = 0, p = 0; i < g.length; i++, p += 4) {
    let v = d[p + 3]! < 128 ? 255 : 0.299 * d[p]! + 0.587 * d[p + 1]! + 0.114 * d[p + 2]!
    if (el.mode !== 'orig') v = k * (v - 128) + 128
    if (el.invert) v = 255 - v
    g[i] = clamp(v, 0, 255)
  }

  if (el.mode === 'orig') {
    // solo inversione colori
    for (let p = 0; p < d.length; p += 4) {
      d[p] = 255 - d[p]!
      d[p + 1] = 255 - d[p + 1]!
      d[p + 2] = 255 - d[p + 2]!
    }
    ctx.putImageData(id, 0, 0)
    el.src = c.toDataURL('image/png')
    return
  }

  const rnd = mulberry32(42)
  if (el.mode === 'xerox') {
    for (let i = 0; i < g.length; i++) {
      let v = g[i]! < 55 ? 0 : g[i]! > 205 ? 255 : ((g[i]! - 55) / 150) * 255
      v += (rnd() - 0.5) * 50
      g[i] = clamp(v, 0, 255)
    }
  } else if (el.mode === 'threshold') {
    for (let i = 0; i < g.length; i++) g[i] = g[i]! < 128 ? 0 : 255
  } else if (el.mode === 'dither') {
    for (let y = 0; y < hgt; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x,
          o = g[i]!,
          n = o < 128 ? 0 : 255,
          err = o - n
        g[i] = n
        if (x + 1 < w) g[i + 1]! += (err * 7) / 16
        if (y + 1 < hgt) {
          if (x > 0) g[i + w - 1]! += (err * 3) / 16
          g[i + w]! += (err * 5) / 16
          if (x + 1 < w) g[i + w + 1]! += err / 16
        }
      }
  } else if (el.mode === 'halftone') {
    const cell = Math.max(4, Math.round(Math.max(w, hgt) / 120))
    const out = document.createElement('canvas')
    out.width = w
    out.height = hgt
    const o = ctx2d(out)
    o.fillStyle = '#fff'
    o.fillRect(0, 0, w, hgt)
    o.fillStyle = colorHex(el.tint)
    for (let y = 0; y < hgt; y += cell)
      for (let x = 0; x < w; x += cell) {
        let sum = 0,
          cnt = 0
        for (let yy = y; yy < Math.min(y + cell, hgt); yy += 2)
          for (let xx = x; xx < Math.min(x + cell, w); xx += 2) {
            sum += g[yy * w + xx]!
            cnt++
          }
        const dark = 1 - sum / cnt / 255
        const r = cell * 0.72 * Math.sqrt(dark)
        if (r < 0.3) continue
        o.beginPath()
        o.arc(x + cell / 2, y + cell / 2, r, 0, Math.PI * 2)
        o.fill()
      }
    el.src = out.toDataURL('image/png')
    return
  }

  const [tr, tg, tb] = hex2rgb(colorHex(el.tint))
  for (let i = 0, p = 0; i < g.length; i++, p += 4) {
    const t = clamp(g[i]!, 0, 255) / 255 // 0 = inchiostro, 1 = bianco
    d[p] = tr + (255 - tr) * t
    d[p + 1] = tg + (255 - tg) * t
    d[p + 2] = tb + (255 - tb) * t
    d[p + 3] = 255
  }
  ctx.putImageData(id, 0, 0)
  el.src = c.toDataURL(el.mode === 'xerox' ? 'image/jpeg' : 'image/png', 0.88)
}

export async function addImageFiles(files: Iterable<File | null>, pi = ed.selPage) {
  const me = ed
  // No filtering by type or extension: every file gets a decode attempt, failures are reported by name.
  const list = [...files].filter((f): f is File => !!f)
  const failed: string[] = []
  const unreadable: string[] = []
  if (!list.length) return
  const snap = cloneDoc(ed.zine)
  let added = 0
  for (const f of list) {
    let orig: string, img: HTMLImageElement
    try {
      orig = await importImage(f, ed.zine.photos ? MAX_PX[kindOf(ed.zine)] : 1800)
      img = await loadImg(orig)
    } catch (err) {
      ;(err instanceof UnreadableFile ? unreadable : failed).push(f.name || 'immagine')
      continue
    }
    if (me.disposed) return
    added++
    const ar = img.naturalHeight / img.naturalWidth
    // Photos-only zine: like the others in it, full page (or whole) and in colour.
    if (ed.zine.photos) {
      const el: ImageEl = { ...photoEl(orig, ar, ed.zine), z: nextZ(pi) }
      pageAt(pi).els.push(el)
      ed.sel = el.id
      markEdited()
      continue
    }
    const k = pk()
    let w = 110 * k
    if (w * ar > 170 * k) w = (170 * k) / ar
    const el: ImageEl = {
      id: uid(),
      type: 'image',
      x: r1((PW() - w) / 2),
      y: r1(Math.max(6 * k, (PH() - w * ar) / 2)),
      w: r1(w),
      h: r1(w * ar),
      rot: 0,
      z: nextZ(pi),
      orig,
      src: orig,
      mode: 'xerox',
      contrast: 30,
      invert: false,
      multiply: true,
      tint: 'ink',
    }
    await processImage(el)
    if (me.disposed) return
    pageAt(pi).els.push(el)
    ed.sel = el.id
    markEdited()
  }
  if (unreadable.length)
    alert(
      `Non riesco a leggere: ${unreadable.join(', ')}. Se il file è su iCloud Drive o Google Drive, scaricalo prima sul dispositivo (o copialo sul Desktop) e riprova.`,
    )
  if (failed.length)
    alert(
      `Non riesco ad aprire: ${failed.join(', ')}. Non sembra un'immagine leggibile: prova a esportarla in JPEG o PNG.`,
    )
  if (!added) return
  pushHistory(snap)
  save()
  render()
  if (compact()) requestAnimationFrame(() => ensureSelVisible())
}
