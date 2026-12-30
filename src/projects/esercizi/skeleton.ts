import type { Limb, Pt } from './types'

// Fixed bone lengths, so the figure keeps the same proportions in every drawing.
export const ARM = [19, 19] as const
export const LEG = [30, 30] as const
export const TORSO = 36
export const FLOOR = 128

/** Kettlebell: from the hand to the middle of the ball, and the ball's radius. */
export const BELL = { reach: 12, r: 8 } as const

export const bellBall = ({ at, angle = 90 }: { at: Pt; angle?: number }): Pt => {
  const t = (angle * Math.PI) / 180
  return [at[0] + BELL.reach * Math.cos(t), at[1] + BELL.reach * Math.sin(t)]
}

export const dist = (a: Pt, b: Pt) => Math.hypot(b[0] - a[0], b[1] - a[1])

/** Elbow or knee between `from` and the limb's end, for two bones of fixed length. */
export function jointOf(from: Pt, limb: Limb, [a, b]: readonly [number, number]): Pt {
  if (limb.joint) return limb.joint
  const d = Math.max(dist(from, limb.end), 0.001)
  // Almost at full reach = meant to be straight: without this the last few units show as a bent knee.
  if (d > (a + b) * 0.9) return [(from[0] + limb.end[0]) / 2, (from[1] + limb.end[1]) / 2]
  const ux = (limb.end[0] - from[0]) / d
  const uy = (limb.end[1] - from[1]) / d
  const along = (a * a - b * b + d * d) / (2 * d)
  const off = Math.sqrt(Math.max(a * a - along * along, 0))
  // The perpendicular that points right on screen (down when the limb is vertical-free).
  const flip = -uy > 0 || (uy === 0 && ux < 0) ? 1 : -1
  const side = limb.bend === 'right' ? flip : -flip
  return [from[0] + ux * along + -uy * off * side, from[1] + uy * along + ux * off * side]
}
