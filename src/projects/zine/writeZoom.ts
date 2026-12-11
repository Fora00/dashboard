// Zoom while writing (T14), the pure maths. On the phone a text is usually a few screen px tall at the fit
// zoom: writing zooms the page area so the text's font reads at ~17 screen px and pans so the caret line sits
// in the free area between the top of the stage and the style bar (above the keyboard). Coordinates: `s` is
// the spread's scale, `origin` where the spread sits at that scale with no pan (stage px), positions on the
// spread are unscaled px (u); a point lands at origin + pan + u * s.

/** Screen px the font of the text being written should read at. */
export const WRITE_PX = 17
/** Most zoom writing goes to (on top of the fit scale). */
export const WRITE_MAX = 6

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

/** The view zoom for writing a text whose font is `fontPx` unscaled px: never below the current zoom `vz`,
 *  at most `max` (unless already past it). */
export function writeZoom(fontPx: number, baseScale: number, vz: number, max = WRITE_MAX, target = WRITE_PX) {
  if (!(fontPx > 0) || !(baseScale > 0)) return vz
  return clamp(target / (fontPx * baseScale), vz, Math.max(vz, max))
}

/** Vertical pan that puts the caret line (centre `caret`, unscaled) in the middle of the free area [top, bottom]. */
export function panY(caret: number, s: number, origin: number, top: number, bottom: number) {
  return (top + bottom) / 2 - origin - caret * s
}

/** Horizontal pan: the text box [x0, x1] centred when it fits in `width` (minus `pad` each side); a wider
 *  box starts at `pad`, unless that leaves the caret off the right, then the caret sits at two thirds. */
export function panX(x0: number, x1: number, caret: number, s: number, origin: number, width: number, pad = 12) {
  const w = (x1 - x0) * s
  if (w <= width - 2 * pad) return (width - w) / 2 - origin - x0 * s
  let v = pad - origin - x0 * s
  const cx = origin + v + caret * s
  if (cx > width - pad) v += (width * 2) / 3 - cx
  return v
}

/** How far to move the view so [a, b] (screen) is inside [lo, hi]: 0 when it already is, else the move that
 *  centres it there (typing on gets room before the next move). */
export function recentre(a: number, b: number, lo: number, hi: number) {
  if (a >= lo && b <= hi) return 0
  return (lo + hi) / 2 - (a + b) / 2
}
