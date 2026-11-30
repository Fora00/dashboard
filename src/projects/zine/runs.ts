// Per-word style (T11c): a text element may carry `runs`, ordered segments of its text each with an optional
// font, colour, size (em multiplier), bold and underline. `text` always stays the plain concatenation of the
// runs (the textarea, ransom letters and anything else that reads plain text keep working), and a text
// without `runs` is exactly the text from before T11c. Runs are kept normalised: no empty runs, no two
// neighbours with the same style, and no `runs` at all once nothing in them is styled.
//
// Rendering (editor.ts, same DOM for print, inline CSS that Scarica PDF copies): each run is a span with
// runCss(). The whole-element styles (T11a spacing/outline/shadow/uppercase, T11b deform) sit on the .txt
// around the spans, so they apply on top of the runs.
//
// Ransom ("Lettera anonima"): every letter keeps its random font, cut-out, size, tilt and case (the random
// draws do not depend on the runs, so styling a word never reshuffles the letters). On top of that a run's
// size multiplies the letter's random size, bold and underline apply, and its colour is the ink of those
// letters: the letter colour on light cut-outs, the cut-out itself on the inverted (ink) ones. The run font
// is ignored: a single font would undo the point of ransom letters. The font is kept in the doc, so switching
// the element to another font shows it again.

export interface RunStyle {
  /** Font key (FONTS in editor.ts, never 'ransom'). */
  font?: string
  /** Palette colour key (as TextEl.color). */
  color?: string
  /** Size relative to the element's font size (1 = same). */
  size?: number
  bold?: boolean
  underline?: boolean
}
export interface Run extends RunStyle {
  text: string
}

/** Style fields to set; undefined (or false) removes one. */
export type RunPatch = { [K in keyof RunStyle]?: RunStyle[K] | undefined }

export const RUN_KEYS = ['font', 'color', 'size', 'bold', 'underline'] as const
/** Steps for "Più grande" / "Più piccolo". */
export const RUN_SIZES = [0.5, 0.6, 0.75, 0.85, 1, 1.25, 1.5, 2, 2.5, 3, 4] as const
const SIZE_MIN = RUN_SIZES[0]
const SIZE_MAX = RUN_SIZES[RUN_SIZES.length - 1]!

/** Only the valid, non-default style fields of s. */
export function cleanStyle(s: RunPatch): RunStyle {
  const o: RunStyle = {}
  if (typeof s.font === 'string' && s.font && s.font !== 'ransom') o.font = s.font
  if (typeof s.color === 'string' && s.color) o.color = s.color
  if (typeof s.size === 'number' && Number.isFinite(s.size)) {
    const v = Math.round(Math.min(SIZE_MAX, Math.max(SIZE_MIN, s.size)) * 100) / 100
    if (v !== 1) o.size = v
  }
  if (s.bold === true) o.bold = true
  if (s.underline === true) o.underline = true
  return o
}

const styleOf = (r: Run): RunStyle => cleanStyle(r)
export function sameStyle(a: RunStyle, b: RunStyle) {
  const x = cleanStyle(a),
    y = cleanStyle(b)
  return RUN_KEYS.every((k) => x[k] === y[k])
}
export const isStyled = (s: RunStyle) => RUN_KEYS.some((k) => cleanStyle(s)[k] !== undefined)

/** Clean styles, drop empty runs, merge neighbours with the same style. */
export function normalizeRuns(runs: readonly Run[]): Run[] {
  const out: Run[] = []
  for (const r of runs) {
    if (typeof r?.text !== 'string' || !r.text) continue
    const st = styleOf(r)
    const last = out[out.length - 1]
    if (last && sameStyle(last, st)) last.text += r.text
    else out.push({ text: r.text, ...st })
  }
  return out
}

export const plainOf = (runs: readonly Run[]) => runs.map((r) => r.text).join('')
export const hasRunStyle = (runs: readonly Run[]) => runs.some(isStyled)

interface RichText {
  text: string
  runs?: Run[]
}

/** The runs of a text element (one unstyled run for a plain text). */
export function runsOf(el: RichText): Run[] {
  return el.runs?.length ? el.runs.map((r) => ({ ...r })) : el.text ? [{ text: el.text }] : []
}

/** Stores runs on the element: normalised, `text` kept in sync, `runs` dropped when nothing is styled. */
export function setRuns(el: RichText, runs: readonly Run[]) {
  const n = normalizeRuns(runs)
  el.text = plainOf(n)
  if (hasRunStyle(n)) el.runs = n
  else delete el.runs
}

/** A doc from disk (.json or IndexedDB): keeps only valid runs; the runs win over a `text` that disagrees. */
export function fixRuns(el: RichText) {
  if (!Array.isArray(el.runs)) {
    delete el.runs
    return
  }
  setRuns(el, el.runs)
}

/** Splits so that a run boundary falls at each offset (offsets clamped to the text). */
export function splitAt(runs: readonly Run[], ...offsets: number[]): Run[] {
  let out = runs.map((r) => ({ ...r }))
  for (const off of offsets) {
    const next: Run[] = []
    let pos = 0
    for (const r of out) {
      const end = pos + r.text.length
      if (off > pos && off < end) {
        next.push({ ...r, text: r.text.slice(0, off - pos) }, { ...r, text: r.text.slice(off - pos) })
      } else next.push(r)
      pos = end
    }
    out = next
  }
  return out
}

/** Applies fn to the style of every character in [a, b) and returns the normalised runs. */
export function mapRange(runs: readonly Run[], a: number, b: number, fn: (s: RunStyle) => RunPatch): Run[] {
  if (b < a) [a, b] = [b, a]
  if (a === b) return normalizeRuns(runs)
  let pos = 0
  const out = splitAt(runs, a, b).map((r) => {
    const start = pos
    pos += r.text.length
    return start >= a && start < b ? { text: r.text, ...cleanStyle(fn(styleOf(r))) } : r
  })
  return normalizeRuns(out)
}

/** Sets (or, with undefined/false, removes) style fields on [a, b). */
export function applyStyle(runs: readonly Run[], a: number, b: number, patch: RunPatch): Run[] {
  return mapRange(runs, a, b, (s) => ({ ...s, ...patch }))
}

/** Removes every style field on [a, b). */
export const clearStyle = (runs: readonly Run[], a: number, b: number) => mapRange(runs, a, b, () => ({}))

/** Runs that cover [a, b) (whole runs, for "is all of it bold?" questions). */
function covering(runs: readonly Run[], a: number, b: number) {
  if (b < a) [a, b] = [b, a]
  let pos = 0
  return runs.filter((r) => {
    const start = pos
    pos += r.text.length
    return pos > a && start < b
  })
}

/** True when every character of [a, b) has the flag (drives the toggle buttons). */
export function allHave(runs: readonly Run[], a: number, b: number, k: 'bold' | 'underline') {
  const c = covering(runs, a, b)
  return c.length > 0 && c.every((r) => r[k] === true)
}

/** The value of k shared by all of [a, b), or undefined when mixed or unset. */
export function commonValue<K extends 'font' | 'color'>(runs: readonly Run[], a: number, b: number, k: K) {
  const c = covering(runs, a, b)
  const v = c[0]?.[k]
  return c.every((r) => r[k] === v) ? v : undefined
}

/** One step bigger (dir 1) or smaller (-1) from the current size. */
export function stepSize(size: number | undefined, dir: 1 | -1) {
  const s = size ?? 1
  if (dir > 0) return RUN_SIZES.find((v) => v > s + 1e-6) ?? SIZE_MAX
  return [...RUN_SIZES].reverse().find((v) => v < s - 1e-6) ?? SIZE_MIN
}

/**
 * The runs after the plain text became `next` (textarea edits): the common prefix and suffix keep their
 * styles; the new middle takes the style of the first character it replaces, or, for a pure insertion, of
 * the character before it (the one after it at the very start), as typing does.
 */
export function replaceText(runs: readonly Run[], next: string): Run[] {
  const prev = plainOf(runs)
  if (prev === next) return normalizeRuns(runs)
  let p = 0
  while (p < prev.length && p < next.length && prev[p] === next[p]) p++
  let s = 0
  while (s < prev.length - p && s < next.length - p && prev[prev.length - 1 - s] === next[next.length - 1 - s]) s++
  const e = prev.length - s
  const parts = splitAt(runs, p, e)
  const head: Run[] = [],
    mid: Run[] = [],
    tail: Run[] = []
  let pos = 0
  for (const r of parts) {
    const start = pos
    pos += r.text.length
    ;(start < p ? head : start < e ? mid : tail).push(r)
  }
  const from = mid[0] ?? head[head.length - 1] ?? tail[0]
  const inherit = from ? styleOf(from) : {}
  return normalizeRuns([...head, { text: next.slice(p, next.length - s), ...inherit }, ...tail])
}

/** [a, b) of the word around offset (letters and digits, no spaces); [o, o] when there is none. */
export function wordAt(text: string, offset: number): [number, number] {
  const isW = (c: string | undefined) => !!c && !/\s/.test(c)
  let a = offset,
    b = offset
  while (a > 0 && isW(text[a - 1])) a--
  while (b < text.length && isW(text[b])) b++
  return [a, b]
}

/** Inline CSS for a run's span; `color` maps a palette key, `font` a font key to its CSS. */
export function runCss(
  r: RunPatch,
  color: (k: string) => string,
  font: (k: string) => Partial<CSSStyleDeclaration> | undefined,
): Partial<CSSStyleDeclaration> {
  const css: Partial<CSSStyleDeclaration> = {}
  if (r.font) Object.assign(css, font(r.font))
  if (r.color) css.color = color(r.color)
  if (r.size && r.size !== 1) css.fontSize = `${r.size}em`
  if (r.bold) css.fontWeight = '700'
  if (r.underline) {
    css.textDecorationLine = 'underline'
    css.textDecorationThickness = '0.07em'
    css.textUnderlineOffset = '0.14em'
  }
  return css
}

/* ---------- editing: DOM pieces <-> plain offsets ---------- */

/** One piece of the edited text in document order: a text node, a <br>, or the line break before a block. */
export interface Piece<N = unknown> {
  node: N
  start: number
  text: string
  /** Style from the nearest styled ancestor; null = none known (inherits from its neighbours). */
  style: RunStyle | null
}

/** Runs from the pieces; unknown styles take the previous piece's style (or the next one's at the start). */
export function runsFromPieces(pieces: readonly Piece[]): Run[] {
  const known = pieces.map((p) => p.style)
  for (let i = 0; i < known.length; i++) if (!known[i] && i > 0) known[i] = known[i - 1]!
  for (let i = known.length - 1; i >= 0; i--) if (!known[i] && i < known.length - 1) known[i] = known[i + 1]!
  const runs: Run[] = pieces.map((p, i) => ({ ...cleanStyle(known[i] ?? {}), text: p.text }))
  // The browser's trailing <br> / newline of a contenteditable is not part of the text (as innerText before).
  const last = runs[runs.length - 1]
  if (last?.text.endsWith('\n')) last.text = last.text.slice(0, -1)
  return normalizeRuns(runs)
}
