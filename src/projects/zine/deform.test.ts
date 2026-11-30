import { describe, expect, it } from 'vitest'
import {
  SCALE_MAX,
  SCALE_MIN,
  SKEW_MAX,
  clearDeform,
  deformCss,
  hasDeform,
  setScale,
  setSkew,
  skewFromDrag,
  stretch,
  type TextDeform,
} from './deform'

type T = TextDeform & { w: number; text?: string }

describe('zine text deform', () => {
  it('a text without the fields renders as before (font size only)', () => {
    expect(deformCss({}, 80, 10)).toEqual({ fontSize: '10mm', width: '', transform: '', transformOrigin: '' })
    expect(hasDeform({})).toBe(false)
    expect(hasDeform({ scaleX: 1, scaleY: 1, skewX: 0 })).toBe(false)
  })

  it('scaleY is real font size, the rest of scaleX a transform at the compensated width', () => {
    // Plain text scaled (2, 1.5): layout at 1.5x font, width w * 1.5 / 2, scaleX(2 / 1.5).
    const css = deformCss({ scaleX: 2, scaleY: 1.5 }, 80, 10)
    expect(css.fontSize).toBe('15mm')
    expect(css.width).toBe('60mm')
    expect(css.transform).toBe('scaleX(1.3333)')
    expect(css.transformOrigin).toBe('0 50%')
    // Visual width = layout width * factor = the element width.
    expect(60 * (2 / 1.5)).toBeCloseTo(80)
  })

  it('uniform stretch needs no transform, skew comes first in the string', () => {
    expect(deformCss({ scaleX: 2, scaleY: 2 }, 50, 8)).toEqual({
      fontSize: '16mm',
      width: '',
      transform: '',
      transformOrigin: '',
    })
    expect(deformCss({ skewX: -12, scaleX: 0.5 }, 50, 8).transform).toBe('skewX(-12deg) scaleX(0.5)')
  })

  it('horizontal scale moves the width with it, clamped', () => {
    const el: T = { w: 50 }
    setScale(el, 'x', 2)
    expect(el).toEqual({ w: 100, scaleX: 2 })
    setScale(el, 'x', 1)
    expect(el).toEqual({ w: 50 })
    setScale(el, 'y', 99)
    expect(el.scaleY).toBe(SCALE_MAX)
    setScale(el, 'y', 0)
    expect(el.scaleY).toBe(SCALE_MIN)
    setScale(el, 'y', Number.NaN)
    expect(el.scaleY).toBeUndefined()
  })

  it('handle drag stretches from the start values', () => {
    const start: T = { w: 40, scaleX: 2 }
    const el: T = { ...start }
    stretch(el, start, 'x', 1.5)
    expect(el).toEqual({ w: 60, scaleX: 3 })
    stretch(el, start, 'x', 0.5)
    expect(el).toEqual({ w: 20 })
    stretch(el, start, 'y', 0.5)
    expect(el).toEqual({ w: 20, scaleY: 0.5 })
  })

  it('skew: drag the top handle right leans the top right (negative angle), clamped and snapped', () => {
    // 10mm tall, top moved 5mm right: tan = -1 -> -45deg.
    expect(skewFromDrag(0, 5, 10)).toBe(-45)
    expect(skewFromDrag(0, -5, 10)).toBe(45)
    expect(skewFromDrag(0, 1000, 10)).toBe(-SKEW_MAX)
    expect(skewFromDrag(0, 0.9, 10, true)).toBe(-10)
    const d: TextDeform = {}
    setSkew(d, 12.4)
    expect(d.skewX).toBe(12)
    setSkew(d, 0.2)
    expect(d.skewX).toBeUndefined()
  })

  it('survives a JSON round trip and resets to the plain width', () => {
    const el: T = { text: 'x', w: 30 }
    setScale(el, 'x', 1.5)
    setScale(el, 'y', 0.8)
    setSkew(el, 20)
    const back = JSON.parse(JSON.stringify(el)) as T
    expect(deformCss(back, back.w, 9)).toEqual(deformCss(el, el.w, 9))
    expect(hasDeform(back)).toBe(true)
    clearDeform(back)
    expect(back).toEqual({ text: 'x', w: 30 })
  })
})
