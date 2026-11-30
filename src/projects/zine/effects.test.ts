import { describe, expect, it } from 'vitest'
import {
  clampCurve,
  clampSmudge,
  clearEffects,
  curveLayout,
  effectsOf,
  fixEffects,
  hasEffects,
  setCurve,
  setSmudge,
  setVertical,
  smudgeCss,
  smudgeOf,
  type Glyph,
  type TextEffects,
} from './effects'

/** A straight line of n letters 10px wide, 20px tall, starting at x = 0, on line `line` (20px apart). */
const row = (n: number, line = 0): Glyph[] =>
  Array.from({ length: n }, (_, i) => ({ cx: i * 10 + 5, cy: 10 + line * 20, w: 10, h: 20, line }))

describe('zine text effects', () => {
  it('a text without the fields has no effects', () => {
    expect(effectsOf({})).toEqual({ curve: 0, vertical: false, smudge: 0 })
    expect(hasEffects({})).toBe(false)
    expect(hasEffects({ curve: 0, smudge: 0, vertical: false })).toBe(false)
  })

  it('clamps curve and smudge', () => {
    expect(clampCurve(500)).toBe(360)
    expect(clampCurve(-999)).toBe(-360)
    expect(clampCurve(12.6)).toBe(13)
    expect(clampCurve(NaN)).toBe(0)
    expect(clampSmudge(2)).toBe(1)
    expect(clampSmudge(-1)).toBe(0)
    expect(clampSmudge(0.333)).toBe(0.33)
    expect(clampSmudge(Infinity)).toBe(0)
  })

  it('curve and vertical exclude each other; neutral values are dropped', () => {
    const e: TextEffects = {}
    setVertical(e, true)
    expect(e).toEqual({ vertical: true })
    setCurve(e, 90)
    expect(e).toEqual({ curve: 90 })
    setVertical(e, true)
    expect(e).toEqual({ vertical: true })
    setVertical(e, false)
    setCurve(e, 0)
    setSmudge(e, 0)
    expect(e).toEqual({})
    // A doc with both shows the curve.
    expect(effectsOf({ curve: 30, vertical: true })).toMatchObject({ curve: 30, vertical: false })
  })

  it('fixes a doc from disk and clears back to plain', () => {
    const el = { text: 'x', curve: 'a', vertical: 'yes', smudge: 3 } as unknown as TextEffects & { text: string }
    fixEffects(el)
    expect(el).toEqual({ text: 'x', smudge: 1 })
    const both: TextEffects & { text: string } = { text: 'x', curve: 400, vertical: true, smudge: 0 }
    fixEffects(both)
    expect(both).toEqual({ text: 'x', curve: 360 })
    const back = JSON.parse(JSON.stringify({ ...both, smudge: 0.5 })) as typeof both
    expect(hasEffects(back)).toBe(true)
    clearEffects(back)
    expect(back).toEqual({ text: 'x' })
  })

  it('smudge is deterministic per seed and letter, off at 0', () => {
    expect(smudgeOf(42, 3, 0)).toBeNull()
    const a = smudgeOf(42, 3, 0.8)
    expect(a).toEqual(smudgeOf(42, 3, 0.8))
    expect(a).not.toEqual(smudgeOf(42, 4, 0.8))
    expect(a).not.toEqual(smudgeOf(43, 3, 0.8))
    // Bounded by the intensity.
    for (let i = 0; i < 200; i++) {
      const j = smudgeOf(7, i, 1)!
      expect(Math.abs(j.dx)).toBeLessThanOrEqual(0.06)
      expect(Math.abs(j.rot)).toBeLessThanOrEqual(7)
      expect(j.blur).toBeGreaterThanOrEqual(0)
      expect(j.blur).toBeLessThanOrEqual(0.035)
      expect(j.opacity).toBeGreaterThanOrEqual(0.3)
      expect(j.opacity).toBeLessThanOrEqual(1)
    }
    const css = smudgeCss({ dx: 0.01, dy: -0.02, rot: 3, blur: 0, opacity: 1 })
    expect(css).toEqual({ transform: 'translate(0.01em, -0.02em) rotate(3deg)', filter: '', opacity: '' })
  })

  it('no curve = no layout', () => {
    expect(curveLayout(row(5), 0, 100)).toBeNull()
    expect(curveLayout([], 90, 100)).toBeNull()
  })

  it('an arch lifts the middle, a bowl the ends, symmetric and centred', () => {
    const arch = curveLayout(row(9), 120, 200)!
    const ys = arch.placed.map((p, i) => row(9)[i]!.cy + p.dy)
    // Middle letter is highest (smallest y) on an arch.
    expect(Math.min(...ys)).toBe(ys[4])
    expect(ys[0]).toBeCloseTo(ys[8]!, 1)
    expect(arch.placed[0]!.rot).toBeCloseTo(-arch.placed[8]!.rot, 1)
    expect(arch.placed[8]!.rot).toBeGreaterThan(0)
    // Centred in the box.
    const xs = arch.placed.map((p, i) => row(9)[i]!.cx + p.dx)
    expect((xs[0]! + xs[8]!) / 2).toBeCloseTo(100, 1)
    const bowl = curveLayout(row(9), -120, 200)!
    const yb = bowl.placed.map((p, i) => row(9)[i]!.cy + p.dy)
    expect(Math.max(...yb)).toBe(yb[4])
    expect(bowl.placed[8]!.rot).toBeLessThan(0)
    // The curved text is taller than the straight one, and starts at the top padding.
    expect(arch.height).toBeGreaterThan(20)
    const withPad = curveLayout(row(9), 120, 200, 7)!
    expect(withPad.placed[4]!.dy - arch.placed[4]!.dy).toBeCloseTo(7, 1)
  })

  it('a full circle closes: first and last letters meet at the bottom', () => {
    const n = 36
    const c = curveLayout(row(n), 360, 400)!
    const pts = c.placed.map((p, i) => ({ x: row(n)[i]!.cx + p.dx, y: row(n)[i]!.cy + p.dy }))
    const d = Math.hypot(pts[0]!.x - pts[n - 1]!.x, pts[0]!.y - pts[n - 1]!.y)
    expect(d).toBeLessThan(15)
    // Roughly as wide as tall.
    expect(c.height).toBeGreaterThan(100)
  })

  it('a second line sits on a concentric arc, inside an arch', () => {
    const gs = [...row(10, 0), ...row(4, 1)]
    const c = curveLayout(gs, 90, 200)!
    const y = (i: number) => gs[i]!.cy + c.placed[i]!.dy
    // The middle of line 2 is below the middle of line 1.
    expect(y(11)).toBeGreaterThan(y(5))
  })
})
