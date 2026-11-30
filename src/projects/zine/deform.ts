// Text deform by hand (T11b): stretch/squash (scaleX, scaleY) and skew. All optional on a text element: a doc
// saved before them has none of the fields and renders exactly as before.
//
// The box follows the deformed text, so the selection outline and the handles stay on the letters:
// - scaleY is real layout: the font size is multiplied by it, so the element's auto height grows/shrinks with
//   the text (everything inside a .txt is in em: letter spacing, outline, shadow, block padding, ransom letters).
// - the horizontal part left over (scaleX / scaleY) is a CSS scaleX on the .txt, laid out at width
//   w * scaleY / scaleX so that, once scaled, it is exactly the element width w again. Stretching therefore
//   changes w together with scaleX (stretch() and setScale() keep w / scaleX constant), so the lines wrap the
//   same way and the box is the stretched text.
// - skew leans the text around its vertical centre; the top and bottom corners lean out of the box by
//   height/2 * tan(skew), like a rotated ransom letter does (the box keeps the upright footprint).
// Result: layout at (size * sy, width w * sy / sx) scaled by sx / sy horizontally == the plain text scaled by
// (sx, sy). Plain CSS on the .txt node: editor, print (same DOM) and Scarica PDF (modern-screenshot clones the
// computed styles) draw the same thing.

export interface TextDeform {
  /** Horizontal stretch (1 = none). */
  scaleX?: number
  /** Vertical stretch (1 = none). */
  scaleY?: number
  /** Lean, degrees: positive leans the top to the left (CSS skewX). */
  skewX?: number
}

export const SCALE_MIN = 0.2
export const SCALE_MAX = 4
export const SKEW_MAX = 60
export const DEFORM_KEYS = ['scaleX', 'scaleY', 'skewX'] as const

const r2 = (n: number) => Math.round(n * 100) / 100
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
export const clampScale = (v: number) => r2(clamp(Number.isFinite(v) ? v : 1, SCALE_MIN, SCALE_MAX))
export const clampSkew = (v: number) => Math.round(clamp(Number.isFinite(v) ? v : 0, -SKEW_MAX, SKEW_MAX))

/** The three values with defaults (identity when unset). */
export function deformOf(d: TextDeform) {
  return { sx: d.scaleX ?? 1, sy: d.scaleY ?? 1, skew: d.skewX ?? 0 }
}

export function hasDeform(d: TextDeform) {
  const { sx, sy, skew } = deformOf(d)
  return sx !== 1 || sy !== 1 || skew !== 0
}

/** Inline CSS for the .txt node: font size (mm), layout width and transform. Identity = just the font size. */
export function deformCss(d: TextDeform, w: number, size: number) {
  const { sx, sy, skew } = deformOf(d)
  const f = sx / sy
  const tf: string[] = []
  if (skew) tf.push(`skewX(${skew}deg)`)
  if (f !== 1) tf.push(`scaleX(${+f.toFixed(4)})`)
  return {
    fontSize: `${+(size * sy).toFixed(3)}mm`,
    width: f !== 1 ? `${+(w / f).toFixed(3)}mm` : '',
    transform: tf.join(' '),
    transformOrigin: tf.length ? '0 50%' : '',
  }
}

function put(d: TextDeform, k: 'scaleX' | 'scaleY', v: number) {
  if (v === 1) delete d[k]
  else d[k] = v
}

/** Sets scaleX or scaleY (clamped); horizontal also rescales w so the lines keep wrapping the same way. */
export function setScale(el: TextDeform & { w: number }, axis: 'x' | 'y', v: number) {
  v = clampScale(v)
  if (axis === 'x') {
    el.w = Math.max(1, r2((el.w * v) / (el.scaleX ?? 1)))
    put(el, 'scaleX', v)
  } else put(el, 'scaleY', v)
}

/** Handle drag: the start value times k (k = new size / start size along that axis). */
export function stretch(el: TextDeform & { w: number }, start: TextDeform & { w: number }, axis: 'x' | 'y', k: number) {
  const k0 = axis === 'x' ? 'scaleX' : 'scaleY'
  const s0 = start[k0] ?? 1
  put(el, k0, s0)
  if (axis === 'x') el.w = start.w
  setScale(el, axis, s0 * k)
}

export function setSkew(d: TextDeform, deg: number) {
  const v = clampSkew(deg)
  if (v) d.skewX = v
  else delete d.skewX
}

/**
 * Skew handle drag: the top-centre handle moved by lx mm (element frame) on a text hmm mm tall. With the
 * origin at mid-height the top edge moves by -hmm/2 * tan(skew), so tan(new) = tan(start) - 2 lx / hmm.
 */
export function skewFromDrag(startDeg: number, lx: number, hmm: number, snap = false) {
  const t = Math.tan((startDeg * Math.PI) / 180) - (2 * lx) / Math.max(1, hmm)
  const deg = (Math.atan(t) * 180) / Math.PI
  return clampSkew(snap ? Math.round(deg / 5) * 5 : deg)
}

/** Back to the plain text; w returns to the unstretched width. */
export function clearDeform(el: TextDeform & { w: number }) {
  if (el.scaleX) el.w = Math.max(1, r2(el.w / el.scaleX))
  for (const k of DEFORM_KEYS) delete el[k]
}
