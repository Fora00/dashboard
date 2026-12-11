/* ZINE//SPORCA: editor di zine A5 rilegabili. Port of the standalone vanilla tool (public/tools/zine/app.js)
   as a module: mountZine(container) builds the UI inside `container` and returns a cleanup that removes every
   global listener, the print root and the @page style. Plain DOM on purpose (not React): the editor re-renders
   by hand and drags mutate the nodes directly. Data stays in its own per-device IndexedDB 'zine-sporca'. */

import { ui } from './ui'
import { miniImposition, selectSides, slug, type PrintOptions } from './imposition'
import { KIND_LABEL, MINI_PAGES, kindOf, pageSizeOf, type ZineKind } from './kind'
import {
  DEFAULT_MARGINS,
  MINI_MARGINS,
  marginLimits,
  marginsOf,
  pageBox,
  setMargin,
  sideOf,
  type Edge,
  type MarginSide,
  type Margins,
} from './margins'
import {
  SCALE_MAX,
  SCALE_MIN,
  SKEW_MAX,
  clearDeform,
  deformCss,
  deformOf,
  hasDeform,
  setScale,
  setSkew,
  skewFromDrag,
  stretch,
  type TextDeform,
} from './deform'
import {
  DEFAULT_OUTLINE_W,
  SHADOWS,
  clearTextStyle,
  fontLeading,
  hasTextStyle,
  textStyleCss,
  type ShadowKind,
  type TextStyle,
} from './textStyle'
import {
  allHave,
  applyStyle,
  clearStyle,
  commonValue,
  fixRuns,
  mapRange,
  plainOf,
  replaceText,
  runCss,
  runsOf,
  setRuns,
  stepSize,
  wordAt,
  type Run,
  type RunPatch,
  type RunStyle,
} from './runs'
import {
  CURVE_MAX,
  clearEffects,
  dropEffectLayout,
  effectsOf,
  fixEffects,
  hasEffects,
  layoutCurve,
  layoutEffects,
  letterize,
  setCurve,
  setSmudge,
  setVertical,
  type TextEffects,
} from './effects'
import { caretOffsetAt, insertPlain, readRuns, renderEditable, selectOffsets, selectionOffsets } from './richEdit'
import { panX, panY, recentre, writeZoom } from './writeZoom'
import { SNAP_PX, aabb, pageTargets, snapAngle, snapMove, snapResize, type Guide, type Targets } from './snap'
import { isLocked, layerOrder, moveLayer, moveLayerTo } from './layers'
import { FALLBACK_DPI } from './pdfRetry'

const MM = 96 / 25.4 // px per mm (CSS)
// Page size in mm depends on the zine's kind (kind.ts): A5 booklet or A4/8 mini.

const COLORS: Record<string, string> = {
  red: '#e3342f',
  blue: '#0078bf',
  pink: '#ff48b0',
  yellow: '#ffe800',
  green: '#00a95c',
}
const COLOR_KEYS = ['ink', 'paper', 'red', 'blue', 'pink', 'yellow', 'green']
const TAPE: Record<string, string> = {
  masking: 'rgba(232, 220, 180, .82)',
  clear: 'rgba(255, 255, 255, .5)',
  pink: 'rgba(255, 120, 180, .7)',
  black: 'rgba(20, 20, 20, .9)',
}
const TAPE_KEYS = Object.keys(TAPE)
/* Modifica sheet tabs (T15, compact only): per element type, and for the zine/page panel (no selection). */
type PanelTab = 'stile' | 'testo' | 'effetti' | 'pos' | 'pagina' | 'zine'
type TabKind = 'text' | 'image' | 'tape' | 'box' | 'none'
/** `last`: at the end of its tab in compact (the text box: long, and writing on the page comes first). */
type Sec = { tab: PanelTab | null; nodes: Node[]; last?: boolean }
const PANEL_TABS: Record<TabKind, PanelTab[]> = {
  text: ['stile', 'testo', 'effetti', 'pos'],
  image: ['effetti', 'pos'],
  tape: ['stile', 'pos'],
  box: ['stile', 'pos'],
  none: ['pagina', 'zine'],
}
const TAB_LABEL: Record<PanelTab, string> = {
  stile: 'Stile',
  testo: 'Testo',
  effetti: 'Effetti',
  pos: 'Posizione',
  pagina: 'Pagina',
  zine: 'Zine',
}
const FONTS: Record<string, string> = {
  typewriter: 'Macchina da scrivere',
  mono: 'Courier',
  marker: 'Pennarello',
  hand: 'A mano',
  stencil: 'Stencil',
  impact: 'Titolone',
  serif: 'Tabloid',
  block: 'Blocco',
  ransom: 'Lettera anonima',
}
/** A run font (T11c) as inline CSS: the same face, weight and case as the .f-* class in zine.css. */
const RUN_FONT: Record<string, Partial<CSSStyleDeclaration>> = {
  typewriter: { fontFamily: "'Special Elite', monospace" },
  mono: { fontFamily: "'Courier Prime', monospace" },
  marker: { fontFamily: "'Permanent Marker', cursive" },
  hand: { fontFamily: "'Rock Salt', cursive" },
  stencil: { fontFamily: "'Stardos Stencil', sans-serif", fontWeight: '700' },
  impact: { fontFamily: "'Anton', sans-serif", textTransform: 'uppercase' },
  serif: { fontFamily: "'Playfair Display', serif", fontWeight: '900' },
  block: { fontFamily: "'Rubik Mono One', sans-serif" },
}
const COLOR_NAMES: Record<string, string> = {
  ink: 'Inchiostro',
  paper: 'Carta',
  red: 'Rosso',
  blue: 'Blu',
  pink: 'Rosa',
  yellow: 'Giallo',
  green: 'Verde',
}
const RANSOM_FONTS = [
  "'Anton'",
  "'Abril Fatface'",
  "'Special Elite'",
  "'Bungee'",
  "'Playfair Display'",
  "'Courier Prime'",
  "'Permanent Marker'",
  "'Stardos Stencil'",
  "'Rubik Mono One'",
]
// Every self-hosted face (fonts.css): loaded up front so pages, print and PDF never fall back.
const FONT_FACES = [
  "16px 'Abril Fatface'",
  "16px 'Anton'",
  "16px 'Bungee'",
  "16px 'Courier Prime'",
  "700 16px 'Courier Prime'",
  "16px 'Permanent Marker'",
  "700 16px 'Playfair Display'",
  "900 16px 'Playfair Display'",
  "16px 'Rock Salt'",
  "16px 'Rubik Mono One'",
  "16px 'Special Elite'",
  "700 16px 'Stardos Stencil'",
]
const IMG_MODES: Record<string, string> = {
  orig: 'Originale',
  xerox: 'Fotocopia',
  halftone: 'Retino',
  dither: 'Dither',
  threshold: 'Soglia 1-bit',
}
// Default rasterization resolution for "Scarica PDF" ("Qualità PDF" in the dialog; A4 sheet = 2923 x 2067 px, well under iOS canvas limits).
const PDF_DPI = 250
// iPhone/iPad default (T16): lighter on memory when the zine has no saved Qualità.
const TOUCH_PDF_DPI = 200

/* ---------- types ---------- */
interface ElBase {
  id: string
  x: number
  y: number
  w: number
  rot: number
  z: number
  /** Livelli (T13): not selectable or movable by touching the page, only from the list. Absent = unlocked. */
  locked?: boolean
}
interface TextEl extends ElBase, TextStyle, TextDeform, TextEffects {
  type: 'text'
  /** Plain text; with `runs` always their concatenation (runs.ts). */
  text: string
  /** Per-word styles (T11c); absent = the whole text in the element style. */
  runs?: Run[]
  font: string
  size: number
  color: string
  align: string
  bg: string
  seed: number
}
interface ImageEl extends ElBase {
  type: 'image'
  h: number
  orig: string
  src: string
  mode: string
  contrast: number
  invert: boolean
  multiply: boolean
  tint: string
}
interface TapeEl extends ElBase {
  type: 'tape'
  h: number
  color: string
}
interface BoxEl extends ElBase {
  type: 'box'
  h: number
  fill: string
  opacity: number
}
type El = TextEl | ImageEl | TapeEl | BoxEl
interface Page {
  bg: 'paper' | 'ink'
  els: El[]
}
interface ZineDoc {
  v: 1
  /** Booklet (A5, bindable) or mini (one A4 sheet, 8 pages); absent in old docs = booklet (kind.ts). */
  kind?: ZineKind
  title: string
  ink: string
  paper: string
  dirt: number
  crooked: boolean
  pageNumbers: boolean
  guides: boolean
  /** Calamita (T13): snap while moving, resizing and rotating. Absent (old docs) = on. */
  snap?: boolean
  /** Same on every page, mirrored on the spine side (see margins.ts). */
  margins: Margins
  /** Top, bottom and outer margins move together. */
  linkMargins: boolean
  pages: Page[]
  print: PrintOptions
}

type Mode = 'phone' | 'tablet' | 'desktop'
type Pt = { x: number; y: number }
// Touch gestures on the page area. 'view' = one finger on empty space (tap, swipe to turn, pan);
// 'pinch-view' = two fingers there (zoom the page area); 'pinch-el' = a second finger while dragging an
// element (scale + rotate it); 'dead' = ignore the remaining fingers until all are lifted.
type Gesture =
  | {
      kind: 'view'
      id: number
      sx: number
      sy: number
      vx0: number
      vy0: number
      moved: boolean
      axis: '' | 'x' | 'y' | 'pan'
      target: HTMLElement
      /** A finger on an element that is not selected (T13): a tap selects it (the top one under the finger). */
      pick: string
      /** The elements under the finger, top first (tap again cycles through them). */
      stack: string[]
      /** Pressed while writing (T14): a tap only ends writing; a drag still pans the view. */
      endWrite?: boolean
    }
  | { kind: 'pinch-view'; d0: number; c0: Pt; vz0: number; u0: Pt }
  | {
      kind: 'pinch-el'
      el: El
      node: HTMLElement
      snap: ZineDoc
      start: El
      hmm: number
      d0: number
      a0: number
      c0: Pt
      /** Second finger minus first at the start (deform pinch: stretch along each axis). */
      v0: Pt
    }
  | {
      kind: 'margin'
      id: number
      edge: Edge
      side: MarginSide
      sx: number
      sy: number
      start: Margins
      snap: ZineDoc
      moved: boolean
      pointerType: string
      grip: HTMLElement
      target: HTMLElement
    }
  | { kind: 'dead' }

const SIDE_LABEL: Record<MarginSide, string> = { top: 'alto', bottom: 'basso', outer: 'esterno', spine: 'dorso' }

/* ---------- utils ---------- */
const uid = () => Math.random().toString(36).slice(2, 10)
const r1 = (n: number) => Math.round(n * 10) / 10
const r2 = (n: number) => Math.round(n * 100) / 100
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
const seed = () => Math.floor(Math.random() * 1e9)
function mulberry32(a: number) {
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
type Kid = Node | string | number | null | undefined | false | Kid[]
type Attrs = Record<string, unknown> | null
function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Attrs = {}, ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag)
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v as EventListener)
    else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v)
    else if (k === 'value') (e as HTMLInputElement).value = String(v as string | number)
    else if (k === 'checked') (e as HTMLInputElement).checked = !!v
    else e.setAttribute(k, v === true ? '' : String(v as string | number))
  }
  const flat = (kids as unknown[]).flat(Infinity) as (Node | string | number | null | undefined | false)[]
  for (const k of flat) if (k != null && k !== false) e.append(typeof k === 'object' ? k : String(k))
  return e
}
const loadImg = (src: string) =>
  new Promise<HTMLImageElement>((res, rej) => {
    const i = new Image()
    i.onload = () => res(i)
    i.onerror = rej
    i.src = src
  })
const colorVar = (k: string) => (k === 'paper' ? 'var(--paper)' : `var(--c-${k})`)
const hex2rgb = (hx: string) => {
  const n = parseInt(hx.replace('#', ''), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255] as const
}
const target = <T extends HTMLElement = HTMLInputElement>(e: Event) => e.target as T
const ctx2d = (c: HTMLCanvasElement) => {
  const ctx = c.getContext('2d')
  if (!ctx) throw new Error('canvas 2d non disponibile')
  return ctx
}

/* ---------- storage (IndexedDB, own database: per-device, not the shared Dexie db) ---------- */
class KV {
  db: IDBDatabase | null = null
  open() {
    return new Promise<void>((res, rej) => {
      const r = indexedDB.open('zine-sporca', 1)
      r.onupgradeneeded = () => r.result.createObjectStore('kv')
      r.onsuccess = () => {
        this.db = r.result
        res()
      }
      r.onerror = () => rej(r.error)
    })
  }
  get<T>(k: string) {
    return new Promise<T | undefined>((res, rej) => {
      if (!this.db) return res(undefined)
      const q = this.db.transaction('kv').objectStore('kv').get(k)
      q.onsuccess = () => res(q.result as T | undefined)
      q.onerror = () => rej(q.error)
    })
  }
  set(k: string, v: unknown) {
    return new Promise<void>((res, rej) => {
      if (!this.db) return res()
      const q = this.db.transaction('kv', 'readwrite').objectStore('kv').put(v, k)
      q.onsuccess = () => res()
      q.onerror = () => rej(q.error)
    })
  }
  close() {
    this.db?.close()
    this.db = null
  }
}

/* ---------- pure-ish model helpers ---------- */
const WHITE_PAPER = '#ffffff'
/** White paper, no grain, no tilt: the default of a new zine. */
const isCleanWhite = (z: { paper: string; dirt: number; crooked: boolean }) =>
  z.paper.toLowerCase() === WHITE_PAPER && z.dirt === 0 && !z.crooked
/** A new text element's words: writing selects them all while they are still untouched (T14). */
const STARTER_TEXT = 'Scrivi qui'
function newText(over: Partial<TextEl> = {}): TextEl {
  return {
    id: uid(),
    type: 'text',
    x: 20,
    y: 30,
    w: 108,
    rot: 0,
    z: 1,
    text: STARTER_TEXT,
    font: 'typewriter',
    size: 6,
    color: 'ink',
    align: 'left',
    bg: 'none',
    seed: seed(),
    ...over,
  }
}
function blankZine(): ZineDoc {
  const pages: Page[] = Array.from({ length: 8 }, () => ({ bg: 'paper', els: [] }))
  pages[0]!.els.push(
    newText({ x: 10, y: 22, w: 128, text: 'LA MIA\nZINE SPORCA', font: 'ransom', size: 17, z: 3, rot: -3 }),
    { id: uid(), type: 'tape', x: 52, y: 14, w: 44, h: 11, rot: -8, z: 4, color: 'masking' },
    { id: uid(), type: 'box', x: 0, y: 150, w: 148, h: 60, rot: 0, z: 1, fill: 'ink', opacity: 1 },
    newText({
      x: 12,
      y: 168,
      w: 124,
      text: 'n°1 — fatto a mano, fotocopiato male',
      font: 'typewriter',
      size: 5,
      color: 'paper',
      z: 2,
    }),
  )
  pages[1]!.els.push(
    newText({ x: 14, y: 16, w: 120, text: 'EDITORIALE', font: 'impact', size: 14, z: 1 }),
    newText({
      x: 14,
      y: 40,
      w: 120,
      text: 'Doppio click (o doppio tocco) per scrivere. Trascina per spostare.\nPallino rosa = ridimensiona, nero = ruota.\nTrascina qui le tue foto.',
      font: 'typewriter',
      size: 4.6,
      z: 2,
    }),
  )
  pages[7]!.els.push(
    newText({ x: 14, y: 180, w: 120, text: 'copia, ruba, ristampa.', font: 'hand', size: 4.5, align: 'center', z: 1 }),
  )
  return {
    v: 1,
    title: 'La mia zine sporca',
    ink: '#151515',
    // Clean white paper by default (owner, 2026-12-11); the photocopy look is one tap away in Zine settings.
    paper: WHITE_PAPER,
    dirt: 0,
    crooked: false,
    pageNumbers: true,
    guides: true,
    margins: { ...DEFAULT_MARGINS },
    linkMargins: false,
    pages,
    print: { mode: 'booklet', sides: 'all', creep: 0, marks: true, paper: false },
  }
}
// Mini zine (T12): 8 pages of 74.25 x 105 mm on one A4 sheet. Same look, everything about half size.
function blankMini(): ZineDoc {
  const pages: Page[] = Array.from({ length: MINI_PAGES }, () => ({ bg: 'paper', els: [] }))
  pages[0]!.els.push(
    newText({ x: 5, y: 11, w: 64, text: 'LA MIA\nMINI ZINE', font: 'ransom', size: 8, z: 3, rot: -3 }),
    { id: uid(), type: 'tape', x: 26, y: 7, w: 22, h: 6, rot: -8, z: 4, color: 'masking' },
    { id: uid(), type: 'box', x: 0, y: 76, w: 74.25, h: 29, rot: 0, z: 1, fill: 'ink', opacity: 1 },
    newText({
      x: 6,
      y: 84,
      w: 62,
      text: 'n°1 — un foglio, un taglio, qualche piega',
      font: 'typewriter',
      size: 2.8,
      color: 'paper',
      z: 2,
    }),
  )
  pages[1]!.els.push(
    newText({ x: 7, y: 8, w: 60, text: 'CIAO', font: 'impact', size: 7, z: 1 }),
    newText({
      x: 7,
      y: 20,
      w: 60,
      text: 'Doppio click (o doppio tocco) per scrivere. Trascina per spostare.\nUn foglio A4: stampa, piega, un taglio al centro e la zine è fatta.',
      font: 'typewriter',
      size: 2.8,
      z: 2,
    }),
  )
  pages[7]!.els.push(
    newText({ x: 7, y: 90, w: 60, text: 'copia, ruba, ristampa.', font: 'hand', size: 2.6, align: 'center', z: 1 }),
  )
  return { ...blankZine(), kind: 'mini', title: 'La mia mini zine', margins: { ...MINI_MARGINS }, pages }
}
const blankOf = (kind: ZineKind) => (kind === 'mini' ? blankMini() : blankZine())

/** A saved or opened doc on top of the defaults; docs from before per-side margins carry `margin`/`gutter`. */
function loadDoc(z: Partial<ZineDoc> & { margin?: number; gutter?: number }): ZineDoc {
  const kind = kindOf(z)
  const base = blankOf(kind)
  const doc: ZineDoc & { margin?: number; gutter?: number } = {
    ...base,
    ...z,
    kind,
    margins: marginsOf(z, base.margins),
  }
  delete doc.margin
  delete doc.gutter
  // A mini zine is always 8 pages.
  if (kind === 'mini' && doc.pages.length !== MINI_PAGES)
    doc.pages = Array.from({ length: MINI_PAGES }, (_, i): Page => doc.pages[i] ?? { bg: 'paper', els: [] })
  for (const p of doc.pages)
    for (const el of p.els)
      if (el.type === 'text') {
        fixRuns(el)
        fixEffects(el)
      }
  return doc
}

// Grain texture: canvas PNG with toner specks + roller streaks. (SVG feTurbulence greys the first tile in
// Chrome's print.) Shared across mounts: pure function of n.
const noiseCache: Record<number, string> = {}
function noise(n: number) {
  n = n % 5
  if (noiseCache[n]) return noiseCache[n]
  const S = 1040,
    c = document.createElement('canvas')
  c.width = c.height = S
  const ctx = ctx2d(c),
    rnd = mulberry32(n * 7919 + 1)
  ctx.fillStyle = '#000'
  for (let i = 0; i < 9000; i++) {
    const r = rnd() < 0.93 ? 0.8 + rnd() * 1.2 : 2 + rnd() * 2.5
    ctx.globalAlpha = 0.25 + rnd() * 0.6
    ctx.beginPath()
    ctx.arc(rnd() * S, rnd() * S, r, 0, Math.PI * 2)
    ctx.fill()
  }
  for (let i = 0; i < 18; i++) {
    ctx.globalAlpha = 0.05 + rnd() * 0.1
    ctx.fillRect(rnd() * S, rnd() * S, 1.5 + rnd() * 2, 60 + rnd() * 300)
  }
  return (noiseCache[n] = `url(${c.toDataURL('image/png')})`)
}

/** A picked file whose bytes the browser could not read (iCloud/Drive placeholder not downloaded, moved, locked). */
class UnreadableFile extends Error {}

/**
 * Copy the file's bytes into memory first. An <img> pointed straight at a File re-reads it from disk with a
 * short timeout; a file still downloading from iCloud Drive / Google Drive then fails with ERR_TIMED_OUT.
 * arrayBuffer() waits for the provider instead.
 */
async function inMemory(file: File): Promise<Blob> {
  try {
    return new Blob([await file.arrayBuffer()], { type: file.type })
  } catch {
    throw new UnreadableFile(file.name)
  }
}

async function downscale(file: Blob, max: number) {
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

const HEIC = /\.(heic|heif)$/i
const TIFF = /\.tiff?$/i
/** What the image picker offers: every browser image type plus formats only we decode (HEIC, TIFF, camera RAW, PSD). */
const IMAGE_ACCEPT =
  'image/*,.heic,.heif,.tif,.tiff,.dng,.cr2,.cr3,.nef,.nrw,.arw,.srf,.sr2,.raf,.orf,.rw2,.pef,.srw,.x3f,.psd,.psb,.svg'
const isHeic = (f: File) => /^image\/hei[cf]/.test(f.type) || HEIC.test(f.name)
const isTiff = (f: File) => f.type === 'image/tiff' || TIFF.test(f.name)

/** TIFF (Chrome/Firefox can't): first page through UTIF (~100 KB, lazy). */
async function tiffToPng(file: File): Promise<Blob> {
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
async function psdToPng(file: File): Promise<Blob> {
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
async function embeddedJpeg(file: File): Promise<Blob> {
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
async function importImage(original: File, max: number) {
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

const isTouchDevice = () => navigator.maxTouchPoints > 0
/** Home-screen web app (iOS): there a download opens the file full-screen with no way back (T16). */
const isStandalone = () =>
  (navigator as Navigator & { standalone?: boolean }).standalone === true ||
  window.matchMedia('(display-mode: standalone)').matches

/* ---------- the editor ---------- */
export function mountZine(root: HTMLElement): () => void {
  const ac = new AbortController()
  const on = <K extends keyof WindowEventMap>(t: Window, type: K, fn: (e: WindowEventMap[K]) => void) =>
    t.addEventListener(type, fn, { signal: ac.signal })
  let disposed = false
  const store = new KV()

  // DOM skeleton (ids of the original became classes, queried inside root).
  root.innerHTML = `
    <header class="z-bar">
      <a class="z-back ${ui.icon}" href="#/strumenti" aria-label="Strumenti" title="Strumenti">←</a>
      <span class="logo"><span aria-hidden="true">✂️</span> Zine</span>
      <button data-act="text" class="z-add ${ui.btn}">+ Testo</button>
      <button data-act="image" class="z-add ${ui.btn}">+ Immagine</button>
      <button data-act="tape" class="z-add ${ui.btn}">+ Nastro</button>
      <button data-act="box" class="z-add ${ui.btn}">+ Blocco</button>
      <span class="sep z-add"></span>
      <button data-act="undo" class="${ui.icon}" title="Ctrl+Z" aria-label="Annulla">↶</button>
      <button data-act="redo" class="${ui.icon}" title="Ctrl+Shift+Z" aria-label="Ripeti">↷</button>
      <span class="sep z-file"></span>
      <button data-act="new" class="z-file ${ui.btn}">Nuova</button>
      <button data-act="open" class="z-file ${ui.btn}">Apri .json</button>
      <button data-act="export" class="z-file ${ui.btn}">Salva .json</button>
      <span class="grow"></span>
      <button data-act="print" class="z-print ${ui.primary}">Stampa / PDF</button>
      <button data-act="menu" class="z-more ${ui.icon}" aria-label="Altro" aria-haspopup="menu" aria-expanded="false">⋯</button>
      <div class="z-menu ${ui.menu}" role="menu" hidden>
        <button data-act="new" role="menuitem" class="${ui.menuItem}">Nuova zine</button>
        <button data-act="open" role="menuitem" class="${ui.menuItem}">Apri .json</button>
        <button data-act="export" role="menuitem" class="${ui.menuItem}">Salva .json</button>
        <button data-act="settings" role="menuitem" class="z-menu-compact ${ui.menuItem}">Impostazioni zine</button>
        <button data-act="print" role="menuitem" class="${ui.primary} min-h-11 w-full justify-start">Stampa / Scarica PDF</button>
      </div>
      <input type="file" class="z-file-img" accept="${IMAGE_ACCEPT}" multiple hidden>
      <input type="file" class="z-file-json" accept="application/json,.json" hidden>
    </header>
    <aside class="z-nav" aria-label="Pagine"><div class="z-sheet-head z-nav-head"></div><div class="z-nav-body"></div></aside>
    <main class="z-stage">
      <div class="z-spreadwrap"><div class="z-spread spread"></div></div>
      <div class="z-spreadlabel ${ui.hint}"></div>
      <div class="z-pager">
        <button data-act="prev" class="${ui.floating}" aria-label="Pagina precedente">‹</button>
        <span class="z-pager-label ${ui.pill}" aria-live="polite"></span>
        <button data-act="next" class="${ui.floating}" aria-label="Pagina successiva">›</button>
      </div>
    </main>
    <aside class="z-panel" aria-label="Proprietà"><div class="z-sheet-head z-panel-head"></div><div class="z-ptabs ${ui.tabsTrack}" role="tablist" aria-label="Sezioni"></div><div class="z-panel-body"></div></aside>
    <aside class="z-lsheet" aria-label="Livelli"><div class="z-sheet-head z-lsheet-head"></div><div class="z-lsheet-body"></div></aside>
    <nav class="z-tools" aria-label="Strumenti zine">
      <button data-act="add-menu" class="z-addbtn ${ui.tab}" aria-haspopup="menu" aria-expanded="false"><b aria-hidden="true">+</b>Aggiungi</button>
      <button data-act="props" class="${ui.tab}"><b aria-hidden="true">✎</b>Modifica</button>
      <button data-act="layers" class="${ui.tab}"><b aria-hidden="true">☰</b>Livelli</button>
      <button data-act="pages" class="${ui.tab}"><b aria-hidden="true">▤</b>Pagine</button>
      <div class="z-addmenu ${ui.menu}" role="menu" aria-label="Aggiungi" hidden>
        <button data-act="text" role="menuitem" class="${ui.menuItem}"><b aria-hidden="true">T</b>Testo</button>
        <button data-act="image" role="menuitem" class="${ui.menuItem}"><b aria-hidden="true">▣</b>Immagine</button>
        <button data-act="tape" role="menuitem" class="${ui.menuItem}"><b aria-hidden="true">▱</b>Nastro</button>
        <button data-act="box" role="menuitem" class="${ui.menuItem}"><b aria-hidden="true">■</b>Blocco</button>
      </div>
    </nav>
    <dialog class="z-dlg ${ui.dialog} ${ui.sheetDialog}" aria-labelledby="z-print-title">
      <form method="dialog" class="z-form">
        <h2 id="z-print-title" tabindex="-1" class="${ui.dialogTitle}">Stampa / PDF</h2>
        <label class="field z-format"><span class="${ui.label}">Formato</span>
          <select name="mode" class="${ui.select}">
            <option value="booklet">Libretto A5 spillato (fogli A4 fronte/retro)</option>
            <option value="single">Pagine A5 singole (copisteria, spirale, cucitura)</option>
          </select>
        </label>
        <div class="booklet-only">
          <label class="field"><span class="${ui.label}">Lati</span>
            <select name="sides" class="${ui.select}">
              <option value="all">Fronte + retro (stampante duplex)</option>
              <option value="fronts">Solo fronti (duplex manuale, passo 1)</option>
              <option value="backs">Solo retri (passo 2)</option>
              <option value="backs-rev">Solo retri, ordine invertito (passo 2)</option>
            </select>
          </label>
          <label class="field"><span class="${ui.label}">Creep (mm per foglio)</span>
            <input type="number" name="creep" class="${ui.input}" min="0" max="1" step="0.05" value="0">
          </label>
        </div>
        <label class="check z-marks"><input type="checkbox" name="marks" class="${ui.check}" checked> <span class="z-marks-label">segni di piega</span></label>
        <div class="field">
          <label class="field-in"><span class="${ui.label}">Qualità PDF</span>
            <select name="dpi" class="${ui.select}">
              <option value="200">Leggero (200 dpi)</option>
              <option value="250">Normale (250 dpi)</option>
              <option value="300">Alta (300 dpi, file più pesante)</option>
            </select>
          </label>
          <span class="z-dpi-warn ${ui.warn}" hidden>Con molte pagine la qualità Alta può bloccare l’iPhone: meglio Leggero o Normale.</span>
        </div>
        <label class="check"><input type="checkbox" name="paper" class="${ui.check}"> stampa il colore carta (lascia spento se usi carta colorata)</label>
        <p class="z-sum text-sm"></p>
        <details class="z-how">
          <summary class="${ui.disclosure}"><span class="z-chev" aria-hidden="true">›</span>Come stampare e piegare</summary>
          <p class="z-info ${ui.info}"></p>
        </details>
        <div class="dlg-actions">
          <button value="cancel" class="${ui.btn}">Annulla</button>
          <button value="ok" class="z-print-ok ${ui.btn}">Stampa</button>
          <button value="pdf" class="z-pdf-btn ${ui.primary}">Scarica PDF</button>
        </div>
      </form>
    </dialog>
    <dialog class="z-newdlg ${ui.dialog}" aria-labelledby="z-new-title">
      <form method="dialog">
        <h2 id="z-new-title" class="${ui.dialogTitle}">Nuova zine</h2>
        <p class="${ui.hint}">Quella attuale verrà sostituita (salvala prima in .json se ti serve).</p>
        <div class="z-kinds">
          <button value="booklet" class="${ui.btn} z-kind-btn"><b>Libretto da rilegare</b><span>A5, fogli A4 fronte/retro</span></button>
          <button value="mini" class="${ui.btn} z-kind-btn"><b>Mini zine</b><span>1 foglio A4, 8 pagine</span></button>
        </div>
        <div class="dlg-actions">
          <button value="cancel" class="${ui.btn}">Annulla</button>
        </div>
      </form>
    </dialog>
    <dialog class="z-progress ${ui.dialog} ${ui.sheetDialog}" aria-live="polite">
      <h2 class="${ui.dialogTitle}">PDF</h2>
      <p class="z-progress-msg"></p>
      <progress class="${ui.range}" max="1" value="0"></progress>
      <div class="dlg-actions"></div>
    </dialog>`
  const q = <T extends Element = HTMLElement>(s: string) => root.querySelector(s) as T
  const stage = q('.z-stage'),
    spreadWrap = q('.z-spreadwrap'),
    spreadEl = q('.z-spread'),
    spreadLabelEl = q('.z-spreadlabel'),
    navSheet = q('.z-nav'),
    nav = q('.z-nav-body'),
    navHead = q('.z-nav-head'),
    panelSheet = q('.z-panel'),
    panel = q('.z-panel-body'),
    panelHead = q('.z-panel-head'),
    panelTabs = q('.z-ptabs'),
    layersSheet = q('.z-lsheet'),
    layersHead = q('.z-lsheet-head'),
    layersBody = q('.z-lsheet-body'),
    pagerLabel = q('.z-pager-label'),
    menu = q('.z-menu'),
    moreBtn = q('.z-more'),
    addMenu = q('.z-addmenu'),
    addBtn = q('.z-addbtn'),
    printDlg = q<HTMLDialogElement>('.z-dlg'),
    printForm = q<HTMLFormElement>('.z-form'),
    progDlg = q<HTMLDialogElement>('.z-progress'),
    newDlg = q<HTMLDialogElement>('.z-newdlg'),
    fileImg = q<HTMLInputElement>('.z-file-img'),
    fileJson = q<HTMLInputElement>('.z-file-json')

  // Print root: a direct child of <body> so @media print can hide the whole dashboard shell (zine.css).
  const printRoot = h('div', { class: 'zine-scope zine-print' })
  // Off-screen root the PDF sheets are built in (rasterized from there).
  const pdfRoot = h('div', { class: 'zine-scope zine-pdf', 'aria-hidden': 'true' })
  const pageStyle = h('style', { 'data-zine': 'page' })
  document.body.append(printRoot, pdfRoot)
  document.head.append(pageStyle)
  document.documentElement.classList.add('zine-mounted')

  /* ---------- state ---------- */
  let zine: ZineDoc = blankZine()
  let cur = 0,
    sel: string | null = null,
    selPage = 0,
    scale = 1
  let past: ZineDoc[] = [],
    future: ZineDoc[] = []
  let editing = false,
    liveTimer: ReturnType<typeof setTimeout> | null = null
  let saveTimer: ReturnType<typeof setTimeout> | null = null
  let navTimer: ReturnType<typeof setTimeout> | undefined
  // Last tap on an element (touch/pen): double tap on a text = write; a tap again on the same spot (page mm)
  // selects the next element down the stack under it (T13).
  let lastTap: { id: string; t: number; pi: number; x: number; y: number } | null = null
  let pdfBusy = false
  // Deform handles (T11b) instead of resize on the selected text; editor state, not saved in the doc.
  let deformOn = false
  // Modifica sheet (T15, compact): the last tab per element type; the sheet "peeking" (only the slider being
  // dragged shows, so the page under the sheet is visible) and its fallback timer.
  const TAB_KEY = 'zine:lastTab'
  const lastTab: Partial<Record<TabKind, PanelTab>> = (() => {
    try {
      const v: unknown = JSON.parse(localStorage.getItem(TAB_KEY) ?? '{}')
      return v && typeof v === 'object' && !Array.isArray(v) ? (v as Partial<Record<TabKind, PanelTab>>) : {}
    } catch {
      return {}
    }
  })()
  const saveLastTab = () => {
    try {
      localStorage.setItem(TAB_KEY, JSON.stringify(lastTab))
    } catch {
      /* private mode / quota: the tab is just not remembered */
    }
  }
  let wordBarKey = ''
  let peekTimer: ReturnType<typeof setTimeout> | undefined
  let peekRow: HTMLElement | null = null
  let drag: {
    el: El
    node: HTMLElement
    mode: 'move' | 'resize' | 'rotate' | 'sx' | 'sy' | 'skew'
    /** Element height at the start, mm (deform handles). */
    hmm: number
    sx: number
    sy: number
    start: El
    cx: number
    cy: number
    snap: ZineDoc
    moved: boolean
    pointerType: string
    /** Calamita: the lines this element may snap to on its page (null = off). */
    targets: Targets | null
    /** The elements under the press, top first (tap again cycles). */
    stack: string[]
  } | null = null

  /* Responsive mode (set on the root as data-mode): 'desktop' = the original three columns; 'tablet' =
     compact bars + bottom sheets, spread view; 'phone' = same, one page at a time. */
  let mode: Mode = 'desktop'
  let sheet: 'none' | 'panel' | 'nav' | 'layers' = 'none'
  let sheetSize: 'half' | 'full' = 'half'
  // Page-area view (compact modes): zoom on top of the fit scale, and pan in screen px.
  let vz = 1,
    vx = 0,
    vy = 0,
    baseScale = 1
  const touches = new Map<number, { x: number; y: number }>()
  let gesture: Gesture | null = null
  let sheetDrag: { sy: number; dy: number; box: HTMLElement; moved: boolean } | null = null
  let editNode: HTMLElement | null = null
  // Per-word style while writing (T11c): the edited .txt and element, the last selection in it (plain-text
  // offsets, kept when a bar button takes the focus) and whether a bar button is being pressed.
  let editT: HTMLElement | null = null,
    editEl: TextEl | null = null,
    wordSel: [number, number] | null = null,
    barPress = false,
    barRow: 'color' | 'font' = 'color'
  // Writing (T14): how it ends (Fatto, blur, a tap outside), the view from before the zoom (compact), and the
  // big text box ("Testo lungo") when open.
  let endWriting: (() => void) | null = null,
    writeView: { vz: number; vx: number; vy: number } | null = null,
    bigBox: HTMLElement | null = null
  const wordBar = h('div', { class: 'z-wordbar', role: 'toolbar', 'aria-label': 'Stile parole', hidden: true })
  // Quick bar (T15, compact): a few actions floating just above the selected element.
  const quick = h('div', { class: `z-quick ${ui.quick}`, role: 'toolbar', 'aria-label': 'Azioni rapide', hidden: true })
  let quickKey = ''
  stage.append(wordBar, quick)
  const compact = () => mode !== 'desktop'

  function save() {
    if (saveTimer) clearTimeout(saveTimer)
    saveTimer = setTimeout(flushSave, 400)
  }
  function flushSave() {
    if (saveTimer) clearTimeout(saveTimer)
    saveTimer = null
    if (store.db) store.set('zine', zine).catch((e: unknown) => console.warn('save failed', e))
  }

  const N = () => zine.pages.length
  const pageAt = (pi: number) => zine.pages[pi]!
  // Page size of the current zine (mm) and its scale against the A5 page (defaults for new elements).
  const isMini = () => kindOf(zine) === 'mini'
  const PW = () => pageSizeOf(zine).w
  const PH = () => pageSizeOf(zine).h
  const pk = () => PW() / 148
  function spreads(): (number | null)[][] {
    const s: (number | null)[][] = [[null, 0]]
    for (let p = 1; p < N() - 1; p += 2) s.push([p, p + 1])
    s.push([N() - 1, null])
    return s
  }
  function spreadLabel(i: number) {
    const s = spreads()
    if (i === 0) return 'Copertina'
    if (i === s.length - 1) return 'Retro'
    return `Pagine ${s[i]![0]! + 1}–${s[i]![1]! + 1}`
  }
  function findEl(id: string) {
    for (let pi = 0; pi < N(); pi++) {
      const el = pageAt(pi).els.find((e) => e.id === id)
      if (el) return { el, pi }
    }
    return null
  }
  const nextZ = (pi: number) => Math.max(0, ...pageAt(pi).els.map((e) => e.z || 0)) + 1
  const colorHex = (k: string) => (k === 'ink' ? zine.ink : k === 'paper' ? zine.paper : COLORS[k] || '#111111')

  /* ---------- history ---------- */
  function pushHistory(snap?: ZineDoc) {
    past.push(snap || structuredClone(zine))
    if (past.length > 40) past.shift()
    future = []
  }
  function change(fn: () => void) {
    pushHistory()
    fn()
    save()
    render()
  }
  function liveChange(fn: () => void) {
    if (!liveTimer) pushHistory()
    if (liveTimer) clearTimeout(liveTimer)
    liveTimer = setTimeout(() => {
      liveTimer = null
    }, 700)
    fn()
    save()
    renderStage()
    renderNavSoon()
  }
  function undo() {
    const prev = past.pop()
    if (!prev) return
    future.push(structuredClone(zine))
    zine = prev
    afterLoad()
  }
  function redo() {
    const next = future.pop()
    if (!next) return
    past.push(structuredClone(zine))
    zine = next
    afterLoad()
  }
  function afterLoad() {
    if (sel && !findEl(sel)) sel = null
    cur = clamp(cur, 0, spreads().length - 1)
    selPage = clamp(selPage, 0, N() - 1)
    save()
    render()
  }

  /* ---------- image processing ---------- */
  async function processImage(el: ImageEl) {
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
    el.src = c.toDataURL('image/png')
  }

  async function addImageFiles(files: Iterable<File | null>, pi = selPage) {
    // No filtering by type or extension: every file gets a decode attempt, failures are reported by name.
    const list = [...files].filter((f): f is File => !!f)
    const failed: string[] = []
    const unreadable: string[] = []
    if (!list.length) return
    const snap = structuredClone(zine)
    let added = 0
    for (const f of list) {
      let orig: string, img: HTMLImageElement
      try {
        orig = await importImage(f, 1800)
        img = await loadImg(orig)
      } catch (err) {
        ;(err instanceof UnreadableFile ? unreadable : failed).push(f.name || 'immagine')
        continue
      }
      if (disposed) return
      added++
      const ar = img.naturalHeight / img.naturalWidth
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
      pageAt(pi).els.push(el)
      sel = el.id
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

  /* ---------- rendering ---------- */
  // Ransom letters. Per-word styles (runs.ts) go on top of each letter's random look: size multiplies it, bold
  // and underline apply, colour is the ink (letter colour, or the cut-out on inverted letters); font is ignored.
  // The random draws never depend on the runs, so styling a word does not reshuffle the letters.
  function ransom(runs: readonly Run[], s: number, upper = false) {
    const rnd = mulberry32(s)
    const out: HTMLElement[] = []
    let word: HTMLElement | null = null
    const letter = (ch: string, r: RunStyle) => {
      const b = rnd()
      const inv = b < 0.28
      const cls = 'rs' + (inv ? ' rs-inv' : b < 0.42 ? ' rs-yel' : b < 0.75 ? ' rs-paper' : '')
      const fontFamily = RANSOM_FONTS[Math.floor(rnd() * RANSOM_FONTS.length)]!
      const size = (0.8 + rnd() * 0.45) * (r.size ?? 1)
      const style: Partial<CSSStyleDeclaration> = {
        fontFamily,
        fontSize: size.toFixed(2) + 'em',
        transform: `rotate(${((rnd() - 0.5) * 12).toFixed(1)}deg) translateY(${((rnd() - 0.5) * 0.15).toFixed(2)}em)`,
        // rnd() is always drawn so the letters keep their look when "Tutto maiuscolo" toggles.
        textTransform: rnd() < 0.55 || upper ? 'uppercase' : 'lowercase',
      }
      if (r.color) style[inv ? 'background' : 'color'] = colorVar(r.color)
      if (r.bold) style.fontWeight = '700'
      if (r.underline)
        Object.assign(
          style,
          runCss({ underline: true }, colorVar, () => undefined),
        )
      return h('span', { class: cls, style }, ch)
    }
    for (const r of runs)
      for (const ch of r.text) {
        if (ch === '\n' || ch === ' ') {
          word = null
          out.push(ch === '\n' ? h('br') : h('span', { class: 'rs-space' }, ' '))
          continue
        }
        if (!word) {
          word = h('span', { class: 'rs-word' })
          out.push(word)
        }
        word.append(letter(ch, r))
      }
    return out
  }
  const runStyleCss = (r: RunPatch) => runCss(r, colorVar, (k) => RUN_FONT[k])

  function applyElStyle(d: HTMLElement, el: El) {
    d.style.left = el.x + 'mm'
    d.style.top = el.y + 'mm'
    d.style.width = el.w + 'mm'
    d.style.height = el.type === 'text' ? '' : el.h + 'mm'
    d.style.transform = `rotate(${el.rot || 0}deg)`
    d.style.zIndex = String(el.z || 1)
    if (selFrame && el.id === sel && d.isConnected) placeFrame(d)
    const t = d.querySelector<HTMLElement>('.txt')
    if (t && el.type === 'text') {
      Object.assign(t.style, deformCss(el, el.w, el.size))
      // A resize or deform drag changes the box: put the curved letters back on the arc.
      if (t.classList.contains('fx-curve')) layoutCurve(t)
    }
  }

  function renderEl(el: El, edit: boolean) {
    const d = h('div', {
      class:
        `el el-${el.type}` +
        (edit && el.id === sel ? ' selected' : '') +
        (edit && isLocked(el) ? ' locked' : '') +
        (el.type === 'image' && el.multiply ? ' blend' : ''),
      'data-id': el.id,
    })
    if (el.type === 'text') {
      const t = h('div', { class: `txt f-${el.font}`, style: { textAlign: el.align, color: colorVar(el.color) } })
      const inverse = el.color === 'paper' ? 'var(--c-ink)' : 'var(--paper)'
      Object.assign(t.style, textStyleCss(el, colorVar))
      if (el.font === 'ransom') t.append(...ransom(runsOf(el), el.seed, el.upper))
      else if (el.bg === 'strips') {
        // One strip per run; a run colour is its strip, as the element colour is for the plain text.
        for (const r of runsOf(el)) {
          const c = r.color ?? el.color
          const { color: _c, ...rest } = r
          const css = Object.assign(runStyleCss(rest), {
            background: colorVar(c),
            color: c === 'paper' ? 'var(--c-ink)' : 'var(--paper)',
          })
          t.append(h('span', { class: 'strip', style: css }, r.text))
        }
      } else if (el.runs) t.append(...el.runs.map((r) => h('span', { style: runStyleCss(r) }, r.text)))
      else t.textContent = el.text
      if (el.bg === 'block' && el.font !== 'ransom')
        Object.assign(t.style, { background: colorVar(el.color), color: inverse, padding: '.35em .5em' })
      // Effects (effects.ts): none set = nothing here, the text renders exactly as before.
      const fx = effectsOf(el)
      if (fx.curve || fx.smudge) letterize(t, el.seed, fx.smudge, !!fx.curve)
      if (fx.curve) {
        t.classList.add('fx-curve')
        t.dataset.curve = String(fx.curve)
      } else if (fx.vertical) {
        t.classList.add('fx-vertical')
        d.classList.add('fx-vertical')
      }
      d.append(t)
    } else if (el.type === 'image') {
      d.append(h('img', { src: el.src, draggable: 'false', alt: '' }))
    } else if (el.type === 'tape') {
      // Torn edges on an inner fill: clip-path on the element itself would also clip its resize/rotate handles.
      d.append(
        h('div', {
          class: 'tape-fill',
          style: {
            background: TAPE[el.color] || TAPE.masking,
            clipPath: 'polygon(0 6%,3% 0,97% 4%,100% 0,98% 50%,100% 100%,96% 95%,4% 100%,0 96%,2% 50%)',
          },
        }),
      )
    } else {
      d.style.background = colorVar(el.fill)
      d.style.opacity = String(el.opacity)
    }
    applyElStyle(d, el)
    return d
  }

  /* ---------- selection frame (T13) ---------- */
  // The outline and handles of the selected element live in a layer over its page (same crooked transform),
  // outside the page's overflow clip and above every element: handles at the page edge or under a higher
  // element stay visible and reachable. The frame lets presses through; only its handles take them.
  let selFrame: HTMLElement | null = null
  function syncSel() {
    buildSel()
    syncQuick()
  }
  function buildSel() {
    spreadEl.querySelector(':scope > .z-sellayer')?.remove()
    selFrame = null
    const node = selNode()
    const found = node && findEl(node.dataset.id ?? '')
    const pageD = node?.closest<HTMLElement>('.page'),
      inner = node?.parentElement
    if (!node || !found || !pageD || !inner || editing) return
    const el = found.el
    const handles = isLocked(el)
      ? [h('span', { class: 'z-lockbadge', title: 'Bloccato: si sposta solo da Livelli' }, '🔒')]
      : [
          ...(el.type === 'text' && deformOn
            ? [
                h('div', { class: 'handle deform sx', title: 'Larghezza' }),
                h('div', { class: 'handle deform sy', title: 'Altezza' }),
                h('div', { class: 'handle deform skew', title: 'Inclinazione' }),
              ]
            : [h('div', { class: 'handle resize', title: 'Ridimensiona' })]),
          h('div', { class: 'handle rotate', title: 'Ruota' }),
        ]
    selFrame = h('div', { class: 'z-selframe' + (isLocked(el) ? ' locked' : ''), 'data-id': el.id }, handles)
    const layer = h('div', { class: 'z-sellayer' }, selFrame)
    Object.assign(layer.style, {
      left: pageD.offsetLeft + 'px',
      top: pageD.offsetTop + 'px',
      width: pageD.offsetWidth + 'px',
      height: pageD.offsetHeight + 'px',
      transform: inner.style.transform,
    })
    spreadEl.append(layer)
    placeFrame(node)
    flipRotate()
  }
  function placeFrame(node: HTMLElement) {
    if (!selFrame) return
    Object.assign(selFrame.style, {
      left: node.offsetLeft + 'px',
      top: node.offsetTop + 'px',
      width: node.offsetWidth + 'px',
      height: node.offsetHeight + 'px',
      transform: node.style.transform,
    })
  }
  // Touch: the rotate handle sits on a stem above the element; when that is off the page area (element at
  // the top of the screen) it goes below instead.
  function flipRotate() {
    const rot = selFrame?.querySelector<HTMLElement>('.handle.rotate')
    if (!selFrame || !rot) return
    selFrame.classList.remove('flip')
    const r = rot.getBoundingClientRect(),
      st = stage.getBoundingClientRect()
    if (r.top < st.top + 2 || r.bottom > st.bottom - 2) selFrame.classList.add('flip')
  }
  /* ---------- quick bar (T15, compact) ---------- */
  // The selected element's frame with its handles, on screen.
  function selBox() {
    if (!selFrame) return null
    let t = Infinity,
      b = -Infinity,
      l = Infinity,
      r = -Infinity
    for (const n of [selFrame, ...selFrame.querySelectorAll('.handle, .z-lockbadge')]) {
      const q = n.getBoundingClientRect()
      t = Math.min(t, q.top)
      b = Math.max(b, q.bottom)
      l = Math.min(l, q.left)
      r = Math.max(r, q.right)
    }
    return new DOMRect(l, t, r - l, b - t)
  }
  const QUICK_GAP = 10
  const quickBtn = (act: string, label: string, icon: Node | string, aria = label, cls = '') =>
    h(
      'button',
      { type: 'button', class: `${ui.quickBtn} ${cls}`, 'data-act': act, 'aria-label': aria, title: aria },
      h('span', { class: 'z-qicon', 'aria-hidden': 'true' }, icon),
      label ? h('span', { 'aria-hidden': 'true' }, label) : null,
    )
  function quickButtons(el: El): HTMLElement[] {
    const sw = (bg: string) => h('span', { class: 'z-qsw', style: { background: bg } })
    const dup = quickBtn('el-dup', 'Duplica', '⧉'),
      del = quickBtn('el-del', 'Elimina', '✕', 'Elimina', 'z-qdel'),
      more = quickBtn('q-more', 'Altro', '⋯', 'Altre opzioni')
    if (el.type === 'text')
      return [
        quickBtn('el-edit', 'Scrivi', '✎'),
        quickBtn('q-smaller', '', 'A−', 'Testo più piccolo', 'z-qsize z-qsmall'),
        quickBtn('q-bigger', '', 'A+', 'Testo più grande', 'z-qsize'),
        quickBtn('q-color', 'Colore', sw(colorHex(el.color)), 'Colore (cambia)'),
        dup,
        del,
        more,
      ]
    if (el.type === 'image') return [dup, quickBtn('el-front', 'Primo piano', '↑', 'In primo piano'), del, more]
    const bg = el.type === 'tape' ? (TAPE[el.color] ?? TAPE.masking!) : colorHex(el.fill)
    return [quickBtn('q-color', 'Colore', sw(bg), 'Colore (cambia)'), dup, del, more]
  }
  const sheetBox = () =>
    sheet === 'panel' ? panelSheet : sheet === 'nav' ? navSheet : sheet === 'layers' ? layersSheet : null
  let quickTimer: ReturnType<typeof setTimeout> | undefined
  // Shown in the compact modes when an element is selected and nothing moves: not while writing, dragging,
  // pinching, panning, the view gliding, a sheet being dragged, full or peeking.
  function syncQuick() {
    const f = sel ? findEl(sel) : null
    const busy =
      editing ||
      !!peekRow ||
      !!sheetDrag ||
      !!drag?.moved ||
      (gesture != null && !(gesture.kind === 'view' && !gesture.moved)) ||
      (sheet !== 'none' && sheetSize === 'full')
    if (!f || !selFrame || !compact() || busy) {
      quick.hidden = true
      return
    }
    // Mid-glide the frame is not where it lands: look again once the view has settled.
    if (spreadWrap.classList.contains('z-anim')) {
      quick.hidden = true
      clearTimeout(quickTimer)
      quickTimer = setTimeout(syncQuick, 260)
      return
    }
    const el = f.el
    const key = [
      el.id,
      el.type,
      el.type === 'box' ? el.fill : 'color' in el ? el.color : '',
      zine.ink,
      zine.paper,
    ].join('|')
    if (key !== quickKey) {
      quickKey = key
      quick.replaceChildren(...quickButtons(el))
    }
    quick.hidden = false
    const r = selBox()!,
      st = stage.getBoundingClientRect(),
      box = sheetBox()
    // Free area: under the top of the stage, above the open sheet (or the pager).
    const minY = st.top + 6,
      maxY = (box ? st.bottom - box.offsetHeight : st.bottom - 52) - 6
    const qw = quick.offsetWidth,
      qh = quick.offsetHeight
    if (r.bottom < minY || r.top > maxY || maxY - minY < qh) {
      quick.hidden = true
      return
    }
    // Above the frame; below it when there is no room; else over it, inside the free area.
    let y = r.top - QUICK_GAP - qh
    if (y < minY) y = r.bottom + QUICK_GAP + qh <= maxY ? r.bottom + QUICK_GAP : clamp(y, minY, maxY - qh)
    const x = Math.max(st.left + 2, Math.min(r.left + r.width / 2 - qw / 2, st.right - 2 - qw))
    quick.style.left = Math.round(x - st.left) + 'px'
    quick.style.top = Math.round(y - st.top) + 'px'
  }
  // Quick bar actions: each is one undo step.
  function quickSize(k: number) {
    const f = sel ? findEl(sel) : null
    if (f?.el.type !== 'text') return
    const el = f.el
    const v = r1(clamp(el.size * k, 1, 80))
    if (v !== el.size)
      change(() => {
        el.size = v
      })
  }
  const nextOf = (keys: readonly string[], v: string) => keys[(keys.indexOf(v) + 1) % keys.length]!
  function quickColor() {
    const f = sel ? findEl(sel) : null
    if (!f) return
    const el = f.el
    if (el.type === 'image') return
    change(() => {
      if (el.type === 'box') el.fill = nextOf(COLOR_KEYS, el.fill)
      else if (el.type === 'tape') el.color = nextOf(TAPE_KEYS, el.color)
      else {
        // Not the colour of the paper: the text would vanish.
        const paper = colorHex('paper').toLowerCase()
        let k = nextOf(COLOR_KEYS, el.color)
        for (let i = 0; i < COLOR_KEYS.length && colorHex(k).toLowerCase() === paper; i++) k = nextOf(COLOR_KEYS, k)
        el.color = k
      }
    })
  }

  // Calamita: thin pink lines over the page for what snapped.
  function showSnap(guides: readonly Guide[]) {
    const layer = selFrame?.parentElement
    if (!layer) return
    for (const g of layer.querySelectorAll('.z-snapline')) g.remove()
    for (const g of guides)
      layer.append(
        h('div', {
          class: `z-snapline ${g.axis}`,
          style: g.axis === 'x' ? { left: g.at + 'mm' } : { top: g.at + 'mm' },
        }),
      )
  }
  const snapOn = () => zine.snap !== false
  // The lines an element may snap to on page pi: page edges and centre, margin guides, the other elements.
  function snapTargets(pi: number, skip: string): Targets {
    const pageD = spreadEl.querySelector<HTMLElement>(`.page[data-pi="${pi}"]`)
    const others = [...(pageD?.querySelectorAll<HTMLElement>('.page-inner > .el') ?? [])].flatMap((n) => {
      const f = n.dataset.id !== skip && findEl(n.dataset.id ?? '')
      if (!f) return []
      const hh = 'h' in f.el ? f.el.h : n.offsetHeight / MM
      return [aabb({ x: f.el.x, y: f.el.y, w: f.el.w, h: hh }, f.el.rot || 0)]
    })
    return pageTargets(pageSizeOf(zine), pageBox(zine.margins, pi), others)
  }

  function renderPage(pi: number, { edit = false, creep = 0 } = {}) {
    const page = pageAt(pi)
    const d = h('div', { class: 'page' + (page.bg === 'ink' ? ' inverted' : ''), 'data-pi': pi })
    const inner = h('div', { class: 'page-inner' })
    const rnd = mulberry32(pi * 977 + 13)
    const tilt = zine.crooked ? (rnd() - 0.5) * 2.4 * zine.dirt : 0
    const off = zine.crooked ? (rnd() - 0.5) * 3 * zine.dirt : 0
    inner.style.transform = `translate(${(creep + off).toFixed(2)}mm, ${off.toFixed(2)}mm) rotate(${tilt.toFixed(2)}deg)`
    for (const el of [...page.els].sort((a, b) => (a.z || 0) - (b.z || 0))) inner.append(renderEl(el, edit))
    if (zine.pageNumbers && pi > 0 && pi < N() - 1)
      inner.append(h('div', { class: 'pnum ' + (pi % 2 ? 'l' : 'r') }, String(pi + 1)))
    d.append(
      inner,
      h('div', {
        class: 'grain',
        style: {
          backgroundImage: `${noise(pi)}, radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,.4) 100%)`,
        },
      }),
    )
    if (edit && zine.guides) {
      // Each edge is a thin drag strip with a knob in the middle (pagine dispari stanno a destra: dorso a
      // sinistra). The strip yields to elements under it, the knob only to the selected element.
      const edges: Edge[] = ['top', 'bottom', 'left', 'right']
      const g = h(
        'div',
        { class: 'guides' },
        edges.map((edge) =>
          h(
            'div',
            { class: `gh gh-${edge}`, 'data-edge': edge, title: `Margine ${SIDE_LABEL[sideOf(edge, pi)]}` },
            h('div', { class: 'gh-knob' }),
          ),
        ),
      )
      placeGuides(g, pi)
      d.append(g)
    }
    return d
  }
  function placeGuides(g: HTMLElement, pi: number) {
    const b = pageBox(zine.margins, pi)
    for (const k of ['top', 'bottom', 'left', 'right'] as const) g.style[k] = b[k] + 'mm'
  }
  // Live update of the guides on screen while a margin is dragged (every page shown, mirrored).
  function updateGuides() {
    for (const p of spreadEl.querySelectorAll<HTMLElement>('.page[data-pi]')) {
      const g = p.querySelector<HTMLElement>(':scope > .guides')
      if (g) placeGuides(g, +(p.dataset.pi ?? 0))
    }
  }

  // Zine colours as CSS variables on every root that holds pages (editor, print, PDF).
  function setVars() {
    for (const r of [root, printRoot, pdfRoot]) {
      r.dataset.kind = kindOf(zine)
      r.style.setProperty('--c-ink', zine.ink)
      r.style.setProperty('--paper', zine.paper)
      r.style.setProperty('--dirt', String(zine.dirt))
      for (const [k, v] of Object.entries(COLORS)) r.style.setProperty('--c-' + k, v)
    }
  }

  function renderSpreadInto(container: HTMLElement, i: number, edit: boolean) {
    container.innerHTML = ''
    for (const pi of spreads()[i]!)
      container.append(pi == null ? h('div', { class: 'slot' }) : renderPage(pi, { edit }))
  }

  const stageSize = () => ({ sw: (mode === 'phone' ? 1 : 2) * PW() * MM, sh: PH() * MM })
  // Where the spread sits at scale s with no pan (stage coordinates).
  function centerPos(s: number) {
    const { sw, sh } = stageSize()
    if (!compact())
      return { left: (stage.clientWidth - sw * s) / 2, top: Math.max(10, (stage.clientHeight - 40 - sh * s) / 2) }
    return { left: (stage.clientWidth - sw * s) / 2, top: Math.max(8, (stage.clientHeight - 52 - sh * s) / 2) }
  }
  function layoutStage() {
    if (disposed) return
    const { sw, sh } = stageSize()
    if (!compact()) {
      const W = stage.clientWidth - 60,
        H = stage.clientHeight - 70
      baseScale = scale = Math.max(0.1, Math.min(W / sw, H / sh))
      vz = 1
      vx = vy = 0
    } else {
      const W = stage.clientWidth - 24,
        H = stage.clientHeight - 64
      baseScale = Math.max(0.1, Math.min(W / sw, H / sh))
      scale = baseScale * vz
    }
    const pos = centerPos(scale)
    if (compact()) {
      // Keep at least 80px of the page on screen; at fit zoom the page stays centred horizontally.
      const m = 80,
        w = sw * scale,
        hh = sh * scale
      vx = vz === 1 ? 0 : clamp(vx, m - w - pos.left, stage.clientWidth - m - pos.left)
      vy = clamp(vy, m - hh - pos.top, stage.clientHeight - m - pos.top)
    }
    spreadEl.style.transform = `scale(${scale})`
    spreadEl.style.setProperty('--scale', String(scale))
    spreadWrap.style.width = sw * scale + 'px'
    spreadWrap.style.height = sh * scale + 'px'
    spreadWrap.style.left = pos.left + vx + 'px'
    spreadWrap.style.top = pos.top + vy + 'px'
    if (compact()) syncQuick()
  }
  function resetView() {
    vz = 1
    vx = vy = 0
  }
  // Programmatic view moves glide; finger-driven ones must not lag.
  function animateView() {
    spreadWrap.classList.add('z-anim')
    layoutStage()
    setTimeout(() => spreadWrap.classList.remove('z-anim'), 240)
  }
  // Pan the page so `r` (a screen rect) is clear of the open sheet and the stage edges.
  function ensureVisible(r: DOMRect | undefined) {
    if (!r || !compact()) return
    const st = stage.getBoundingClientRect()
    const box = sheetBox()
    const top = st.top + 8,
      bottom =
        (box ? st.bottom - box.offsetHeight : wordBar.hidden ? st.bottom - 48 : wordBar.getBoundingClientRect().top) - 8
    let d = 0
    if (r.bottom > bottom) d = bottom - r.bottom
    if (r.top + d < top) d = top - r.top
    if (!d) return
    vy += d
    animateView()
  }
  const selNode = () => (sel ? spreadEl.querySelector<HTMLElement>(`.el[data-id="${sel}"]`) : null)
  // Not writing (compact): the frame with its handles and room for the quick bar above it (T15).
  function ensureSelVisible() {
    if (editNode || !compact()) return ensureVisible((editNode ?? selNode())?.getBoundingClientRect())
    const r = selBox() ?? selNode()?.getBoundingClientRect()
    if (!r) return
    const room = (quick.offsetHeight || 50) + QUICK_GAP
    ensureVisible(new DOMRect(r.x, r.y - room, r.width, r.height + room))
  }

  function computeMode(): Mode {
    const w = window.innerWidth,
      hh = window.innerHeight
    const coarse = window.matchMedia('(pointer: coarse)').matches
    if (w < 640 || (coarse && hh < 520)) return 'phone'
    if (w < 1024 || (coarse && hh > w)) return 'tablet'
    return 'desktop'
  }
  function applyMode() {
    const m = computeMode()
    root.classList.toggle('z-touch', window.matchMedia('(pointer: coarse)').matches)
    if (m === mode && root.dataset.mode) return false
    mode = m
    root.dataset.mode = m
    root.classList.toggle('z-compact', m !== 'desktop')
    resetView()
    setSheet('none')
    return true
  }

  // Desktop: the root sits in <main> and fills the viewport below the dashboard header (zine.css reads
  // --zine-top). Compact: the root is fixed between the header and the bottom of the *visual* viewport, so the
  // iOS keyboard shrinks the editor instead of covering it.
  function layoutRoot() {
    if (disposed) return
    if (!compact()) {
      const top = root.getBoundingClientRect().top + window.scrollY
      root.style.setProperty('--zine-top', Math.max(0, Math.round(top)) + 'px')
      root.classList.remove('z-kb')
      return
    }
    const main = root.closest('main')
    const box = main?.parentElement ?? document.body
    const vv = window.visualViewport
    const vTop = vv?.offsetTop ?? 0,
      vH = vv?.height ?? window.innerHeight
    const kb = Math.max(0, Math.round(window.innerHeight - (vTop + vH)))
    if (kb < 80 && !editing && window.scrollY) window.scrollTo(0, 0)
    const br = box.getBoundingClientRect()
    const top = Math.max(main?.getBoundingClientRect().top ?? 0, vTop, 0)
    root.style.setProperty('--zine-top', Math.round(top) + 'px')
    root.style.setProperty('--zine-left', Math.max(0, Math.round(br.left)) + 'px')
    root.style.setProperty(
      '--zine-right',
      Math.max(0, Math.round(document.documentElement.clientWidth - br.right)) + 'px',
    )
    root.style.setProperty('--zine-kb', kb + 'px')
    root.classList.toggle('z-kb', kb >= 80)
  }

  /* ---------- sheets (compact modes) ---------- */
  function setSheet(s: typeof sheet, size: typeof sheetSize = 'half') {
    if (!compact()) s = 'none'
    const was = sheet
    sheet = s
    sheetSize = size
    root.dataset.sheet = s
    root.dataset.sheetSize = size
    if (s === 'none' && was !== 'none' && vz === 1 && !editing) {
      vy = 0
      animateView()
    }
    if (s !== 'none') requestAnimationFrame(() => ensureSelVisible())
    setAddMenu(false)
    setPeek(null)
    // The quick bar keeps clear of the sheet: again once its height has settled.
    syncQuick()
    clearTimeout(quickTimer)
    quickTimer = setTimeout(syncQuick, 260)
    // Thumbnails rendered while the sheet was hidden could not measure their curved texts.
    if (s === 'nav') requestAnimationFrame(() => layoutEffects(nav))
  }
  const toggleSheet = (s: 'panel' | 'nav' | 'layers') => setSheet(sheet === s ? 'none' : s, 'half')

  function pageLabel(pi: number) {
    return pi === 0 ? 'Copertina' : pi === N() - 1 ? 'Retro' : `Pagina ${pi + 1}`
  }
  function renderStage() {
    setVars()
    spreadEl.classList.add('edit')
    if (mode === 'phone') {
      selPage = clamp(selPage, 0, N() - 1)
      cur = Math.max(
        0,
        spreads().findIndex((s) => s.includes(selPage)),
      )
      spreadEl.replaceChildren(renderPage(selPage, { edit: true }))
    } else {
      renderSpreadInto(spreadEl, cur, true)
      const s = spreads()[cur]!
      if (s[0] !== selPage && s[1] !== selPage) selPage = s[1] ?? s[0]!
    }
    layoutStage()
    layoutEffects(spreadEl)
    syncSel()
    spreadLabelEl.textContent = `${spreadLabel(cur)} · ${cur + 1}/${spreads().length} · PagSu/PagGiù per sfogliare`
    pagerLabel.textContent =
      mode === 'phone'
        ? `${pageLabel(selPage)} · ${selPage + 1}/${N()}`
        : `${spreadLabel(cur)} · ${cur + 1}/${spreads().length}`
  }
  // Next/previous page (phone) or spread (wider): the swipe, the pager arrows and PagSu/PagGiù.
  function goPage(delta: number) {
    if (mode === 'phone') {
      const t = clamp(selPage + delta, 0, N() - 1)
      if (t === selPage) return false
      selPage = t
    } else {
      const t = clamp(cur + delta, 0, spreads().length - 1)
      if (t === cur) return false
      cur = t
    }
    sel = null
    resetView()
    if (sheet === 'panel') setSheet('none')
    render()
    return true
  }

  function renderNavSoon() {
    clearTimeout(navTimer)
    navTimer = setTimeout(renderNav, 250)
  }
  function renderNav() {
    if (disposed) return
    nav.innerHTML = ''
    renderNavHead()
    if (compact()) return renderNavSheet()
    nav.append(
      h('div', { class: 'nav-title' }, 'Pagine'),
      h(
        'div',
        { class: 'nav-pages' },
        !isMini() && h('button', { class: ui.btn, title: 'Togli 4 pagine', onclick: removePages }, '−4'),
        h('b', {}, `${N()} pag.`),
        !isMini() && h('button', { class: ui.btn, title: 'Aggiungi 4 pagine (un foglio A4)', onclick: addPages }, '+4'),
      ),
      h('div', { class: ui.hint, style: { marginBottom: '10px' } }, pagesHint()),
    )
    const tw = root.classList.contains('z-touch')
      ? 124
      : window.matchMedia('(max-width: 1100px) and (min-width: 761px)').matches
        ? 124
        : 170
    const s = tw / (2 * PW() * MM)
    spreads().forEach((_, i) => {
      const sp = h('div', { class: 'spread', style: { transform: `scale(${s})` } })
      sp.style.setProperty('--scale', String(s))
      renderSpreadInto(sp, i, false)
      nav.append(
        h(
          'div',
          {
            class: ui.thumb(i === cur),
            onclick: () => {
              cur = i
              sel = null
              render()
            },
          },
          h('div', { class: 'thumb-box', style: { width: tw + 'px', height: PH() * MM * s + 'px' } }, sp),
          h('div', { class: 'thumb-label' }, spreadLabel(i)),
        ),
      )
    })
    layoutEffects(nav)
  }
  const pagesHint = () =>
    isMini()
      ? 'Mini zine: 8 pagine su un foglio A4 · puoi cambiarne l’ordine'
      : `${N() / 4} fogli A4 · le pagine vanno a multipli di 4`
  function renderNavHead() {
    const mini = isMini()
    navHead.replaceChildren(
      h('span', { class: 'z-sheet-title' }, 'Pagine'),
      ...(mini ? [] : [h('button', { class: ui.btn, 'data-act': 'rm4', 'aria-label': 'Togli 4 pagine' }, '−4')]),
      h('b', { class: 'z-count' }, `${N()} pag.`),
      ...(mini ? [] : [h('button', { class: ui.btn, 'data-act': 'add4', 'aria-label': 'Aggiungi 4 pagine' }, '+4')]),
      h('button', { class: ui.icon, 'data-act': 'sheet-close', 'aria-label': 'Chiudi' }, '✕'),
    )
  }
  // Phone pages sheet: drag a thumbnail by its grip onto another to move that page there (touch-action: none
  // on the grip only, so the sheet still scrolls with a finger on the thumbnail).
  function dragReorder(grid: HTMLElement) {
    for (const grip of grid.querySelectorAll<HTMLElement>('.z-grip')) {
      const wrap = grip.parentElement!
      const from = +wrap.dataset.pi!
      let over = from
      let sx = 0,
        sy = 0
      grip.addEventListener('pointerdown', (e) => {
        e.preventDefault()
        grip.setPointerCapture(e.pointerId)
        sx = e.clientX
        sy = e.clientY
        wrap.classList.add('dragging')
      })
      grip.addEventListener('pointermove', (e) => {
        if (!wrap.classList.contains('dragging')) return
        wrap.style.transform = `translate(${e.clientX - sx}px, ${e.clientY - sy}px)`
        const under = document
          .elementsFromPoint(e.clientX, e.clientY)
          .find((n) => n !== wrap && !wrap.contains(n) && n.closest('.z-thumbwrap'))
        const t = under?.closest<HTMLElement>('.z-thumbwrap')
        over = t ? +t.dataset.pi! : from
        for (const w of grid.querySelectorAll<HTMLElement>('.z-thumbwrap'))
          w.classList.toggle('drop', +w.dataset.pi! === over && over !== from)
      })
      const end = (e: PointerEvent) => {
        if (!wrap.classList.contains('dragging')) return
        wrap.classList.remove('dragging')
        wrap.style.transform = ''
        for (const w of grid.querySelectorAll('.drop')) w.classList.remove('drop')
        if (e.type === 'pointerup' && over !== from) movePage(from, over)
      }
      grip.addEventListener('pointerup', end)
      grip.addEventListener('pointercancel', end)
    }
  }
  // Compact: a grid of thumbnails (single pages on the phone, spreads wider) plus reorder for the current page.
  function renderNavSheet() {
    const single = mode === 'phone'
    nav.append(
      h(
        'div',
        { class: 'row z-reorder' },
        h('span', {}, `${pageLabel(selPage)}:`),
        h('button', { class: ui.btn, 'data-act': 'pg-left', disabled: selPage === 0 }, '← Sposta'),
        h('button', { class: ui.btn, 'data-act': 'pg-right', disabled: selPage === N() - 1 }, 'Sposta →'),
      ),
    )
    const grid = h('div', { class: 'z-thumbs' + (single ? ' single' : '') })
    const tw = single ? 96 : 200
    const pick = (pi: number, i: number) => () => {
      if (single) selPage = pi
      else cur = i
      sel = null
      resetView()
      setSheet('none')
      render()
    }
    if (single)
      for (let pi = 0; pi < N(); pi++) {
        const s = tw / (PW() * MM)
        const sp = h('div', { class: 'spread', style: { transform: `scale(${s})` } }, renderPage(pi))
        sp.style.setProperty('--scale', String(s))
        grid.append(
          h(
            'div',
            { class: 'z-thumbwrap', 'data-pi': pi },
            h(
              'button',
              { class: ui.thumb(pi === selPage), onclick: pick(pi, 0) },
              h('div', { class: 'thumb-box', style: { width: tw + 'px', height: PH() * MM * s + 'px' } }, sp),
              h('div', { class: 'thumb-label' }, pi === 0 ? 'Copertina' : pi === N() - 1 ? 'Retro' : String(pi + 1)),
            ),
            h(
              'span',
              { class: 'z-grip', role: 'img', 'aria-label': 'Trascina per spostare la pagina', title: 'Trascina' },
              '⠿',
            ),
          ),
        )
      }
    else
      spreads().forEach((_, i) => {
        const s = tw / (2 * PW() * MM)
        const sp = h('div', { class: 'spread', style: { transform: `scale(${s})` } })
        sp.style.setProperty('--scale', String(s))
        renderSpreadInto(sp, i, false)
        grid.append(
          h(
            'button',
            { class: ui.thumb(i === cur), onclick: pick(0, i) },
            h('div', { class: 'thumb-box', style: { width: tw + 'px', height: PH() * MM * s + 'px' } }, sp),
            h('div', { class: 'thumb-label' }, spreadLabel(i)),
          ),
        )
      })
    if (single) dragReorder(grid)
    nav.append(grid, h('p', { class: ui.hint }, pagesHint()))
    layoutEffects(nav)
  }

  /* ---------- panel ---------- */
  const field = (label: string, ctrl: Node) =>
    h('label', { class: 'field' }, h('span', { class: ui.label }, label), ctrl)
  const range = (v: number, min: number, max: number, step: number, fn: (v: number) => void) =>
    h('input', {
      type: 'range',
      class: ui.range,
      min,
      max,
      step,
      value: v,
      oninput: (e: Event) => fn(+target(e).value),
    })
  const select = (v: string, opts: Record<string, string>, fn: (v: string) => void) =>
    h(
      'select',
      { class: ui.select, onchange: (e: Event) => fn(target<HTMLSelectElement>(e).value) },
      Object.entries(opts).map(([k, l]) => h('option', { value: k, selected: k === v }, l)),
    )
  const check = (label: string, v: boolean, fn: (v: boolean) => void) =>
    h(
      'label',
      { class: 'check' },
      h('input', { type: 'checkbox', class: ui.check, checked: v, onchange: (e: Event) => fn(target(e).checked) }),
      label,
    )
  const swatches = (v: string, keys: string[], fn: (v: string) => void) =>
    h(
      'div',
      { class: 'swatches' },
      keys.map((k) =>
        h('button', {
          class: ui.swatch(k === v),
          title: k,
          'aria-label': k,
          style: { background: k === 'ink' ? zine.ink : k === 'paper' ? zine.paper : COLORS[k] },
          onclick: () => fn(k),
        }),
      ),
    )

  /* ---------- Livelli (T13) ---------- */
  const LAYER_ICON = { text: 'T', image: '▣', tape: '▱', box: '■' } as const
  const layerName = (el: El) =>
    el.type === 'text'
      ? el.text.replace(/\s+/g, ' ').trim() || 'Testo vuoto'
      : { image: 'Immagine', tape: 'Nastro', box: 'Blocco' }[el.type]
  let layersOpen = true
  // Desktop side panel: a collapsible section at the top.
  function layersSection() {
    const n = pageAt(selPage).els.length
    const d = h(
      'details',
      { class: 'z-layers-sec', open: layersOpen },
      h('summary', { class: ui.heading }, `Livelli · ${pageLabel(selPage)} (${n})`),
      ...layersList(),
    )
    d.addEventListener('toggle', () => {
      layersOpen = d.open
    })
    return d
  }
  // Compact: the Livelli sheet.
  function renderLayers() {
    if (!compact()) return
    layersHead.replaceChildren(
      h('span', { class: 'z-sheet-title' }, `Livelli · ${pageLabel(selPage)}`),
      h('button', { class: ui.icon, 'data-act': 'sheet-close', 'aria-label': 'Chiudi' }, '✕'),
    )
    layersBody.replaceChildren(...layersList())
  }
  function selectLayer(id: string) {
    if (editing) (document.activeElement as HTMLElement | null)?.blur()
    sel = id
    renderStage()
    renderPanel()
    requestAnimationFrame(() => ensureSelVisible())
  }
  function layerStep(id: string, delta: number) {
    const els = pageAt(selPage).els
    const probe = structuredClone(els)
    if (moveLayer(probe, id, delta))
      change(() => {
        moveLayer(els, id, delta)
      })
  }
  function toggleLock(el: El) {
    change(() => {
      if (isLocked(el)) delete el.locked
      else el.locked = true
    })
  }
  function layersList(): Node[] {
    const top = layerOrder(pageAt(selPage).els)
    if (!top.length) return [h('p', { class: ui.hint }, 'Nessun elemento su questa pagina.')]
    const list = h(
      'ol',
      { class: 'z-layers', 'aria-label': `Livelli, ${pageLabel(selPage)}` },
      top.map((el, i) => {
        const locked = isLocked(el)
        return h(
          'li',
          { class: 'z-layer' + (el.id === sel ? ' on' : '') + (locked ? ' locked' : ''), 'data-id': el.id },
          h(
            'span',
            { class: 'z-lgrip', role: 'img', 'aria-label': 'Trascina per cambiare livello', title: 'Trascina' },
            '⠿',
          ),
          h(
            'button',
            { class: 'z-lpick', 'aria-pressed': String(el.id === sel), onclick: () => selectLayer(el.id) },
            h('span', { class: 'z-licon', 'aria-hidden': 'true' }, LAYER_ICON[el.type]),
            h('span', { class: 'z-lname' }, layerName(el)),
          ),
          h(
            'button',
            { class: ui.icon, 'aria-label': 'Su', title: 'Su', disabled: i === 0, onclick: () => layerStep(el.id, -1) },
            '↑',
          ),
          h(
            'button',
            {
              class: ui.icon,
              'aria-label': 'Giù',
              title: 'Giù',
              disabled: i === top.length - 1,
              onclick: () => layerStep(el.id, 1),
            },
            '↓',
          ),
          h(
            'button',
            {
              class: `${ui.icon} z-llock`,
              'aria-label': 'Blocca',
              'aria-pressed': String(locked),
              title: locked ? 'Bloccato: tocca per sbloccare' : 'Blocca',
              onclick: () => toggleLock(el),
            },
            locked ? '🔒' : '🔓',
          ),
        )
      }),
    )
    dragLayers(list)
    return [
      list,
      h('p', { class: ui.hint }, 'In alto = sopra. Un elemento bloccato si seleziona e si sposta solo da qui.'),
    ]
  }
  // Drag a row by its grip to another place in the list (pointer capture on the grip, so the sheet still
  // scrolls with a finger on the rest of the row).
  function dragLayers(list: HTMLElement) {
    for (const grip of list.querySelectorAll<HTMLElement>('.z-lgrip')) {
      const row = grip.parentElement!
      let sy = 0,
        to = -1
      const rows = () => [...list.querySelectorAll<HTMLElement>('.z-layer')]
      grip.addEventListener('pointerdown', (e) => {
        e.preventDefault()
        grip.setPointerCapture(e.pointerId)
        sy = e.clientY
        to = rows().indexOf(row)
        row.classList.add('dragging')
      })
      grip.addEventListener('pointermove', (e) => {
        if (!row.classList.contains('dragging')) return
        row.style.translate = `0 ${e.clientY - sy}px`
        const all = rows(),
          from = all.indexOf(row)
        // Target slot: how many other rows' middles the pointer is below.
        to = all.filter((r) => r !== row && e.clientY > r.getBoundingClientRect().top + r.offsetHeight / 2).length
        all.forEach((r, i) => {
          r.classList.toggle('drop-before', r !== row && to !== from && i === (to > from ? -1 : to))
          r.classList.toggle('drop-after', r !== row && to !== from && to > from && i === to)
        })
      })
      const end = (e: PointerEvent) => {
        if (!row.classList.contains('dragging')) return
        row.classList.remove('dragging')
        row.style.translate = ''
        for (const r of rows()) r.classList.remove('drop-before', 'drop-after')
        const id = row.dataset.id ?? ''
        const els = pageAt(selPage).els
        if (e.type === 'pointerup' && moveLayerTo(structuredClone(els), id, to))
          change(() => {
            moveLayerTo(els, id, to)
          })
      }
      grip.addEventListener('pointerup', end)
      grip.addEventListener('pointercancel', end)
    }
  }

  // Sheet header (compact): title, Scrivi / Duplica / Elimina, close (In primo piano is in Posizione and the
  // quick bar since T15, so the title fits an iPhone SE). Hidden on desktop.
  function renderPanelHead(found: { el: El; pi: number } | null | '' | undefined) {
    const close = h('button', { class: ui.icon, 'data-act': 'sheet-close', 'aria-label': 'Chiudi' }, '✕')
    if (!found) {
      panelHead.replaceChildren(h('span', { class: 'z-sheet-title' }, `Zine · ${pageLabel(selPage)}`), close)
      return
    }
    const name = { text: 'Testo', image: 'Immagine', tape: 'Nastro', box: 'Blocco' }[found.el.type]
    panelHead.replaceChildren(
      h('span', { class: 'z-sheet-title' }, name),
      ...(found.el.type === 'text' ? [h('button', { class: ui.btn, 'data-act': 'el-edit' }, 'Scrivi')] : []),
      h('button', { class: ui.btn, 'data-act': 'el-dup', 'aria-label': 'Duplica', title: 'Duplica' }, '⧉'),
      h('button', { class: ui.danger, 'data-act': 'el-del', 'aria-label': 'Elimina', title: 'Elimina' }, 'Elimina'),
      close,
    )
  }

  // Desktop: every section in one list, in order. Compact (T15): a tab row under the sheet head shows one
  // tab's sections at a time; the last tab is remembered per element type (and for the zine/page panel).
  function showSecs(kind: TabKind, secs: Sec[]) {
    if (!compact()) {
      panelTabs.replaceChildren()
      panel.append(...secs.flatMap((s) => s.nodes))
      return
    }
    const tabs = PANEL_TABS[kind]
    const t = tabOf(kind)
    const pick = (id: PanelTab) => {
      lastTab[kind] = id
      saveLastTab()
      renderPanel()
      panel.scrollTop = 0
      panelTabs.querySelector<HTMLElement>(`[data-tab="${id}"]`)?.focus()
    }
    panelTabs.replaceChildren(
      ...tabs.map((id) =>
        h(
          'button',
          {
            type: 'button',
            role: 'tab',
            id: `z-ptab-${id}`,
            class: ui.ptab(id === t),
            'aria-selected': String(id === t),
            'aria-controls': 'z-ptab-panel',
            tabindex: id === t ? 0 : -1,
            'data-tab': id,
            onclick: () => pick(id),
            onkeydown: (e: KeyboardEvent) => {
              const i = tabs.indexOf(id)
              const j = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: tabs.length - 1 }[e.key]
              if (j == null) return
              e.preventDefault()
              pick(tabs[(j + tabs.length) % tabs.length]!)
            },
          },
          TAB_LABEL[id],
        ),
      ),
    )
    panel.id = 'z-ptab-panel'
    panel.setAttribute('role', 'tabpanel')
    panel.setAttribute('aria-labelledby', `z-ptab-${t}`)
    const mine = secs.filter((s) => s.tab === t)
    panel.append(...[...mine.filter((s) => !s.last), ...mine.filter((s) => s.last)].flatMap((s) => s.nodes))
  }
  const tabOf = (kind: TabKind) => {
    const t = lastTab[kind]
    return t && PANEL_TABS[kind].includes(t) ? t : PANEL_TABS[kind][0]!
  }

  function renderPanel() {
    renderLayers()
    panel.innerHTML = ''
    panel.removeAttribute('role')
    panel.removeAttribute('aria-labelledby')
    panel.removeAttribute('id')
    const found = sel && findEl(sel)
    renderPanelHead(found)
    // Desktop: Livelli is a section at the top of the side panel; compact: its own sheet (bottom bar).
    if (!compact()) panel.append(layersSection())
    if (found) {
      showSecs(found.el.type, elementPanel(found.el, found.pi))
      return
    }

    const page = pageAt(selPage)
    const dirtLabel = h('span', { class: ui.label }, `Sporcizia fotocopia: ${Math.round(zine.dirt * 100)}%`)
    const zineSec: Node[] = [
      h('h3', { class: ui.heading }, 'Zine'),
      h(
        'p',
        { class: `z-kind ${ui.hint}`, style: { marginBottom: '8px' } },
        'Tipo: ',
        h('b', {}, KIND_LABEL[kindOf(zine)]),
        ' · si sceglie con Nuova',
      ),
      field(
        'Titolo',
        h('input', {
          type: 'text',
          class: ui.input,
          value: zine.title,
          oninput: (e: Event) => {
            zine.title = target(e).value
            save()
          },
        }),
      ),
      h(
        'button',
        {
          class: ui.toggle(isCleanWhite(zine)),
          type: 'button',
          'aria-pressed': String(isCleanWhite(zine)),
          onclick: () =>
            change(() => {
              zine.paper = WHITE_PAPER
              zine.dirt = 0
              zine.crooked = false
            }),
        },
        'Carta bianca pulita',
      ),
      h(
        'label',
        { class: 'field' },
        dirtLabel,
        range(zine.dirt, 0, 1, 0.05, (v) =>
          liveChange(() => {
            zine.dirt = v
            dirtLabel.textContent = `Sporcizia fotocopia: ${Math.round(v * 100)}%`
          }),
        ),
      ),
      check('copia storta (pagine leggermente ruotate)', zine.crooked, (v) =>
        change(() => {
          zine.crooked = v
        }),
      ),
      check('numeri di pagina', zine.pageNumbers, (v) =>
        change(() => {
          zine.pageNumbers = v
        }),
      ),
      check('guide margini (non stampate)', zine.guides, (v) =>
        change(() => {
          zine.guides = v
        }),
      ),
      check('Calamita: aggancia a bordi, centro, margini e altri elementi', snapOn(), (v) =>
        change(() => {
          zine.snap = v
        }),
      ),
      h(
        'div',
        { class: 'z-margins' },
        (
          [
            ['top', 'Alto mm'],
            ['bottom', 'Basso mm'],
            ['outer', 'Esterno mm'],
            ['spine', 'Dorso mm'],
          ] as const
        ).map(([side, label]) =>
          field(
            label,
            h('input', {
              type: 'number',
              class: ui.input,
              inputmode: 'decimal',
              min: 0,
              max: marginLimits(pageSizeOf(zine)).maxMargin,
              step: 0.5,
              value: zine.margins[side],
              'data-margin': side,
              onchange: (e: Event) => {
                const v = parseFloat(target(e).value.replace(',', '.'))
                if (isNaN(v)) return render()
                change(() => {
                  zine.margins = setMargin(zine.margins, side, v, zine.linkMargins, pageSizeOf(zine))
                })
              },
            }),
          ),
        ),
      ),
      check('collega alto, basso ed esterno', zine.linkMargins, (v) =>
        change(() => {
          zine.linkMargins = v
        }),
      ),
      field(
        'Colore carta (anteprima)',
        h('input', {
          type: 'color',
          class: ui.color,
          value: zine.paper,
          onchange: (e: Event) =>
            change(() => {
              zine.paper = target(e).value
            }),
        }),
      ),
      field(
        'Colore inchiostro',
        h('input', {
          type: 'color',
          class: ui.color,
          value: zine.ink,
          onchange: (e: Event) =>
            change(() => {
              zine.ink = target(e).value
            }),
        }),
      ),
    ]
    const pageSec: Node[] = [
      h('h3', { class: ui.heading }, `Pagina ${selPage + 1}`),
      h(
        'div',
        { class: 'row' },
        h(
          'button',
          {
            class: ui.toggle(page.bg !== 'ink'),
            onclick: () =>
              change(() => {
                page.bg = 'paper'
              }),
          },
          'Carta',
        ),
        h(
          'button',
          {
            class: ui.toggle(page.bg === 'ink'),
            onclick: () =>
              change(() => {
                page.bg = 'ink'
              }),
          },
          'Nera',
        ),
      ),
      h(
        'div',
        { class: 'row' },
        h(
          'button',
          { class: ui.btn, title: 'Scambia con la pagina precedente', onclick: () => swapPage(selPage, -1) },
          '← Sposta',
        ),
        h(
          'button',
          { class: ui.btn, title: 'Scambia con la pagina successiva', onclick: () => swapPage(selPage, 1) },
          'Sposta →',
        ),
        h(
          'button',
          {
            class: ui.btn,
            onclick: () => {
              if (confirm('Svuotare la pagina?'))
                change(() => {
                  page.els = []
                })
            },
          },
          'Svuota',
        ),
        compact() && h('button', { class: ui.btn, 'data-act': 'layers-open' }, 'Livelli'),
      ),
      ...(compact()
        ? [
            h(
              'p',
              { class: ui.hint },
              'Tocca un elemento per selezionarlo, poi trascinalo; tocca di nuovo lo stesso punto per prendere quello sotto. Doppio tocco su un testo per scriverlo. Con due dita su un elemento selezionato lo scali e lo ruoti. Altrove: scorri per sfogliare, pizzica per ingrandire. Trascina le guide azzurre per spostare i margini. Livelli: ordine, selezione e blocco.',
            ),
          ]
        : [
            h(
              'p',
              { class: ui.hint },
              'Clicca una pagina per selezionarla. Trascina immagini dal computer direttamente sulla pagina, oppure incollale (Ctrl/Cmd+V). Trascina le guide azzurre per spostare i margini.',
            ),
            h(
              'p',
              { class: ui.hint },
              'Scorciatoie: Canc elimina · frecce spostano (Shift = 5mm) · Cmd/Ctrl+D duplica · Shift mentre ridimensioni un testo = scala il font · Shift mentre ruoti = scatti di 15° · Alt mentre trascini = senza calamita.',
            ),
          ]),
    ]
    showSecs('none', [
      { tab: 'zine', nodes: zineSec },
      { tab: 'pagina', nodes: pageSec },
    ])
  }

  // Per-word style (T11c): the controls are the bar shown while writing in the text; here the how-to and a reset.
  function wordStylePanel(el: TextEl): Node[] {
    return [
      h('h3', { class: ui.heading }, 'Stile parole'),
      h(
        'p',
        { class: ui.hint },
        'Doppio tocco sul testo per scrivere, seleziona una o più parole (o metti il cursore in una parola) e usa la barra in basso: grassetto, sottolineato, grandezza, colore, font.' +
          (el.font === 'ransom' ? ' Con la lettera anonima ogni lettera tiene il suo font a caso.' : ''),
      ),
      h(
        'div',
        { class: 'row' },
        h('button', { class: ui.btn, 'data-act': 'el-edit' }, 'Scrivi'),
        el.runs
          ? h(
              'button',
              {
                class: ui.btn,
                onclick: () =>
                  change(() => {
                    setRuns(el, [{ text: el.text }])
                  }),
              },
              'Togli stili parole',
            )
          : null,
      ),
    ]
  }

  // Spacing and lines (textStyle.ts): sliders are live, toggles re-render the panel to show their options.
  function textStylePanel(el: TextEl): Node[] {
    const out: Node[] = [
      h('h3', { class: ui.heading }, 'Spaziatura e linee'),
      field(
        'Spaziatura lettere',
        range(el.tracking ?? 0, -0.1, 0.6, 0.01, (v) =>
          liveChange(() => {
            if (v) el.tracking = v
            else delete el.tracking
          }),
        ),
      ),
      field(
        'Interlinea',
        range(el.leading ?? fontLeading(el.font), 0.6, 2.5, 0.05, (v) =>
          liveChange(() => {
            el.leading = v
          }),
        ),
      ),
      check('Tutto maiuscolo', !!el.upper, (v) =>
        change(() => {
          if (v) el.upper = true
          else delete el.upper
        }),
      ),
      check('Contorno', !!el.outline, (v) =>
        change(() => {
          if (v) el.outline = el.color === 'ink' ? 'paper' : 'ink'
          else delete el.outline
        }),
      ),
    ]
    if (el.outline)
      out.push(
        field(
          'Colore contorno',
          swatches(el.outline, COLOR_KEYS, (v) =>
            change(() => {
              el.outline = v
            }),
          ),
        ),
        field(
          'Spessore contorno',
          range(el.outlineW ?? DEFAULT_OUTLINE_W, 0.01, 0.2, 0.01, (v) =>
            liveChange(() => {
              el.outlineW = v
            }),
          ),
        ),
      )
    out.push(
      field(
        'Ombra',
        select(el.shadow ?? 'none', SHADOWS, (v) =>
          change(() => {
            if (v === 'none') delete el.shadow
            else el.shadow = v as ShadowKind
          }),
        ),
      ),
    )
    if (el.shadow && el.shadow !== 'none')
      out.push(
        field(
          'Colore ombra',
          swatches(el.shadowColor ?? 'ink', COLOR_KEYS, (v) =>
            change(() => {
              el.shadowColor = v
            }),
          ),
        ),
      )
    if (hasTextStyle(el))
      out.push(
        h(
          'div',
          { class: 'row' },
          h('button', { class: ui.btn, onclick: () => change(() => clearTextStyle(el)) }, 'Stile normale'),
        ),
      )
    return out
  }

  // Deform (deform.ts): the toggle swaps the resize handle for the stretch/skew ones; sliders are live.
  function deformPanel(el: TextEl): Node[] {
    const { sx, sy, skew } = deformOf(el)
    return [
      h('h3', { class: ui.heading }, 'Deforma'),
      check('Maniglie per deformare', deformOn, (v) => {
        deformOn = v
        renderStage()
      }),
      field(
        'Larghezza',
        range(sx, SCALE_MIN, SCALE_MAX, 0.05, (v) =>
          liveChange(() => {
            setScale(el, 'x', v)
          }),
        ),
      ),
      field(
        'Altezza',
        range(sy, SCALE_MIN, SCALE_MAX, 0.05, (v) =>
          liveChange(() => {
            setScale(el, 'y', v)
          }),
        ),
      ),
      field(
        'Inclinazione',
        range(skew, -SKEW_MAX, SKEW_MAX, 1, (v) =>
          liveChange(() => {
            setSkew(el, v)
          }),
        ),
      ),
      h(
        'div',
        { class: 'row' },
        h('button', { class: ui.btn, onclick: () => hasDeform(el) && change(() => clearDeform(el)) }, 'Forma normale'),
      ),
    ]
  }

  // Effects (effects.ts): curve and vertical exclude each other (the vertical toggle hides the curve slider);
  // sliders are live.
  function effectsPanel(el: TextEl): Node[] {
    const fx = effectsOf(el)
    const out: Node[] = [h('h3', { class: ui.heading }, 'Effetti')]
    if (fx.vertical)
      out.push(h('p', { class: ui.hint }, 'La curva non va col testo verticale: togli “Testo verticale” per curvare.'))
    else
      out.push(
        field(
          'Curva',
          range(fx.curve, -CURVE_MAX, CURVE_MAX, 5, (v) =>
            liveChange(() => {
              setCurve(el, v)
            }),
          ),
        ),
      )
    out.push(
      check('Testo verticale', fx.vertical, (v) =>
        change(() => {
          setVertical(el, v)
        }),
      ),
      field(
        'Fotocopia sbavata',
        range(fx.smudge, 0, 1, 0.05, (v) =>
          liveChange(() => {
            setSmudge(el, v)
          }),
        ),
      ),
    )
    if (hasEffects(el))
      out.push(
        h(
          'div',
          { class: 'row' },
          h('button', { class: ui.btn, onclick: () => change(() => clearEffects(el)) }, 'Nessun effetto'),
        ),
      )
    return out
  }

  // The element's sections, in the desktop order, each tagged with its compact tab (null = desktop only).
  function elementPanel(el: El, pi: number): Sec[] {
    const out: Sec[] = []
    const add = (tab: PanelTab | null, ...nodes: Node[]) => out.push({ tab, nodes })
    const addLast = (tab: PanelTab, ...nodes: Node[]) => out.push({ tab, nodes, last: true })
    add(
      null,
      h(
        'h3',
        { class: ui.heading },
        { text: 'Testo', image: 'Immagine', tape: 'Nastro', box: 'Blocco' }[el.type] + ` · pag. ${pi + 1}`,
      ),
    )
    if (el.type === 'text') {
      addLast(
        'testo',
        field(
          'Testo',
          h('textarea', {
            class: ui.textarea,
            value: el.text,
            oninput: (e: Event) =>
              liveChange(() => {
                // Keeps the per-word styles of the parts not retyped (runs.ts replaceText).
                setRuns(el, replaceText(runsOf(el), target<HTMLTextAreaElement>(e).value))
              }),
          }),
        ),
      )
      add(
        'stile',
        field(
          'Font',
          select(el.font, FONTS, (v) =>
            change(() => {
              el.font = v
            }),
          ),
        ),
        field(
          'Dimensione',
          range(el.size, 2, 40, 0.2, (v) =>
            liveChange(() => {
              el.size = v
            }),
          ),
        ),
        field(
          'Colore',
          swatches(el.color, COLOR_KEYS, (v) =>
            change(() => {
              el.color = v
            }),
          ),
        ),
      )
      if (el.font === 'ransom')
        add(
          'stile',
          h(
            'div',
            { class: 'row' },
            h(
              'button',
              {
                class: ui.btn,
                onclick: () =>
                  change(() => {
                    el.seed = seed()
                  }),
              },
              '🎲 Rimescola lettere',
            ),
          ),
        )
      else
        add(
          'stile',
          field(
            'Sfondo',
            select(el.bg, { none: 'Nessuno', strips: 'Strisce ritagliate', block: 'Blocco pieno' }, (v) =>
              change(() => {
                el.bg = v
              }),
            ),
          ),
          h(
            'div',
            { class: 'row' },
            (['left', 'center', 'right', 'justify'] as const).map((a) =>
              h(
                'button',
                {
                  class: ui.toggle(el.align === a),
                  'aria-label': a,
                  onclick: () =>
                    change(() => {
                      el.align = a
                    }),
                },
                { left: '⇤', center: '↔', right: '⇥', justify: '☰' }[a],
              ),
            ),
          ),
        )
      add('stile', ...wordStylePanel(el))
      add('testo', ...textStylePanel(el), ...deformPanel(el))
      add('effetti', ...effectsPanel(el))
    } else if (el.type === 'image') {
      const reprocess = async (fn: () => void) => {
        pushHistory()
        fn()
        await processImage(el)
        save()
        render()
      }
      let ctTimer: ReturnType<typeof setTimeout> | undefined
      let ctSnap: ZineDoc | null = null
      // While the slider is dragged the element and the page update but the panel stays (so the sheet's peek
      // row survives); the full render comes on `change`, with one undo step for the whole drag.
      const setContrast = async (v: number, full: boolean) => {
        el.contrast = v
        await processImage(el)
        save()
        if (full) render()
        else {
          renderStage()
          renderNavSoon()
        }
      }
      const contrast = range(el.contrast, -80, 150, 5, (v) => {
        ctSnap ??= structuredClone(zine)
        clearTimeout(ctTimer)
        ctTimer = setTimeout(() => void setContrast(v, false), 150)
      })
      contrast.addEventListener('change', () => {
        clearTimeout(ctTimer)
        if (ctSnap) pushHistory(ctSnap)
        ctSnap = null
        void setContrast(+contrast.value, true)
      })
      add(
        'effetti',
        field(
          'Effetto',
          select(el.mode, IMG_MODES, (v) => {
            void reprocess(() => {
              el.mode = v
            })
          }),
        ),
        field('Contrasto', contrast),
        field(
          'Inchiostro',
          swatches(
            el.tint,
            COLOR_KEYS.filter((k) => k !== 'paper'),
            (v) => {
              void reprocess(() => {
                el.tint = v
              })
            },
          ),
        ),
        check('inverti', el.invert, (v) => {
          void reprocess(() => {
            el.invert = v
          })
        }),
        check('il bianco diventa trasparente (multiply)', el.multiply, (v) =>
          change(() => {
            el.multiply = v
          }),
        ),
      )
      add(
        'pos',
        h(
          'div',
          { class: 'row' },
          h(
            'button',
            {
              class: ui.btn,
              title: 'Tutta la foto visibile, dentro i margini',
              onclick: () => change(() => fitImage(el, pi, 'contain')),
            },
            'Adatta',
          ),
          h(
            'button',
            {
              class: ui.btn,
              title: 'Riempie la pagina fino al bordo (al vivo)',
              onclick: () => change(() => fitImage(el, pi, 'cover')),
            },
            'Riempi al vivo',
          ),
        ),
      )
    } else if (el.type === 'tape') {
      add(
        'stile',
        field(
          'Tipo',
          select(el.color, { masking: 'Carta', clear: 'Trasparente', pink: 'Rosa', black: 'Nero (isolante)' }, (v) =>
            change(() => {
              el.color = v
            }),
          ),
        ),
      )
    } else {
      add(
        'stile',
        field(
          'Colore',
          swatches(el.fill, COLOR_KEYS, (v) =>
            change(() => {
              el.fill = v
            }),
          ),
        ),
        field(
          'Opacità',
          range(el.opacity, 0.1, 1, 0.05, (v) =>
            liveChange(() => {
              el.opacity = v
            }),
          ),
        ),
      )
    }
    const nums = el as unknown as Record<string, number>
    const keys: [string, string][] = [
      ['x', 'X'],
      ['y', 'Y'],
      ['w', 'L'],
      ...(el.type === 'text' ? [] : ([['h', 'A']] as [string, string][])),
      ['rot', '°'],
    ]
    add(
      'pos',
      h('h3', { class: ui.heading }, 'Posizione'),
      h(
        'div',
        { class: 'z-pos' },
        ...keys.map(([k, l]) =>
          field(
            l,
            h('input', {
              type: 'number',
              class: ui.input,
              step: k === 'rot' ? 1 : 0.5,
              value: nums[k] || 0,
              onchange: (e: Event) =>
                change(() => {
                  const v = +target(e).value
                  if (el.type === 'image' && k === 'w') el.h = r1((v * el.h) / el.w)
                  if (el.type === 'image' && k === 'h') el.w = r1((v * el.w) / el.h)
                  nums[k] = v
                }),
            }),
          ),
        ),
      ),
      h(
        'div',
        { class: 'row' },
        h(
          'button',
          {
            class: ui.btn,
            onclick: () =>
              change(() => {
                el.z = nextZ(pi)
              }),
          },
          'In primo piano',
        ),
        h(
          'button',
          {
            class: ui.btn,
            onclick: () =>
              change(() => {
                const els = pageAt(pi).els
                els.forEach((e) => {
                  e.z = (e.z || 0) + 1
                })
                el.z = 0
              }),
          },
          'Sullo sfondo',
        ),
        compact() && h('button', { class: ui.btn, 'data-act': 'layers-open' }, 'Livelli'),
        h(
          'button',
          { class: ui.toggle(isLocked(el)), 'aria-pressed': String(isLocked(el)), onclick: () => toggleLock(el) },
          isLocked(el) ? '🔒 Bloccato' : 'Blocca',
        ),
      ),
      h(
        'div',
        { class: 'row' },
        h('button', { class: ui.btn, onclick: duplicate }, 'Duplica'),
        h('button', { class: ui.btn, onclick: () => moveToOtherPage(el, pi) }, 'Sposta su altra pag.'),
        h('button', { class: ui.danger, onclick: removeSel }, 'Elimina'),
      ),
    )
    return out
  }

  function render() {
    if (disposed) return
    renderStage()
    renderPanel()
    renderNavSoon()
  }

  /* ---------- actions ---------- */
  function addEl(type: 'text' | 'tape' | 'box') {
    const pi = selPage,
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
      sel = el.id
    })
    // Compact (T15): the new element with its quick bar, clear of an open sheet.
    if (compact()) requestAnimationFrame(() => ensureSelVisible())
  }
  function removeSel() {
    const f = sel && findEl(sel)
    if (!f) return
    change(() => {
      pageAt(f.pi).els = pageAt(f.pi).els.filter((e) => e.id !== sel)
      sel = null
    })
    if (sheet === 'panel') setSheet('none')
  }
  function duplicate() {
    const f = sel && findEl(sel)
    if (!f) return
    const o = r1(5 * pk())
    const c: El = { ...structuredClone(f.el), id: uid(), x: f.el.x + o, y: f.el.y + o, z: nextZ(f.pi) }
    change(() => {
      pageAt(f.pi).els.push(c)
      sel = c.id
    })
  }
  function moveToOtherPage(el: El, pi: number) {
    const to = prompt(`Sposta su quale pagina? (1–${N()})`, String(pi + 1 === N() ? 1 : pi + 2))
    const t = parseInt(to ?? '', 10) - 1
    if (isNaN(t) || t < 0 || t >= N() || t === pi) return
    change(() => {
      pageAt(pi).els = pageAt(pi).els.filter((e) => e.id !== el.id)
      el.z = nextZ(t)
      pageAt(t).els.push(el)
      cur = spreads().findIndex((s) => s.includes(t))
      selPage = t
    })
  }
  function fitImage(el: ImageEl, pi: number, how: 'contain' | 'cover') {
    const ar = el.h / el.w
    const m = how === 'contain' ? pageBox(zine.margins, pi) : { top: 0, bottom: 0, left: 0, right: 0 }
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
  function swapPage(pi: number, dir: number) {
    const t = pi + dir
    if (t < 0 || t >= N()) return
    change(() => {
      ;[zine.pages[pi], zine.pages[t]] = [pageAt(t), pageAt(pi)]
      selPage = t
      cur = spreads().findIndex((s) => s.includes(t))
    })
  }
  // Takes page `from` out and puts it at index `to` (the pages in between shift by one).
  function movePage(from: number, to: number) {
    if (from === to || from < 0 || to < 0 || from >= N() || to >= N()) return
    change(() => {
      const [moved] = zine.pages.splice(from, 1)
      zine.pages.splice(to, 0, moved!)
      selPage = to
      cur = spreads().findIndex((sp) => sp.includes(to))
    })
  }
  function addPages() {
    if (isMini()) return
    change(() => {
      zine.pages.splice(N() - 1, 0, ...Array.from({ length: 4 }, (): Page => ({ bg: 'paper', els: [] })))
    })
  }
  function removePages() {
    if (isMini() || N() <= 4) return
    const doomed = zine.pages.slice(N() - 5, N() - 1)
    if (doomed.some((p) => p.els.length) && !confirm(`Le pagine ${N() - 4}–${N() - 1} non sono vuote. Eliminarle?`))
      return
    change(() => {
      zine.pages.splice(N() - 5, 4)
      sel = null
      cur = clamp(cur, 0, spreads().length - 1)
    })
  }
  function downloadBlob(name: string, blob: Blob) {
    const url = URL.createObjectURL(blob)
    const a = h('a', { href: url, download: name })
    document.body.append(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
  }

  /* ---------- print / imposition ---------- */
  // Builds the imposed sheets into `into`; returns the sheet size in mm. Used by print and by the PDF.
  function buildSheets(opt: PrintOptions, into: HTMLElement) {
    into.innerHTML = ''
    into.classList.toggle('no-paper', !opt.paper)
    setVars()
    if (isMini()) {
      // One A4 landscape sheet: 4 x 2 cells, the top row turned (imposition.ts); marks = folds + the cut.
      const { w: cw, h: ch } = pageSizeOf(zine)
      const sheet = h(
        'div',
        { class: 'sheet mini' },
        miniImposition().map((c) =>
          h(
            'div',
            {
              class: 'cell' + (c.rotated ? ' turned' : ''),
              style: { left: c.col * cw + 'mm', top: c.row * ch + 'mm' },
            },
            renderPage(c.page),
          ),
        ),
      )
      if (opt.marks)
        sheet.append(
          ...[1, 2, 3].map((c) => h('div', { class: 'mfold v', style: { left: c * cw + 'mm' } })),
          h('div', { class: 'mfold h', style: { left: '0', width: cw + 'mm' } }),
          h('div', { class: 'mfold h', style: { left: 3 * cw + 'mm', width: cw + 'mm' } }),
          h('div', { class: 'mcut', style: { left: cw + 'mm', width: 2 * cw + 'mm' } }, h('span', {}, '✂')),
        )
      into.append(sheet)
      return { w: 297, h: 210 }
    }
    if (opt.mode === 'single') {
      for (let pi = 0; pi < N(); pi++) into.append(h('div', { class: 'sheet a5' }, renderPage(pi)))
      return { w: 148, h: 210 }
    }
    for (const s of selectSides(N(), opt.sides)) {
      const shift = s.i * opt.creep // fogli interni: contenuto verso il dorso
      const sheet = h(
        'div',
        { class: 'sheet' },
        renderPage(s.pages[0], { creep: shift }),
        renderPage(s.pages[1], { creep: -shift }),
      )
      if (opt.marks) sheet.append(h('div', { class: 'fold t' }), h('div', { class: 'fold b' }))
      into.append(sheet)
    }
    return { w: 297, h: 210 }
  }
  async function sheetsReady(into: HTMLElement) {
    await Promise.all(FONT_FACES.map((f) => document.fonts.load(f).catch(() => [])))
    await document.fonts.ready
    await Promise.all([...into.querySelectorAll('img')].map((i) => i.decode().catch(() => {})))
  }
  function printInfo() {
    const f = printForm.elements
    const mode = (f.namedItem('mode') as HTMLSelectElement).value,
      n = N(),
      mini = isMini(),
      touch = isTouchDevice(),
      pdfBtn = touch ? 'Crea PDF' : 'Scarica PDF'
    q('.z-format').style.display = mini ? 'none' : ''
    q('.booklet-only').style.display = !mini && mode === 'booklet' ? '' : 'none'
    q('.z-marks').style.display = mini || mode === 'booklet' ? '' : 'none'
    q('.z-marks-label').textContent = mini ? 'segni di piega e di taglio' : 'segni di piega'
    q('.z-dpi-warn').hidden = !(touch && (f.namedItem('dpi') as HTMLSelectElement).value === '300')
    q('.z-sum').innerHTML = mini
      ? 'Mini zine: 8 pagine su <b>1 foglio A4</b>, solo fronte.'
      : mode === 'booklet'
        ? `${n} pagine → <b>${n / 4} fogli A4</b> fronte/retro.`
        : `${n} pagine A5 singole, in ordine.`
    // iPhone/iPad (T16): the only path is the PDF, then the iOS share sheet (Stampa, Salva su File, AirDrop).
    const phoneHow = !touch
      ? ''
      : `<b>Da iPhone/iPad</b>: ${pdfBtn} → <b>Stampa o salva…</b> → Stampa. ` +
        (mini
          ? 'Solo fronte, carta <b>A4</b>.'
          : mode === 'booklet'
            ? 'Attiva <b>Fronte/retro</b> (lato corto) se la stampante lo offre; altrimenti scegli Lati = <b>Solo fronti</b>, stampa, rimetti i fogli nel cassetto e crea il PDF con <b>Solo retri</b>.'
            : 'Oppure Salva su File / AirDrop per mandarlo in copisteria.') +
        '<br>Il PDF ha già la misura giusta: AirPrint lo stampa al 100%.<br><br>'
    q('.z-info').innerHTML =
      phoneHow +
      (mini
        ? `Stampa: <b>solo fronte</b>, <b>orizzontale</b>, scala <b>100%</b>, margini <b>nessuno</b>.<br>1. Piega in 8 (a metà per il lungo, poi due volte per il corto) e riapri.<br>2. Piega a metà per il corto e taglia dalla piega lungo la linea ✂ (fino all’incrocio).<br>3. Riapri, piega per il lungo con la stampa fuori, spingi i lati verso il centro.<br>4. Chiudi a libretto con la copertina (pagina 1) davanti.<br><b>${pdfBtn}</b> fa il foglio già impaginato (A4 orizzontale).`
        : mode === 'booklet'
          ? `Stampa: <b>orizzontale</b>, margini <b>nessuno</b>, scala <b>100%</b>, fronte-retro <b>lato corto</b>.<br>Piega a metà, impila i fogli uno dentro l'altro, spilla sul dorso (2 punti).<br><b>${pdfBtn}</b> fa un file già impaginato (A4 orizzontale) da stampare dove vuoi.`
          : `Già ruotate e numerate. Perfetto da mandare in copisteria per spirale o brossura: chiedi “imposizione libretto” se vogliono farla loro.`)
  }
  function readPrintForm(): PrintOptions {
    const f = printForm.elements
    const val = (n: string) => (f.namedItem(n) as HTMLInputElement).value
    const chk = (n: string) => (f.namedItem(n) as HTMLInputElement).checked
    return {
      mode: val('mode') === 'single' ? 'single' : 'booklet',
      sides: val('sides') as PrintOptions['sides'],
      creep: +val('creep') || 0,
      marks: chk('marks'),
      paper: chk('paper'),
      dpi: [200, 250, 300].includes(+val('dpi')) ? +val('dpi') : PDF_DPI,
    }
  }
  function openPrint() {
    if (pdfBusy || printDlg.open) return
    const f = printForm.elements
    const p = zine.print
    ;(f.namedItem('mode') as HTMLSelectElement).value = p.mode
    ;(f.namedItem('sides') as HTMLSelectElement).value = p.sides
    ;(f.namedItem('creep') as HTMLInputElement).value = String(p.creep)
    ;(f.namedItem('marks') as HTMLInputElement).checked = p.marks
    ;(f.namedItem('paper') as HTMLInputElement).checked = p.paper
    const touch = isTouchDevice()
    ;(f.namedItem('dpi') as HTMLSelectElement).value = String(p.dpi ?? (touch ? TOUCH_PDF_DPI : PDF_DPI))
    // iPhone/iPad (T16): no window.print() (unreliable in a home-screen app, AirPrint may scale); one path
    // through the PDF. The how-to is folded on a phone sheet, open on desktop.
    q('.z-print-ok').hidden = touch
    q('.z-pdf-btn').textContent = touch ? 'Crea PDF' : 'Scarica PDF'
    q<HTMLDetailsElement>('.z-how').open = !compact()
    printForm.oninput = printInfo
    printInfo()
    printDlg.returnValue = ''
    printDlg.showModal()
    // Not the Formato select: no focus ring (or picker) jumping up on a phone.
    q<HTMLElement>('#z-print-title').focus()
  }
  async function onPrintClose() {
    const action = printDlg.returnValue
    if (action !== 'ok' && action !== 'pdf') return
    zine.print = readPrintForm()
    flushSave()
    if (action === 'pdf') return makePdf(zine.print)
    buildSheets(zine.print, printRoot)
    pageStyle.textContent =
      zine.print.mode === 'single' && !isMini()
        ? '@page { size: 148mm 210mm; margin: 0; }'
        : '@page { size: 297mm 210mm; margin: 0; }'
    await sheetsReady(printRoot)
    if (disposed) return
    // The print root is display:none on screen: lay it out off-screen for a moment to bend curved texts.
    printRoot.classList.add('measure')
    layoutEffects(printRoot)
    printRoot.classList.remove('measure')
    const prev = document.title
    document.title = slug(zine.title)
    window.print()
    document.title = prev
  }

  /* ---------- Scarica PDF ---------- */
  const progMsg = progDlg.querySelector('.z-progress-msg')!
  const progBar = progDlg.querySelector('progress')!
  const progActions = progDlg.querySelector('.dlg-actions')!
  let cancelPdf = false
  function progress(msg: string, value: number | null, actions: HTMLElement[] = []) {
    progMsg.textContent = msg
    if (value == null) progBar.removeAttribute('value')
    else progBar.value = value
    progBar.style.display = value === 1 && actions.length ? 'none' : ''
    progActions.replaceChildren(...actions)
    if (!progDlg.open) progDlg.showModal()
  }
  const closeBtn = (label = 'Chiudi') =>
    h('button', { class: ui.btn, type: 'button', onclick: () => progDlg.close() }, label)

  async function makePdf(opt: PrintOptions) {
    if (pdfBusy) return
    pdfBusy = true
    cancelPdf = false
    const cancel = h(
      'button',
      {
        class: ui.btn,
        type: 'button',
        onclick: () => {
          cancelPdf = true
        },
      },
      'Annulla',
    )
    try {
      progress('Preparo i fogli…', null, [cancel])
      const size = buildSheets(opt, pdfRoot)
      pdfRoot.classList.add('on')
      const [{ renderSheetsToPdf }] = await Promise.all([import('./pdf'), sheetsReady(pdfRoot)])
      layoutEffects(pdfRoot)
      const sheets = [...pdfRoot.querySelectorAll<HTMLElement>('.sheet')]
      let lowered = 0
      const blob = await renderSheetsToPdf(sheets, {
        widthMm: size.w,
        heightMm: size.h,
        dpi: opt.dpi ?? PDF_DPI,
        title: zine.title,
        onProgress: (done, total) =>
          progress(`Foglio ${Math.min(done + 1, total)} di ${total}…`, done / total, [cancel]),
        isCancelled: () => cancelPdf || disposed,
        fallbackDpi: FALLBACK_DPI,
        onLowered: () => lowered++,
      })
      if (!blob || disposed) {
        if (progDlg.open) progDlg.close()
        return
      }
      deliverPdf(blob, slug(zine.title) + '.pdf', lowered)
    } catch (e) {
      console.error('PDF failed', e)
      if (!disposed)
        progress('Non sono riuscito a creare il PDF: ' + (e instanceof Error ? e.message : String(e)), 0, [closeBtn()])
    } finally {
      pdfRoot.classList.remove('on')
      pdfRoot.innerHTML = ''
      pdfBusy = false
    }
  }

  // Desktop: plain download, as always. iPhone/iPad (T16): a ready screen that stays until closed; "Stampa o
  // salva…" opens the iOS share sheet with the file (Stampa, Salva su File, AirDrop), a fresh tap each time
  // since the share needs one after the long render; a successful share closes it. Never a[download] in the
  // home-screen app (the PDF would open full-screen with no way back).
  function deliverPdf(blob: Blob, name: string, lowered = 0) {
    const file = new File([blob], name, { type: 'application/pdf' })
    const mb = (blob.size / 1024 / 1024).toFixed(1)
    const low = lowered
      ? ` ${lowered === 1 ? '1 foglio è' : lowered + ' fogli sono'} a ${FALLBACK_DPI} dpi (memoria piena alla qualità scelta).`
      : ''
    const ready = `PDF pronto: ${name} (${mb} MB).${low}`
    if (!isTouchDevice()) {
      downloadBlob(name, blob)
      progress(`${ready} Controlla i download.`, 1, [closeBtn('OK')])
      return
    }
    const standalone = isStandalone()
    const canShare = typeof navigator.share === 'function' && !!navigator.canShare?.({ files: [file] })
    let url = ''
    progDlg.addEventListener(
      'close',
      () => {
        const u = url
        if (u) setTimeout(() => URL.revokeObjectURL(u), 60_000)
      },
      { once: true },
    )
    const open = h(
      'button',
      {
        class: ui.btn,
        type: 'button',
        onclick: () => {
          url ||= URL.createObjectURL(blob)
          window.open(url, '_blank')
        },
      },
      'Apri',
    )
    if (canShare) {
      const actions = () => [closeBtn(), ...(standalone ? [] : [open]), share]
      const share = h(
        'button',
        {
          class: ui.primary,
          type: 'button',
          onclick: () => {
            navigator
              .share({ files: [file] })
              .then(() => progDlg.close())
              .catch((e: unknown) => {
                if (e instanceof DOMException && e.name === 'AbortError') return
                progress(`${ready} Condivisione non riuscita, riprova.`, 1, actions())
              })
          },
        },
        'Stampa o salva…',
      )
      progress(`${ready} Tocca Stampa o salva… per stamparlo, salvarlo in File o mandarlo con AirDrop.`, 1, actions())
      return
    }
    if (!standalone) {
      const dl = h('button', { class: ui.primary, type: 'button', onclick: () => downloadBlob(name, blob) }, 'Scarica')
      progress(`${ready} Scarica lo mette nei download; Apri lo mostra in una nuova scheda.`, 1, [closeBtn(), open, dl])
      return
    }
    const json = h('button', { class: ui.btn, type: 'button', onclick: exportJson }, 'Salva .json')
    progress(
      `PDF pronto, ma da qui iOS non lo passa ad altre app (serve iOS 15 o più recente). Aggiorna iOS, apri la zine in Safari, oppure salvala in .json e crea il PDF dal Mac.`,
      1,
      [closeBtn(), json],
    )
  }
  function exportJson() {
    downloadBlob(slug(zine.title) + '.zine.json', new Blob([JSON.stringify(zine)], { type: 'application/json' }))
  }

  /* ---------- text editing ---------- */
  // Typing into a contenteditable: plain text only (plaintext-only, or a paste handler where unsupported).
  function makeEditable(t: HTMLElement) {
    t.contentEditable = 'plaintext-only'
    if (t.contentEditable !== 'plaintext-only') {
      t.contentEditable = 'true'
      t.addEventListener('paste', (e) => {
        e.preventDefault()
        insertPlain(e.clipboardData?.getData('text/plain') ?? '')
      })
    }
  }
  /** Writes in a text on the page. `at`: the tapped spot (caret there); none = caret at the end. Untouched
   *  starter text of a new element is selected whole, so typing replaces it. */
  function editText(elD: HTMLElement, at?: { x: number; y: number }) {
    if (editing) return
    const found = findEl(elD.dataset.id ?? '')
    if (!found || found.el.type !== 'text') return
    const el = found.el
    const t = elD.querySelector<HTMLElement>('.txt')
    if (!t) return
    // One span per run (richEdit.ts): typing inside a word keeps its style, the bar styles the selection.
    renderEditable(t, runsOf(el), runStyleCss)
    // Effects fall back to the plain layout while writing; render() on blur puts them back.
    dropEffectLayout(elD, t)
    t.style.background = ''
    t.style.color = ''
    t.style.padding = ''
    // Show what is typed, not the uppercased look (the text is read back from the nodes, not innerText).
    if (el.upper) t.style.textTransform = 'none'
    makeEditable(t)
    editing = true
    // No handles while writing (the box grows with the text); render() on blur puts them back.
    syncSel()
    editNode = elD
    editT = t
    editEl = el
    wordSel = null
    barRow = 'color'
    const sheetWasOpen = sheet !== 'none'
    // Compact: the keyboard needs the room; the visualViewport handler keeps the text above it.
    if (compact()) setSheet('none')
    t.focus()
    const text = plainOf(runsOf(el))
    if (el.text === STARTER_TEXT && !el.runs) selectOffsets(t, 0, text.length)
    else {
      const o = at ? caretOffsetAt(t, at.x, at.y) : null
      selectOffsets(t, o ?? text.length, o ?? text.length)
    }
    wordSel = selectionOffsets(t)
    renderWordBar()
    if (compact()) {
      writeView = { vz, vx, vy: sheetWasOpen && vz === 1 ? 0 : vy }
      zoomToWrite()
    }
    setTimeout(followCaret, 350)
    const onBlur = () => {
      // A press on the style bar takes the focus for a moment; the bar gives it back (applyWord / endBarPress).
      // The big text box takes it for good: writing goes on there.
      if (barPress || bigBox) return
      stopWriting()
    }
    endWriting = () => {
      t.removeEventListener('blur', onBlur)
      const box = bigBox
      const runs = readRuns(box ?? t)
      bigBox = null
      box?.closest('.z-bigtext')?.remove()
      editing = false
      editNode = null
      editT = null
      editEl = null
      wordSel = null
      wordBar.hidden = true
      wordBarKey = ''
      if (document.activeElement === t) t.blur()
      // Back to the view from before writing (compact), gliding.
      if (writeView && compact()) {
        ;({ vz, vx, vy } = writeView)
        spreadWrap.classList.add('z-anim')
        setTimeout(() => spreadWrap.classList.remove('z-anim'), 240)
      }
      writeView = null
      // The doc may have been replaced meanwhile (undo from the top bar): write into the element as it is now.
      const cur = findEl(el.id)?.el
      const probe: { text: string; runs?: Run[] } = { text: '' }
      setRuns(probe, runs)
      if (
        cur?.type === 'text' &&
        (probe.text !== cur.text || JSON.stringify(probe.runs ?? null) !== JSON.stringify(cur.runs ?? null))
      )
        change(() => {
          setRuns(cur, runs)
        })
      else render()
    }
    t.addEventListener('blur', onBlur)
  }
  /** Ends writing (Fatto, blur, a tap outside the text): what was typed is one undo step. */
  function stopWriting() {
    const end = endWriting
    endWriting = null
    barPress = false
    end?.()
  }

  // The caret's screen rect in the text being written (the line box when the range has none, e.g. empty line).
  function caretRect(): DOMRect | null {
    const t = editT,
      s = getSelection()
    if (!t || !s?.rangeCount) return null
    const r = s.getRangeAt(0).cloneRange()
    r.collapse(false)
    if (!t.contains(r.endContainer)) return null
    const rs = r.getClientRects()
    if (rs.length) return rs[rs.length - 1]!
    const n = r.endContainer
    const box = (n instanceof Element ? n : n.parentElement) ?? t
    const b = box.getBoundingClientRect()
    const lh = parseFloat(getComputedStyle(t).fontSize) * scale * 1.2
    return new DOMRect(b.left, b.top, 1, Math.min(b.height, lh))
  }
  // The part of the stage (screen px) where the caret may sit: under the top edge, above the style bar.
  function writeArea() {
    const st = stage.getBoundingClientRect()
    const barTop = wordBar.hidden ? st.bottom - 48 : wordBar.getBoundingClientRect().top
    return { st, top: st.top + 8, bottom: Math.max(st.top + 40, barTop - 8), left: st.left + 12, right: st.right - 12 }
  }
  // Compact, entering a text: zoom so its font reads at ~17 screen px, caret line in the middle of the free area.
  function zoomToWrite() {
    const t = editT
    if (!t || !compact() || bigBox) return
    const fontPx = parseFloat(getComputedStyle(t).fontSize)
    const nz = writeZoom(fontPx, baseScale, vz)
    const wr = spreadWrap.getBoundingClientRect(),
      tr = t.getBoundingClientRect(),
      cr = caretRect() ?? tr
    const a = writeArea()
    // Unscaled spread coordinates of the caret and the text box.
    const u = (x: number) => (x - wr.left) / scale,
      v = (y: number) => (y - wr.top) / scale
    const s = baseScale * nz,
      pos = centerPos(s)
    vz = nz
    vx = panX(u(tr.left), u(tr.right), u(cr.left), s, pos.left, a.st.width)
    vy = panY(v(cr.top + cr.height / 2), s, pos.top, a.top - a.st.top, a.bottom - a.st.top)
    animateView()
  }
  // Compact, while writing: keep the caret line in the free area (typing new lines, the keyboard opening).
  function followCaret() {
    if (!editing || !compact() || bigBox) return
    // Mid-glide the caret is not where it will be: look again once the view has landed.
    if (spreadWrap.classList.contains('z-anim')) {
      clearTimeout(followTimer)
      followTimer = setTimeout(followCaret, 260)
      return
    }
    const cr = caretRect()
    if (!cr) return ensureSelVisible()
    const a = writeArea()
    const dy = recentre(cr.top, cr.bottom, a.top, a.bottom),
      dx = vz > 1 ? recentre(cr.left, cr.right, a.left, a.right) : 0
    if (!dx && !dy) return
    vx += dx
    vy += dy
    animateView()
  }
  let followFrame = 0,
    followTimer: ReturnType<typeof setTimeout> | undefined
  const followSoon = () => {
    cancelAnimationFrame(followFrame)
    followFrame = requestAnimationFrame(followCaret)
  }

  /* Casella grande ("Testo lungo"): the text being written, large (~17 px, the element's font, real line
     breaks) in a sheet over the page area; the style bar acts on it; Fatto writes it back as one step. */
  function openBig() {
    const t = editT,
      el = editEl
    if (!t || !el || bigBox) return
    const runs = readRuns(t)
    const ws = wordSel
    const box = h('div', {
      class: `z-bigtext-edit f-${el.font === 'ransom' ? 'typewriter' : el.font}`,
      role: 'textbox',
      'aria-multiline': 'true',
      'aria-label': 'Testo lungo',
      style: {
        textAlign: el.align,
        color: colorVar(el.color === 'paper' ? 'ink' : el.color),
      },
    })
    renderEditable(box, runs, runStyleCss)
    makeEditable(box)
    const sheetD = h(
      'div',
      { class: 'z-bigtext', role: 'dialog', 'aria-label': 'Testo lungo' },
      h('div', { class: 'z-bigtext-head' }, h('span', { class: ui.heading }, 'Testo lungo')),
      box,
    )
    stage.append(sheetD)
    // Set before the focus moves: the page text's blur must not end writing.
    bigBox = box
    editT = box
    box.focus()
    const n = plainOf(runs).length
    if (ws) selectOffsets(box, ...ws)
    else selectOffsets(box, n, n)
    wordSel = selectionOffsets(box)
    renderWordBar()
  }

  /** The range the bar acts on: the selection, or the word around the cursor. */
  function wordRange(text: string): [number, number] {
    let [a, b] = wordSel ?? [0, text.length]
    a = clamp(a, 0, text.length)
    b = clamp(b, 0, text.length)
    return a === b ? wordAt(text, a) : [a, b]
  }

  /** One bar action: the typing so far plus the style on the range, as one undo step; editing goes on. */
  function applyWord(fn: (runs: Run[], a: number, b: number) => Run[]) {
    const t = editT,
      el = editEl
    barPress = false
    if (!t || !el) return
    const runs = readRuns(t)
    const [a, b] = wordRange(plainOf(runs))
    if (a < b) {
      const snap = structuredClone(zine)
      setRuns(el, fn(runs, a, b))
      pushHistory(snap)
      save()
      renderEditable(t, runsOf(el), runStyleCss)
      renderNavSoon()
    }
    t.focus()
    selectOffsets(t, a, b)
    wordSel = [a, b]
    renderWordBar()
  }
  // The press ended without a click (finger slid off): give the focus back to the text.
  function endBarPress() {
    if (!barPress) return
    barPress = false
    if (editT && document.activeElement !== editT) {
      editT.focus()
      if (wordSel) selectOffsets(editT, ...wordSel)
    }
  }

  // Style bar over the bottom of the page area while writing: bold, underline, size, clear, colours / fonts.
  function renderWordBar() {
    const t = editT,
      el = editEl
    if (!t || !el) {
      wordBar.hidden = true
      wordBarKey = ''
      return
    }
    // From the nodes, not the doc: what is typed is only saved when writing ends (or on a bar action).
    const runs = readRuns(t)
    const [a, b] = wordRange(plainOf(runs))
    const bold = allHave(runs, a, b, 'bold'),
      under = allHave(runs, a, b, 'underline')
    const color = commonValue(runs, a, b, 'color') ?? el.color
    const font = commonValue(runs, a, b, 'font') ?? el.font
    // Rebuilt only when what it shows changes: a button replaced between pointerdown and click loses the tap.
    const key = [bold, under, color, font, barRow, !!bigBox, el.font, el.color, el.id].join('|')
    if (key === wordBarKey && !wordBar.hidden) return
    wordBarKey = key
    const btn = (
      label: string,
      aria: string,
      fn: () => void,
      pressed?: boolean,
      style?: Partial<CSSStyleDeclaration>,
    ) =>
      h(
        'button',
        {
          type: 'button',
          class: pressed == null ? ui.btn : ui.toggle(pressed),
          'aria-label': aria,
          title: aria,
          'aria-pressed': pressed == null ? null : String(pressed),
          style,
          onclick: fn,
        },
        label,
      )
    const row1 = h(
      'div',
      { class: 'z-wordbar-row' },
      btn('G', 'Grassetto', () => applyWord((r, x, y) => applyStyle(r, x, y, { bold: !bold })), bold, {
        fontWeight: '700',
      }),
      btn('S', 'Sottolineato', () => applyWord((r, x, y) => applyStyle(r, x, y, { underline: !under })), under, {
        textDecoration: 'underline',
      }),
      btn('A−', 'Più piccolo', () =>
        applyWord((r, x, y) => mapRange(r, x, y, (st) => ({ ...st, size: stepSize(st.size, -1) }))),
      ),
      btn('A+', 'Più grande', () =>
        applyWord((r, x, y) => mapRange(r, x, y, (st) => ({ ...st, size: stepSize(st.size, 1) }))),
      ),
      btn(
        '🎨',
        'Colore parole',
        () => {
          barRow = 'color'
          renderWordBar()
          endBarPress()
        },
        barRow === 'color',
      ),
      el.font === 'ransom'
        ? null
        : btn(
            'Aa',
            'Font parole',
            () => {
              barRow = 'font'
              renderWordBar()
              endBarPress()
            },
            barRow === 'font',
          ),
      btn('⌫', 'Togli stile parole', () => applyWord((r, x, y) => clearStyle(r, x, y))),
    )
    const row2 =
      barRow === 'font' && el.font !== 'ransom'
        ? h(
            'div',
            { class: 'z-wordbar-row' },
            Object.entries(FONTS)
              .filter(([k]) => k !== 'ransom')
              .map(([k, label]) =>
                btn(
                  label,
                  `Font: ${label}`,
                  () => applyWord((r, x, y) => applyStyle(r, x, y, { font: k === el.font ? undefined : k })),
                  k === font,
                  Object.assign({}, RUN_FONT[k], { textTransform: '' }),
                ),
              ),
          )
        : h(
            'div',
            { class: 'z-wordbar-row' },
            COLOR_KEYS.map((k) =>
              h('button', {
                type: 'button',
                class: ui.swatch(k === color) + ' z-wordbar-sw',
                title: COLOR_NAMES[k],
                'aria-label': `Colore: ${COLOR_NAMES[k]}`,
                'aria-pressed': String(k === color),
                style: { background: colorHex(k) },
                onclick: () => applyWord((r, x, y) => applyStyle(r, x, y, { color: k === el.color ? undefined : k })),
              }),
            ),
          )
    // Pinned at the end of each row, never scrolled away: Fatto ends writing; ⤢ opens the big text box.
    const done = h(
      'button',
      {
        type: 'button',
        class: ui.primary + ' z-wordbar-done',
        onclick: () => stopWriting(),
      },
      'Fatto',
    )
    const big = bigBox
      ? null
      : h(
          'button',
          {
            type: 'button',
            class: ui.btn + ' z-wordbar-pin',
            'aria-label': 'Testo lungo',
            title: 'Testo lungo: scrivi in una casella grande',
            onclick: () => {
              barPress = false
              openBig()
            },
          },
          '⤢',
        )
    wordBar.replaceChildren(
      h('div', { class: 'z-wordbar-line' }, row1, done),
      h('div', { class: 'z-wordbar-line' }, row2, big),
    )
    wordBar.hidden = false
    stage.style.setProperty('--z-wordbar-h', wordBar.offsetHeight + 'px')
  }
  // Keep focus and selection in the text: no focus change on press, and the stage never sees the press.
  wordBar.addEventListener('pointerdown', (e) => {
    e.stopPropagation()
    e.preventDefault()
    barPress = true
  })
  wordBar.addEventListener('mousedown', (e) => e.preventDefault())
  const barRelease = () => {
    if (barPress) setTimeout(endBarPress, 300)
  }
  on(window, 'pointerup', barRelease)
  on(window, 'pointercancel', barRelease)
  document.addEventListener(
    'selectionchange',
    () => {
      if (!editT || barPress) return
      const o = selectionOffsets(editT)
      if (!o) return
      const changed = !wordSel || o[0] !== wordSel[0] || o[1] !== wordSel[1]
      wordSel = o
      if (changed) renderWordBar()
      followSoon()
    },
    { signal: ac.signal },
  )

  /* ---------- events ---------- */
  const signal = ac.signal
  function setMenu(open: boolean) {
    menu.hidden = !open
    moreBtn.setAttribute('aria-expanded', String(open))
  }
  // + Aggiungi (T15, compact): Testo, Immagine, Nastro, Blocco in a small menu above the tab.
  function setAddMenu(open: boolean) {
    addMenu.hidden = !open
    addBtn.setAttribute('aria-expanded', String(open))
  }
  // The sheet peeks (T15) while one of its sliders is being dragged: only that slider's row stays, the rest
  // of the sheet goes see-through so the page under it shows. Ends on release (pointerup or the range's
  // change); a fallback timer covers a press the browser took over (pointercancel).
  let rangeDown = false
  function setPeek(row: HTMLElement | null) {
    clearTimeout(peekTimer)
    if (peekRow === row) return
    peekRow?.classList.remove('z-peek-on')
    peekRow = row
    row?.classList.add('z-peek-on')
    root.classList.toggle('z-peek', !!row)
    syncQuick()
  }
  const isRange = (t: EventTarget | null): t is HTMLInputElement => t instanceof HTMLInputElement && t.type === 'range'
  // Colour pickers and number fields peek too while their value changes (no press to wait for: a timer ends it).
  const isPeeky = (t: EventTarget | null): t is HTMLInputElement =>
    t instanceof HTMLInputElement && (t.type === 'range' || t.type === 'color' || t.type === 'number')
  for (const box of [panelSheet, navSheet, layersSheet]) {
    box.addEventListener(
      'pointerdown',
      (e) => {
        if (isRange(e.target)) rangeDown = true
      },
      { signal, capture: true },
    )
    box.addEventListener(
      'input',
      (e) => {
        if (!compact() || !isPeeky(e.target)) return
        setPeek(e.target.closest<HTMLElement>('.field, label') ?? e.target)
        if (!rangeDown) peekTimer = setTimeout(() => setPeek(null), 1500)
      },
      { signal },
    )
    box.addEventListener(
      'change',
      (e) => {
        if (isPeeky(e.target)) setPeek(null)
      },
      { signal },
    )
  }
  on(window, 'pointerup', () => {
    rangeDown = false
    if (peekRow) setPeek(null)
  })
  on(window, 'pointercancel', () => {
    if (!rangeDown) return
    rangeDown = false
    if (peekRow) {
      clearTimeout(peekTimer)
      peekTimer = setTimeout(() => setPeek(null), 1500)
    }
  })
  root.addEventListener(
    'click',
    (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')
      const act = btn?.dataset.act
      if (!act || !root.contains(btn)) return
      if (act !== 'menu') setMenu(false)
      if (act !== 'add-menu') setAddMenu(false)
      // A bar button while writing (Annulla, a tab): writing ends first, so what was typed is saved.
      if (editing && act !== 'menu' && act !== 'el-edit') stopWriting()
      const f = () => (sel ? findEl(sel) : null)
      const acts: Record<string, () => void> = {
        text: () => addEl('text'),
        tape: () => addEl('tape'),
        box: () => addEl('box'),
        image: () => fileImg.click(),
        undo,
        redo,
        print: openPrint,
        open: () => fileJson.click(),
        export: exportJson,
        new: () => {
          if (newDlg.open) return
          newDlg.returnValue = ''
          newDlg.showModal()
        },
        menu: () => setMenu(menu.hidden === true),
        'add-menu': () => setAddMenu(addMenu.hidden === true),
        settings: () => {
          sel = null
          lastTab.none = 'zine'
          render()
          setSheet('panel', 'full')
        },
        props: () => toggleSheet('panel'),
        pages: () => toggleSheet('nav'),
        layers: () => toggleSheet('layers'),
        'layers-open': () => setSheet('layers'),
        prev: () => void goPage(-1),
        next: () => void goPage(1),
        'sheet-close': () => setSheet('none'),
        'el-edit': () => {
          const n = selNode()
          if (n) editText(n)
        },
        'el-dup': duplicate,
        'el-front': () => {
          const x = f()
          if (x)
            change(() => {
              x.el.z = nextZ(x.pi)
            })
        },
        'el-del': removeSel,
        'q-smaller': () => quickSize(1 / 1.15),
        'q-bigger': () => quickSize(1.15),
        'q-color': quickColor,
        'q-more': () => setSheet('panel'),
        'pg-left': () => swapPage(selPage, -1),
        'pg-right': () => swapPage(selPage, 1),
        add4: addPages,
        rm4: removePages,
      }
      acts[act]?.()
    },
    { signal },
  )
  // Close the ⋯ menu on any press outside it.
  root.addEventListener(
    'pointerdown',
    (e) => {
      if (menu.hidden !== true && !(e.target as HTMLElement).closest('.z-menu, .z-more')) setMenu(false)
      if (addMenu.hidden !== true && !(e.target as HTMLElement).closest('.z-addmenu, .z-addbtn')) setAddMenu(false)
    },
    { signal, capture: true },
  )
  // Sheet header: tap = half/full, drag down = smaller/close, drag up = full.
  for (const box of [panelSheet, navSheet, layersSheet])
    box.querySelector('.z-sheet-head')!.addEventListener(
      'pointerdown',
      (e) => {
        const pe = e as PointerEvent
        if ((pe.target as HTMLElement).closest('button')) return
        sheetDrag = { sy: pe.clientY, dy: 0, box, moved: false }
        syncQuick()
        pe.preventDefault()
      },
      { signal },
    )

  printDlg.addEventListener('close', () => void onPrintClose(), { signal })
  // Nuova: the dialog's buttons are the kinds (T12); Annulla, Esc or a backdrop close keep the current zine.
  newDlg.addEventListener(
    'close',
    () => {
      const kind = newDlg.returnValue
      if (kind !== 'booklet' && kind !== 'mini') return
      pushHistory()
      zine = blankOf(kind)
      cur = 0
      selPage = 0
      sel = null
      resetView()
      afterLoad()
    },
    { signal },
  )
  fileImg.addEventListener(
    'change',
    () => {
      void addImageFiles([...(fileImg.files ?? [])])
      fileImg.value = ''
    },
    { signal },
  )
  fileJson.addEventListener(
    'change',
    async () => {
      const f = fileJson.files?.[0]
      fileJson.value = ''
      if (!f) return
      try {
        const z = JSON.parse(await f.text()) as Partial<ZineDoc>
        if (!Array.isArray(z.pages) || z.pages.length % 4) throw new Error('file non valido')
        if (kindOf(z) === 'mini' && z.pages.length !== MINI_PAGES) throw new Error('mini zine non di 8 pagine')
        pushHistory()
        zine = loadDoc(z)
        cur = 0
        sel = null
        afterLoad()
      } catch (err) {
        alert('Impossibile aprire: ' + (err instanceof Error ? err.message : String(err)))
      }
    },
    { signal },
  )

  const two = () => {
    const [a, b] = [...touches.values()] as [Pt, Pt]
    return {
      v: { x: b.x - a.x, y: b.y - a.y },
      d: Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)),
      a: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI,
      c: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
    }
  }
  // A second finger: pinch the element being dragged, or zoom the page area if the first finger was on
  // empty space.
  function startPinch() {
    pinchStart()
    syncQuick()
  }
  function pinchStart() {
    const p = two()
    if (gesture?.kind === 'margin') {
      finishMargin(gesture)
      gesture = { kind: 'dead' }
    } else if (drag && drag.pointerType === 'touch') {
      const { el, node, snap } = drag
      drag = null
      gesture = {
        kind: 'pinch-el',
        el,
        node,
        snap,
        start: { ...el },
        hmm: node.offsetHeight / MM,
        d0: p.d,
        a0: p.a,
        c0: p.c,
        v0: p.v,
      }
    } else if (gesture?.kind === 'view' && compact()) {
      spreadWrap.style.translate = ''
      const st = stage.getBoundingClientRect()
      const c = { x: p.c.x - st.left, y: p.c.y - st.top }
      const left = spreadWrap.offsetLeft,
        top = spreadWrap.offsetTop
      gesture = { kind: 'pinch-view', d0: p.d, c0: c, vz0: vz, u0: { x: (c.x - left) / scale, y: (c.y - top) / scale } }
    } else {
      drag = null
      gesture = { kind: 'dead' }
    }
  }
  function moveGesture(e: PointerEvent, g: Gesture) {
    if (g.kind === 'margin') {
      if (e.pointerId !== g.id) return
      const dx = e.clientX - g.sx,
        dy = e.clientY - g.sy
      if (!g.moved && Math.hypot(dx, dy) < (g.pointerType === 'mouse' ? 2 : 6)) return
      if (!g.moved) {
        g.moved = true
        g.grip.classList.add('on')
        spreadEl.classList.add('z-margin-drag')
      }
      const k = 1 / (scale * MM)
      const delta = { top: dy, bottom: -dy, left: dx, right: -dx }[g.edge] * k
      zine.margins = setMargin(g.start, g.side, g.start[g.side] + delta, zine.linkMargins, pageSizeOf(zine))
      g.grip.dataset.mm = `${String(zine.margins[g.side]).replace('.', ',')} mm`
      updateGuides()
      return
    }
    if (g.kind === 'view') {
      if (e.pointerId !== g.id) return
      const dx = e.clientX - g.sx,
        dy = e.clientY - g.sy
      if (!g.moved && Math.hypot(dx, dy) < 8) return
      if (!g.moved) {
        g.moved = true
        syncQuick()
      }
      // Desktop layout with a finger: the page does not swipe or pan; a moved press just selects nothing.
      if (!compact()) return
      // While writing the page never turns: a drag only pans.
      if (!g.axis) g.axis = vz > 1 || g.endWrite ? 'pan' : Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'
      if (g.axis === 'x') spreadWrap.style.translate = `${dx}px 0`
      else {
        if (g.axis === 'pan') vx = g.vx0 + dx
        vy = g.vy0 + dy
        layoutStage()
      }
    } else if (g.kind === 'pinch-view' && touches.size >= 2) {
      const p = two()
      const st = stage.getBoundingClientRect()
      vz = clamp((g.vz0 * p.d) / g.d0, 1, Math.max(5, g.vz0))
      const s = baseScale * vz,
        pos = centerPos(s)
      vx = p.c.x - st.left - g.u0.x * s - pos.left
      vy = p.c.y - st.top - g.u0.y * s - pos.top
      layoutStage()
    } else if (g.kind === 'pinch-el' && touches.size >= 2) {
      const p = two()
      if (deformOn && g.el.type === 'text' && g.start.type === 'text') return pinchDeform(g, p)
      // At most ~3 page widths, at least a few mm.
      const k = clamp(p.d / g.d0, 3 / g.start.w, (3 * PW()) / g.start.w),
        s = g.start,
        el = g.el
      const cx = s.x + s.w / 2 + (p.c.x - g.c0.x) / (scale * MM),
        cy = s.y + g.hmm / 2 + (p.c.y - g.c0.y) / (scale * MM)
      el.w = Math.max(3, r1(s.w * k))
      let hmm = g.hmm * k
      if ((el.type === 'image' || el.type === 'tape' || el.type === 'box') && 'h' in s)
        hmm = el.h = Math.max(2, r1(s.h * k))
      if (el.type === 'text' && s.type === 'text') el.size = r1(clamp(s.size * k, 1, 80))
      const rot = (s.rot || 0) + p.a - g.a0
      el.rot = Math.round(snapOn() ? snapAngle(rot) : rot)
      el.x = r1(cx - el.w / 2)
      el.y = r1(cy - hmm / 2)
      applyElStyle(g.node, el)
    }
  }
  // Deform mode, two fingers on a text: the spread along the element's own x and y stretches it on that axis
  // (an axis the fingers barely span stays put); the midpoint moves it. No rotation.
  function pinchDeform(g: Extract<Gesture, { kind: 'pinch-el' }>, p: ReturnType<typeof two>) {
    const el = g.el as TextEl,
      s = g.start as TextEl
    const a = (-(s.rot || 0) * Math.PI) / 180
    const local = (v: Pt) => ({
      x: Math.abs(v.x * Math.cos(a) - v.y * Math.sin(a)),
      y: Math.abs(v.x * Math.sin(a) + v.y * Math.cos(a)),
    })
    const l0 = local(g.v0),
      l1 = local(p.v)
    const kx = l0.x > 40 ? l1.x / l0.x : 1,
      ky = l0.y > 40 ? l1.y / l0.y : 1
    stretch(el, s, 'x', kx)
    stretch(el, s, 'y', ky)
    const hmm = (g.hmm * (el.scaleY ?? 1)) / (s.scaleY ?? 1)
    const cx = s.x + s.w / 2 + (p.c.x - g.c0.x) / (scale * MM),
      cy = s.y + g.hmm / 2 + (p.c.y - g.c0.y) / (scale * MM)
    el.x = r1(cx - el.w / 2)
    el.y = r1(cy - hmm / 2)
    applyElStyle(g.node, el)
  }
  // Tap on empty space (touch): what a press there does with a mouse, deferred to the lift so a swipe or a
  // pinch does not deselect.
  function tapEmpty(tgt: HTMLElement) {
    lastTap = null
    if (editing) (document.activeElement as HTMLElement | null)?.blur()
    const pageD = tgt.closest<HTMLElement>('.z-spread .page')
    if (sheet === 'panel') setSheet('none')
    if (!pageD) {
      if (sel) {
        sel = null
        render()
      }
      return
    }
    const pi = +(pageD.dataset.pi ?? 0)
    const changed = sel || selPage !== pi
    selPage = pi
    sel = null
    if (changed) {
      renderStage()
      renderPanel()
    }
  }
  // End of a margin drag: one undo step and a save if it moved; a press that did not move is a tap on the page.
  function finishMargin(g: Extract<Gesture, { kind: 'margin' }>, tap = false) {
    g.grip.classList.remove('on')
    spreadEl.classList.remove('z-margin-drag')
    if (!g.moved) {
      if (tap) tapEmpty(g.target)
      return
    }
    pushHistory(g.snap)
    save()
    renderPanel()
  }
  function endGesture(e: PointerEvent, g: Gesture) {
    if (g.kind === 'margin') {
      if (e.pointerId !== g.id) return
      finishMargin(g, e.type === 'pointerup')
      gesture = touches.size ? { kind: 'dead' } : null
      return
    }
    if (g.kind === 'view') {
      if (e.pointerId !== g.id) return
      gesture = null
      const dx = e.clientX - g.sx
      spreadWrap.style.translate = ''
      if (!g.moved) {
        if (e.type === 'pointerup') {
          if (g.endWrite) stopWriting()
          else if (g.pick) pickTap(g)
          else tapEmpty(g.target)
        }
      } else if (g.axis === 'x') {
        if (Math.abs(dx) < 60 || !goPage(dx < 0 ? 1 : -1)) {
          // Snap back: let the translate glide to 0.
          spreadWrap.style.translate = `${dx}px 0`
          spreadWrap.classList.add('z-anim')
          requestAnimationFrame(() => {
            spreadWrap.style.translate = ''
            setTimeout(() => spreadWrap.classList.remove('z-anim'), 240)
          })
        }
      }
      return
    }
    if (g.kind === 'pinch-el') {
      pushHistory(g.snap)
      save()
      renderPanel()
      renderNavSoon()
    }
    gesture = touches.size ? { kind: 'dead' } : null
  }

  // The selected element's handle under a press: the nearest centre within reach. A finger gets 24px around
  // each dot (48px target), so on a small element the overlapping targets go to the closer handle.
  function handleAt(x: number, y: number, fine: boolean) {
    if (!selFrame) return null
    let best: HTMLElement | null = null,
      bd = Infinity
    for (const hd of selFrame.querySelectorAll<HTMLElement>('.handle')) {
      const r = hd.getBoundingClientRect()
      const d = Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2))
      if (d <= (fine ? r.width / 2 + 3 : 24) && d < bd) {
        best = hd
        bd = d
      }
    }
    return best
  }
  // The unlocked elements of a page under a point, top first. An element smaller than the minimum hit box
  // (44px for a finger) counts as that big around its centre.
  function stackAt(x: number, y: number, pageD: HTMLElement, fine: boolean): HTMLElement[] {
    const min = fine ? 16 : 44
    const under = new Set(document.elementsFromPoint(x, y).map((n) => n.closest('.el')))
    const nodes = [...pageD.querySelectorAll<HTMLElement>('.page-inner > .el')].reverse()
    return nodes.filter((n) => {
      if (n.classList.contains('locked')) return false
      if (under.has(n)) return true
      const r = n.getBoundingClientRect()
      const ex = Math.max(0, (min - r.width) / 2),
        ey = Math.max(0, (min - r.height) / 2)
      return (ex > 0 || ey > 0) && x >= r.left - ex && x <= r.right + ex && y >= r.top - ey && y <= r.bottom + ey
    })
  }
  const ids = (nodes: HTMLElement[]) => nodes.map((n) => n.dataset.id ?? '')
  // A screen point in page pi's mm (unrotated; good enough to tell "the same spot").
  function spotOf(pi: number, x: number, y: number) {
    const r = spreadEl.querySelector(`.page[data-pi="${pi}"]`)?.getBoundingClientRect()
    const k = scale * MM
    return { pi, x: r ? (x - r.left) / k : 0, y: r ? (y - r.top) / k : 0 }
  }
  // A tap (touch/pen, no move) on the selected element: double tap on a text writes it; a tap again on the
  // same spot selects the next element down the stack under the finger; otherwise (compact) the properties.
  function tapped(el: El, pi: number, x: number, y: number, stack: string[], fresh: boolean) {
    const now = Date.now()
    const spot = spotOf(pi, x, y)
    const same =
      !fresh &&
      lastTap?.id === el.id &&
      lastTap.pi === pi &&
      Math.hypot(lastTap.x - spot.x, lastTap.y - spot.y) < 12 / (scale * MM)
    if (!fresh && el.type === 'text' && lastTap?.id === el.id && now - lastTap.t < 450) {
      lastTap = null
      const elD = spreadEl.querySelector<HTMLElement>(`.el[data-id="${el.id}"]`)
      if (elD) editText(elD, { x, y })
      return
    }
    if (same && stack.length > 1) {
      const next = stack[(stack.indexOf(el.id) + 1) % stack.length]!
      lastTap = { id: next, t: now, ...spot }
      sel = next
      renderStage()
      renderPanel()
      return
    }
    lastTap = { id: el.id, t: now, ...spot }
    // Compact (T15): a tap no longer opens the Modifica sheet; the quick bar over the element has the usual
    // actions and Altro opens the sheet.
  }
  // Touch: the first tap on an element that is not selected only selects it (it moves once selected).
  function pickTap(g: Extract<Gesture, { kind: 'view' }>) {
    const f = findEl(g.pick)
    if (!f) return tapEmpty(g.target)
    if (editing) (document.activeElement as HTMLElement | null)?.blur()
    sel = f.el.id
    selPage = f.pi
    renderStage()
    renderPanel()
    tapped(f.el, f.pi, g.sx, g.sy, g.stack, true)
  }
  function startDrag(e: PointerEvent, el: El, pi: number, mode: NonNullable<typeof drag>['mode'], stack: string[]) {
    const node = spreadEl.querySelector<HTMLElement>(`.el[data-id="${el.id}"]`)
    if (!node) return
    const r = node.getBoundingClientRect()
    drag = {
      el,
      node,
      mode,
      hmm: node.offsetHeight / MM,
      sx: e.clientX,
      sy: e.clientY,
      start: { ...el },
      cx: r.left + r.width / 2,
      cy: r.top + r.height / 2,
      snap: structuredClone(zine),
      moved: false,
      pointerType: e.pointerType,
      targets: snapOn() ? snapTargets(pi, el.id) : null,
      stack,
    }
    e.preventDefault()
  }

  stage.addEventListener(
    'pointerdown',
    (e) => {
      let tgt = e.target as HTMLElement
      if (tgt.closest('[contenteditable], .z-bigtext')) return
      if (e.button > 0) return
      if (tgt.closest('.z-pager, .z-quick')) return
      const touch = e.pointerType === 'touch',
        fine = e.pointerType === 'mouse'
      if (touch) {
        touches.set(e.pointerId, { x: e.clientX, y: e.clientY })
        if (touches.size > 1) {
          if (touches.size === 2) startPinch()
          e.preventDefault()
          return
        }
        if (gesture) gesture = null
        // Writing (T14): a finger outside the text only ends writing on lift (a drag pans, two fingers zoom);
        // it never selects, moves or edits another element.
        if (editing) {
          gesture = {
            kind: 'view',
            id: e.pointerId,
            sx: e.clientX,
            sy: e.clientY,
            vx0: vx,
            vy0: vy,
            moved: false,
            axis: '',
            target: tgt,
            pick: '',
            stack: [],
            endWrite: true,
          }
          e.preventDefault()
          return
        }
      }
      // The selected element's handles first: they sit above everything, the nearest one within reach wins.
      const hd = handleAt(e.clientX, e.clientY, fine)
      const hf = hd && sel ? findEl(sel) : null
      if (hd && hf) {
        if (editing) (document.activeElement as HTMLElement | null)?.blur()
        const mode = (['rotate', 'sx', 'sy', 'skew'] as const).find((c) => hd.classList.contains(c)) ?? 'resize'
        return startDrag(e, hf.el, hf.pi, mode, [hf.el.id])
      }
      // Margin guides: the knob grabs unless the selected element is under the finger; the rest of the edge
      // strip also lets any element under it win.
      const grip = tgt.closest<HTMLElement>('.z-spread .gh')
      if (grip) {
        const knob = !!tgt.closest('.gh-knob')
        const pageD = grip.closest<HTMLElement>('.page')!
        const st = stackAt(e.clientX, e.clientY, pageD, fine)
        const under = knob ? st.find((n) => n.dataset.id === sel) : st[0]
        if (under) tgt = under
        else {
          const edge = grip.dataset.edge as Edge
          const side = sideOf(edge, +(pageD.dataset.pi ?? 0))
          if (editing) (document.activeElement as HTMLElement | null)?.blur()
          gesture = {
            kind: 'margin',
            id: e.pointerId,
            edge,
            side,
            sx: e.clientX,
            sy: e.clientY,
            start: { ...zine.margins },
            snap: structuredClone(zine),
            moved: false,
            pointerType: e.pointerType,
            grip,
            target: pageD,
          }
          grip.dataset.mm = `${String(zine.margins[side]).replace('.', ',')} mm`
          e.preventDefault()
          return
        }
      }
      const pageD = tgt.closest<HTMLElement>('.z-spread .page')
      const stack = pageD ? stackAt(e.clientX, e.clientY, pageD, fine) : []
      const selHit = stack.find((n) => n.dataset.id === sel)
      // A finger on empty space or on an element that is not selected: a view gesture, resolved on lift (tap
      // = select the top element or the empty page; swipe / pan / pinch move the view). A selected element
      // under the finger moves, even under a higher one.
      if (touch && !selHit) {
        gesture = {
          kind: 'view',
          id: e.pointerId,
          sx: e.clientX,
          sy: e.clientY,
          vx0: vx,
          vy0: vy,
          moved: false,
          axis: '',
          target: tgt,
          pick: stack[0]?.dataset.id ?? '',
          stack: ids(stack),
        }
        e.preventDefault()
        return
      }
      if (!pageD) {
        if (sel) {
          sel = null
          render()
        }
        return
      }
      if (editing) (document.activeElement as HTMLElement | null)?.blur()
      const pi = +(pageD.dataset.pi ?? 0)
      const elD = touch ? selHit : stack[0]
      if (!elD) {
        const changed = sel || selPage !== pi
        selPage = pi
        sel = null
        if (changed) {
          renderStage()
          renderPanel()
        }
        return
      }
      const id = elD.dataset.id ?? ''
      if (sel !== id || selPage !== pi) {
        sel = id
        selPage = pi
        renderStage()
        renderPanel()
      }
      const found = findEl(id)
      if (found) startDrag(e, found.el, pi, 'move', ids(stack))
    },
    { signal },
  )
  on(window, 'pointermove', (e) => {
    if (touches.has(e.pointerId)) touches.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (gesture) return moveGesture(e, gesture)
    if (sheetDrag) {
      sheetDrag.dy = e.clientY - sheetDrag.sy
      if (Math.abs(sheetDrag.dy) > 6) sheetDrag.moved = true
      if (sheetDrag.moved) sheetDrag.box.style.translate = `0 ${Math.max(0, sheetDrag.dy)}px`
      return
    }
    if (!drag) return
    // A finger jitters more than a mouse: bigger dead zone before a tap becomes a drag.
    const dead = drag.pointerType === 'mouse' ? 3 : 8
    if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < dead) return
    if (!drag.moved) {
      drag.moved = true
      syncQuick()
    }
    const k = 1 / (scale * MM),
      dx = (e.clientX - drag.sx) * k,
      dy = (e.clientY - drag.sy) * k
    const el = drag.el,
      s = drag.start
    // Calamita (Alt/Option held = free); within SNAP_PX screen px.
    const tg = e.altKey ? null : drag.targets,
      tol = SNAP_PX * k
    let guides: Guide[] = []
    if (drag.mode === 'move') {
      let nx = s.x + dx,
        ny = s.y + dy
      if (tg) {
        const r = snapMove(aabb({ x: nx, y: ny, w: s.w, h: drag.hmm }, s.rot || 0), tg, tol)
        nx += r.dx
        ny += r.dy
        guides = r.guides
      }
      el.x = guides.some((g) => g.axis === 'x') ? r2(nx) : r1(nx)
      el.y = guides.some((g) => g.axis === 'y') ? r2(ny) : r1(ny)
    } else if (drag.mode === 'resize') {
      const a = (-(s.rot || 0) * Math.PI) / 180
      const lx = dx * Math.cos(a) - dy * Math.sin(a),
        ly = dx * Math.sin(a) + dy * Math.cos(a)
      el.w = Math.max(3, r1(s.w + lx))
      if (el.type === 'image' && s.type === 'image') el.h = r1((el.w * s.h) / s.w)
      else if (el.type === 'tape' || el.type === 'box') el.h = Math.max(2, r1((s as TapeEl | BoxEl).h + ly))
      else if (el.type === 'text' && s.type === 'text' && e.shiftKey) el.size = r1(clamp((s.size * el.w) / s.w, 1, 80))
      // Snap the moving edges of an unrotated box (a text's size follows its width only with Shift: no snap).
      const straight = Math.abs((((s.rot || 0) % 360) + 360) % 360) < 0.5
      if (tg && straight && !(el.type === 'text' && e.shiftKey)) {
        const hh = 'h' in el ? el.h : drag.hmm
        const r = snapResize({ x: s.x, y: s.y, w: el.w, h: hh }, tg, tol, {
          bottom: el.type === 'tape' || el.type === 'box',
          ratio: el.type === 'image' && s.type === 'image' ? s.h / s.w : undefined,
        })
        guides = r.guides
        if (guides.length) {
          el.w = Math.max(3, r2(r.w))
          if (el.type !== 'text') el.h = Math.max(2, r2(r.h))
        }
      }
    } else if (drag.mode === 'sx' || drag.mode === 'sy' || drag.mode === 'skew') {
      if (el.type !== 'text' || s.type !== 'text') return
      // Element frame (undo the rotation), as for resize.
      const a = (-(s.rot || 0) * Math.PI) / 180
      const lx = dx * Math.cos(a) - dy * Math.sin(a),
        ly = dx * Math.sin(a) + dy * Math.cos(a)
      if (drag.mode === 'sx') stretch(el, s, 'x', Math.max(1, s.w + lx) / s.w)
      else if (drag.mode === 'sy') stretch(el, s, 'y', Math.max(1, drag.hmm + ly) / Math.max(1, drag.hmm))
      else setSkew(el, skewFromDrag(s.skewX ?? 0, lx, drag.hmm, e.shiftKey))
    } else {
      // The pointer's turn around the centre since the press, wherever the handle sits (corner with a mouse,
      // on a stem with a finger): no jump at the start.
      const deg = (x: number, y: number) => (Math.atan2(y - drag!.cy, x - drag!.cx) * 180) / Math.PI
      let ang = (s.rot || 0) + deg(e.clientX, e.clientY) - deg(drag.sx, drag.sy)
      ang = ((((ang + 180) % 360) + 360) % 360) - 180
      el.rot = e.shiftKey ? Math.round(ang / 15) * 15 : Math.round(tg ? snapAngle(ang) : ang)
    }
    applyElStyle(drag.node, el)
    showSnap(guides)
  })
  // Every press ends here: the quick bar comes back where the element now is.
  const endDrag = (e: PointerEvent) => {
    endPress(e)
    syncQuick()
  }
  const endPress = (e: PointerEvent) => {
    touches.delete(e.pointerId)
    if (gesture) return endGesture(e, gesture)
    if (sheetDrag) {
      const { dy, moved, box } = sheetDrag
      sheetDrag = null
      box.style.translate = ''
      if (!moved) setSheet(sheet, sheetSize === 'half' ? 'full' : 'half')
      else if (dy > 60) setSheet(sheetSize === 'full' ? sheet : 'none', 'half')
      else if (dy < -40) setSheet(sheet, 'full')
      return
    }
    const d = drag
    drag = null
    if (!d) return
    showSnap([])
    if (d.moved) {
      lastTap = null
      pushHistory(d.snap)
      save()
      flipRotate()
      renderPanel()
      renderNavSoon()
      return
    }
    // Touch/pen: taps are handled on pointerup so iOS treats a text's focus as user-initiated (keyboard).
    if (e.type !== 'pointerup' || d.pointerType === 'mouse') return
    const f = findEl(d.el.id)
    if (f) tapped(d.el, f.pi, e.clientX, e.clientY, d.stack, false)
  }
  on(window, 'pointerup', endDrag)
  on(window, 'pointercancel', endDrag)

  stage.addEventListener(
    'dblclick',
    (e) => {
      const elD = (e.target as HTMLElement).closest<HTMLElement>('.z-spread .el-text')
      if (elD) editText(elD, { x: e.clientX, y: e.clientY })
    },
    { signal },
  )

  // Drops land anywhere in the editor (page, panels, thumbnails). While the zine is mounted the window also
  // swallows drops, so a near miss never makes the browser open the image in place of the app.
  const hasFiles = (e: DragEvent) =>
    [...(e.dataTransfer?.types ?? [])].some((t) => t === 'Files' || t === 'text/uri-list')
  on(window, 'dragover', (e) => {
    if (!hasFiles(e)) return
    e.preventDefault()
    if (e.dataTransfer) e.dataTransfer.dropEffect = root.contains(e.target as Node) ? 'copy' : 'none'
  })
  on(window, 'drop', (e) => {
    if (!hasFiles(e)) return
    e.preventDefault()
    if (!root.contains(e.target as Node)) return
    const pageD = (e.target as HTMLElement).closest<HTMLElement>('.z-spread .page')
    const pi = pageD ? +(pageD.dataset.pi ?? 0) : selPage
    const files = [...(e.dataTransfer?.files ?? [])]
    if (files.length) return void addImageFiles(files, pi)
    // An image dragged from another web page: only a URL comes along. Fetch it if the site allows (CORS).
    const url = e.dataTransfer
      ?.getData('text/uri-list')
      .split('\n')
      .find((l) => l && !l.startsWith('#'))
    if (!url) return
    void fetch(url)
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
      .then((b) =>
        addImageFiles([new File([b], url.split('/').pop()?.split('?')[0] || 'immagine', { type: b.type })], pi),
      )
      .catch(() => alert("Questo sito non lascia copiare l'immagine: salvala sul computer e trascina il file."))
  })
  // Focus somewhere in the dashboard outside the editor (palette, dialogs): leave keys and paste alone.
  const focusElsewhere = () => {
    const a = document.activeElement
    return !!a && a !== document.body && !root.contains(a)
  }
  on(window, 'paste', (e) => {
    if (editing || focusElsewhere() || /INPUT|TEXTAREA/.test(document.activeElement?.tagName ?? '')) return
    const files = [...(e.clipboardData?.items ?? [])].filter((i) => i.kind === 'file').map((i) => i.getAsFile())
    if (files.length) {
      e.preventDefault()
      void addImageFiles(files)
    }
  })

  on(window, 'keydown', (e) => {
    if (
      editing ||
      focusElsewhere() ||
      /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName ?? '') ||
      printDlg.open ||
      progDlg.open
    )
      return
    const mod = e.metaKey || e.ctrlKey
    const key = e.key.toLowerCase()
    if (mod && key === 'z') {
      e.preventDefault()
      if (e.shiftKey) redo()
      else undo()
      return
    }
    if (mod && key === 'y') {
      e.preventDefault()
      redo()
      return
    }
    if (mod && key === 'd') {
      e.preventDefault()
      duplicate()
      return
    }
    if (mod && key === 'p') {
      e.preventDefault()
      openPrint()
      return
    }
    if (mod) return
    if (e.key === 'PageDown') {
      goPage(1)
      return
    }
    if (e.key === 'PageUp') {
      goPage(-1)
      return
    }
    if (e.key === 'Escape') {
      sel = null
      render()
      return
    }
    const f = sel && findEl(sel)
    if (!f) return
    if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault()
      removeSel()
      return
    }
    const step = e.shiftKey ? 5 : 1
    const mv = ({ ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] } as const)[
      e.key as 'ArrowLeft'
    ]
    if (mv) {
      e.preventDefault()
      liveChange(() => {
        f.el.x = r1(f.el.x + mv[0])
        f.el.y = r1(f.el.y + mv[1])
      })
    }
  })

  const relayout = () => {
    if (disposed) return
    const changed = applyMode()
    layoutRoot()
    if (changed) render()
    else layoutStage()
  }
  on(window, 'resize', relayout)
  on(window, 'online', relayout)
  on(window, 'offline', relayout)
  // The stage also changes size without a window resize (dashboard sidebar collapsing).
  const ro = new ResizeObserver(() => {
    layoutStage()
    if (editing) followCaret()
  })
  ro.observe(stage)
  window.visualViewport?.addEventListener('resize', relayout, { signal })
  window.visualViewport?.addEventListener('scroll', relayout, { signal })
  on(window, 'afterprint', () => {
    printRoot.innerHTML = ''
  })
  // Flush the debounced save when the tab is hidden or closed (iOS kills background PWAs).
  on(window, 'pagehide', flushSave)
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && flushSave(), {
    signal,
  })

  /* ---------- boot ---------- */
  // Touch: no auto-zoom when an input or the page text gets focus (iOS still allows pinch-zoom).
  const vpMeta = document.querySelector<HTMLMetaElement>('meta[name="viewport"]')
  const vpPrev = vpMeta?.content
  if (vpMeta && isTouchDevice() && !/maximum-scale/.test(vpPrev ?? '')) vpMeta.content = `${vpPrev}, maximum-scale=1`
  applyMode()
  layoutRoot()
  render()
  const boot = async () => {
    try {
      await store.open()
      if (disposed) return store.close()
      const saved = await store.get<Partial<ZineDoc>>('zine')
      if (disposed) return
      // Only take the saved zine if the user has not started editing in the meantime.
      if (saved && !past.length) {
        zine = loadDoc(saved)
        afterLoad()
      }
    } catch (e) {
      console.warn('IndexedDB non disponibile', e)
    }
  }
  void boot()
  void Promise.all(FONT_FACES.map((f) => document.fonts.load(f).catch(() => []))).then(() => {
    if (!disposed) render()
  })

  return () => {
    disposed = true
    if (saveTimer) flushSave()
    if (liveTimer) clearTimeout(liveTimer)
    clearTimeout(navTimer)
    clearTimeout(followTimer)
    cancelAnimationFrame(followFrame)
    if (vpMeta && vpPrev != null) vpMeta.content = vpPrev
    ac.abort()
    ro.disconnect()
    if (printDlg.open) printDlg.close()
    if (progDlg.open) progDlg.close()
    if (newDlg.open) newDlg.close()
    store.close()
    printRoot.remove()
    pdfRoot.remove()
    pageStyle.remove()
    document.documentElement.classList.remove('zine-mounted')
    root.innerHTML = ''
  }
}
