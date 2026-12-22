import { change } from './history'
import { ed, nextZ, pk, pageAt, compact, findEl, N, spreads, PW, PH, isMini } from './state'
import { ensureSelVisible } from './view'
import { pageBox } from './margins'
import { setSheet } from './sheets'
import { type El, newText, type ImageEl, type Page } from './doc'
import { uid, r1, clamp } from './util'

// Actions on elements and pages.

export function addEl(type: 'text' | 'tape' | 'box') {
  const pi = ed.selPage,
    z = nextZ(pi)
  const base = { id: uid(), z, rot: 0 }
  // Defaults are for the A5 page; a mini page gets them at its scale (smaller text too).
  const k = pk(),
    s = (n: number) => r1(n * k)
  const el: El =
    type === 'text'
      ? newText({ ...base, x: s(20), y: s(80), w: s(108), size: s(6) })
      : type === 'tape'
        ? { ...base, type, x: s(50), y: s(40), w: s(45), h: s(11), rot: -6, color: 'masking' }
        : { ...base, type: 'box', x: s(24), y: s(60), w: s(100), h: s(50), fill: 'ink', opacity: 1 }
  change(() => {
    pageAt(pi).els.push(el)
    ed.sel = el.id
  })
  // Compact (T15): the new element with its quick bar, clear of an open sheet.
  if (compact()) requestAnimationFrame(() => ensureSelVisible())
}

export function removeSel() {
  const f = ed.sel && findEl(ed.sel)
  if (!f) return
  change(() => {
    pageAt(f.pi).els = pageAt(f.pi).els.filter((e) => e.id !== ed.sel)
    ed.sel = null
  })
  if (ed.sheet === 'panel') setSheet('none')
}

export function duplicate() {
  const f = ed.sel && findEl(ed.sel)
  if (!f) return
  const o = r1(5 * pk())
  const c: El = { ...structuredClone(f.el), id: uid(), x: f.el.x + o, y: f.el.y + o, z: nextZ(f.pi) }
  change(() => {
    pageAt(f.pi).els.push(c)
    ed.sel = c.id
  })
}

export function moveToOtherPage(el: El, pi: number) {
  const to = prompt(`Sposta su quale pagina? (1–${N()})`, String(pi + 1 === N() ? 1 : pi + 2))
  const t = parseInt(to ?? '', 10) - 1
  if (isNaN(t) || t < 0 || t >= N() || t === pi) return
  change(() => {
    pageAt(pi).els = pageAt(pi).els.filter((e) => e.id !== el.id)
    el.z = nextZ(t)
    pageAt(t).els.push(el)
    ed.cur = spreads().findIndex((s) => s.includes(t))
    ed.selPage = t
  })
}

export function fitImage(el: ImageEl, pi: number, how: 'contain' | 'cover') {
  const ar = el.h / el.w
  const m = how === 'contain' ? pageBox(ed.zine.margins, pi) : { top: 0, bottom: 0, left: 0, right: 0 }
  const bw = PW() - m.left - m.right,
    bh = PH() - m.top - m.bottom
  const byHeight = how === 'contain' ? ar > bh / bw : ar < bh / bw
  if (byHeight) {
    el.h = bh
    el.w = r1(bh / ar)
  } else {
    el.w = bw
    el.h = r1(bw * ar)
  }
  el.x = r1(m.left + (bw - el.w) / 2)
  el.y = r1(m.top + (bh - el.h) / 2)
  el.rot = 0
}

export function swapPage(pi: number, dir: number) {
  const t = pi + dir
  if (t < 0 || t >= N()) return
  change(() => {
    ;[ed.zine.pages[pi], ed.zine.pages[t]] = [pageAt(t), pageAt(pi)]
    ed.selPage = t
    ed.cur = spreads().findIndex((s) => s.includes(t))
  })
}

// Takes page `from` out and puts it at index `to` (the pages in between shift by one).
export function movePage(from: number, to: number) {
  if (from === to || from < 0 || to < 0 || from >= N() || to >= N()) return
  change(() => {
    const [moved] = ed.zine.pages.splice(from, 1)
    ed.zine.pages.splice(to, 0, moved!)
    ed.selPage = to
    ed.cur = spreads().findIndex((sp) => sp.includes(to))
  })
}

export function addPages() {
  if (isMini()) return
  change(() => {
    ed.zine.pages.splice(N() - 1, 0, ...Array.from({ length: 4 }, (): Page => ({ bg: 'paper', els: [] })))
  })
}

export function removePages() {
  if (isMini() || N() <= 4) return
  const doomed = ed.zine.pages.slice(N() - 5, N() - 1)
  if (doomed.some((p) => p.els.length) && !confirm(`Le pagine ${N() - 4}–${N() - 1} non sono vuote. Eliminarle?`))
    return
  change(() => {
    ed.zine.pages.splice(N() - 5, 4)
    ed.sel = null
    ed.cur = clamp(ed.cur, 0, spreads().length - 1)
  })
}
