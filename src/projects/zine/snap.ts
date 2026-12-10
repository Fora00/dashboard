// Calamita (T13): snapping while moving, resizing and rotating an element. Pure maths in page mm; the
// editor turns the ~8 screen px tolerance into mm at the current zoom and draws the returned guide lines.

/** An axis-aligned box in page mm. */
export interface Box {
  x: number
  y: number
  w: number
  h: number
}
/** Lines an edge or centre may snap to: x = vertical lines, y = horizontal lines (page mm). */
export interface Targets {
  xs: number[]
  ys: number[]
}
/** A guide line to draw: `x` = a vertical line at that x, `y` = a horizontal line at that y. */
export interface Guide {
  axis: 'x' | 'y'
  at: number
}

/** Snap tolerance in screen px (moving and resizing). */
export const SNAP_PX = 8
/** Rotation: right angles within this many degrees… */
export const SNAP_RIGHT_DEG = 4
/** …and the other 15° steps within this many (smaller, so slightly crooked cut-outs stay possible). */
export const SNAP_STEP_DEG = 2

/** The axis-aligned bounding box of `b` rotated by `rot` degrees around its centre. */
export function aabb(b: Box, rot = 0): Box {
  const a = (rot * Math.PI) / 180
  const c = Math.abs(Math.cos(a)),
    s = Math.abs(Math.sin(a))
  const w = b.w * c + b.h * s,
    h = b.w * s + b.h * c
  const cx = b.x + b.w / 2,
    cy = b.y + b.h / 2
  return { x: cx - w / 2, y: cy - h / 2, w, h }
}

/**
 * Lines on a page: its edges and centre lines, the margin guides (insets from each edge) and the edges and
 * centres of the other elements' boxes.
 */
export function pageTargets(
  page: { w: number; h: number },
  margins: { top: number; bottom: number; left: number; right: number } | null,
  others: readonly Box[],
): Targets {
  const xs = [0, page.w / 2, page.w],
    ys = [0, page.h / 2, page.h]
  if (margins) {
    xs.push(margins.left, page.w - margins.right)
    ys.push(margins.top, page.h - margins.bottom)
  }
  for (const o of others) {
    xs.push(o.x, o.x + o.w / 2, o.x + o.w)
    ys.push(o.y, o.y + o.h / 2, o.y + o.h)
  }
  return { xs, ys }
}

/** The nearest target to any of `edges` within `tol`: the offset to add, or null. */
function nearest(edges: readonly number[], targets: readonly number[], tol: number): number | null {
  let best: number | null = null
  for (const e of edges)
    for (const t of targets) {
      const d = t - e
      if (Math.abs(d) <= tol && (best === null || Math.abs(d) < Math.abs(best))) best = d
    }
  return best
}

/** Every target some edge sits on (after snapping), one guide per line. */
function hits(axis: 'x' | 'y', edges: readonly number[], targets: readonly number[]): Guide[] {
  const out: Guide[] = []
  for (const t of targets)
    if (edges.some((e) => Math.abs(e - t) < 1e-6) && !out.some((g) => Math.abs(g.at - t) < 1e-6))
      out.push({ axis, at: t })
  return out
}

const xEdges = (b: Box) => [b.x, b.x + b.w / 2, b.x + b.w]
const yEdges = (b: Box) => [b.y, b.y + b.h / 2, b.y + b.h]

/**
 * Moving: the box's left/centre/right and top/middle/bottom snap to the nearest target within `tol` (mm), each
 * axis on its own. Returns the offset to add to the position and the guide lines that now match.
 */
export function snapMove(b: Box, t: Targets, tol: number): { dx: number; dy: number; guides: Guide[] } {
  const dx = nearest(xEdges(b), t.xs, tol) ?? 0,
    dy = nearest(yEdges(b), t.ys, tol) ?? 0
  const m = { ...b, x: b.x + dx, y: b.y + dy }
  return {
    dx,
    dy,
    guides: [...hits('x', xEdges(m), t.xs), ...hits('y', yEdges(m), t.ys)],
  }
}

/**
 * Resizing from the bottom-right corner of an unrotated box: the right edge (and the bottom one if `bottom`)
 * snaps. With `ratio` (h = w * ratio, images) the nearer of the two snaps wins and sets both sides.
 */
export function snapResize(
  b: Box,
  t: Targets,
  tol: number,
  opt: { bottom?: boolean; ratio?: number | undefined } = {},
): { w: number; h: number; guides: Guide[] } {
  const right = nearest([b.x + b.w], t.xs, tol)
  const bottom = opt.bottom || opt.ratio ? nearest([b.y + b.h], t.ys, tol) : null
  let w = b.w,
    h = b.h
  if (opt.ratio) {
    if (right !== null && (bottom === null || Math.abs(right) <= Math.abs(bottom))) {
      w = b.w + right
      h = w * opt.ratio
    } else if (bottom !== null) {
      h = b.h + bottom
      w = h / opt.ratio
    }
  } else {
    if (right !== null) w = b.w + right
    if (bottom !== null && opt.bottom) h = b.h + bottom
  }
  const guides = [...hits('x', [b.x + w], t.xs), ...(opt.bottom || opt.ratio ? hits('y', [b.y + h], t.ys) : [])]
  return { w, h, guides }
}

/** Rotation: right angles within SNAP_RIGHT_DEG, other multiples of 15° within SNAP_STEP_DEG. */
export function snapAngle(deg: number, right = SNAP_RIGHT_DEG, step = SNAP_STEP_DEG): number {
  const r = Math.round(deg / 90) * 90
  if (Math.abs(deg - r) <= right) return r
  const s = Math.round(deg / 15) * 15
  if (Math.abs(deg - s) <= step) return s
  return deg
}
