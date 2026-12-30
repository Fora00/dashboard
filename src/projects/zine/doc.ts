import type { PrintOptions } from './imposition'
import type { TextDeform } from './deform'
import type { TextStyle } from './textStyle'
import { type Margins, DEFAULT_MARGINS, MINI_MARGINS, marginsOf } from './margins'
import { type Run, fixRuns } from './runs'
import { type TextEffects, fixEffects } from './effects'
import { type ZineKind, MINI_PAGES, kindOf } from './kind'
import { uid, seed } from './util'

// The zine document: types, new documents, loading saved ones.

export interface ElBase {
  id: string
  x: number
  y: number
  w: number
  rot: number
  z: number
  /** Livelli (T13): not selectable or movable by touching the page, only from the list. Absent = unlocked. */
  locked?: boolean
}

export interface TextEl extends ElBase, TextStyle, TextDeform, TextEffects {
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

export interface ImageEl extends ElBase {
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

export interface TapeEl extends ElBase {
  type: 'tape'
  h: number
  color: string
}

export interface BoxEl extends ElBase {
  type: 'box'
  h: number
  fill: string
  opacity: number
}

export type El = TextEl | ImageEl | TapeEl | BoxEl

export interface Page {
  bg: 'paper' | 'ink'
  els: El[]
}

export interface ZineDoc {
  v: 1
  /** Booklet (A5, bindable) or mini (one A4 sheet, 8 pages); absent in old docs = booklet (kind.ts). */
  kind?: ZineKind
  /** Made from photos only, one a page (T19): the panel offers the look of all of them at once. */
  photos?: boolean
  /** Photos-only zine: photos shown whole, not cut to fill the page. Absent = full page. */
  wholePhotos?: boolean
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

export const WHITE_PAPER = '#ffffff'

/** White paper, no grain, no tilt: the default of a new zine. */
export const isCleanWhite = (z: { paper: string; dirt: number; crooked: boolean }) =>
  z.paper.toLowerCase() === WHITE_PAPER && z.dirt === 0 && !z.crooked

/** A new text element's words: writing selects them all while they are still untouched (T14). */
export const STARTER_TEXT = 'Scrivi qui'

export function newText(over: Partial<TextEl> = {}): TextEl {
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

export function blankZine(): ZineDoc {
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
export function blankMini(): ZineDoc {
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

export const blankOf = (kind: ZineKind) => (kind === 'mini' ? blankMini() : blankZine())

/** Still as Nuova makes it (ids, letter seeds and print options aside): replacing it loses nothing. */
export function isUntouched(z: ZineDoc) {
  const work = (d: ZineDoc) =>
    JSON.stringify({ ...d, kind: kindOf(d) }, (k, v: unknown) => {
      if (k === 'id' || k === 'seed' || k === 'print') return undefined
      return v && typeof v === 'object' && !Array.isArray(v)
        ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)))
        : v
    })
  return work(z) === work(blankOf(kindOf(z)))
}

/** A saved or opened doc on top of the defaults; docs from before per-side margins carry `margin`/`gutter`. */
export function loadDoc(z: Partial<ZineDoc> & { margin?: number; gutter?: number }): ZineDoc {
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
