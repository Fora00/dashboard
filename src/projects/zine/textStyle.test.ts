import { describe, expect, it } from 'vitest'
import { clearTextStyle, fontLeading, hasTextStyle, textStyleCss, type TextStyle } from './textStyle'

const color = (k: string) => `var(--c-${k})`

describe('zine text style', () => {
  it('a text without the fields renders as before (no inline css)', () => {
    expect(textStyleCss({}, color)).toEqual({})
    expect(textStyleCss({ tracking: 0, shadow: 'none' }, color)).toEqual({})
    expect(hasTextStyle({})).toBe(false)
  })

  it('maps each field to css in em', () => {
    expect(textStyleCss({ tracking: 0.12, leading: 1.4, upper: true, outline: 'red', outlineW: 0.05 }, color)).toEqual({
      letterSpacing: '0.12em',
      lineHeight: '1.4',
      textTransform: 'uppercase',
      webkitTextStroke: '0.1em var(--c-red)',
      paintOrder: 'stroke fill',
    })
  })

  it('outline has a default width, shadow defaults to ink', () => {
    expect(textStyleCss({ outline: 'ink' }, color).webkitTextStroke).toBe('0.12em var(--c-ink)')
    expect(textStyleCss({ shadow: 'hard' }, color).textShadow).toBe('0.06em 0.06em 0 var(--c-ink)')
    expect(textStyleCss({ shadow: 'soft', shadowColor: 'pink' }, color).textShadow).toContain('var(--c-pink)')
    expect(textStyleCss({ shadow: 'double' }, color).textShadow?.split(', ')).toHaveLength(2)
  })

  it('survives a JSON round trip and clears back to plain', () => {
    const el: TextStyle & { text: string } = {
      text: 'x',
      tracking: 0.2,
      upper: true,
      shadow: 'soft',
      shadowColor: 'red',
    }
    const back = JSON.parse(JSON.stringify(el)) as typeof el
    expect(textStyleCss(back, color)).toEqual(textStyleCss(el, color))
    expect(hasTextStyle(back)).toBe(true)
    clearTextStyle(back)
    expect(back).toEqual({ text: 'x' })
    expect(hasTextStyle(back)).toBe(false)
  })

  it('line height slider starts at the font default', () => {
    expect(fontLeading('hand')).toBe(1.6)
    expect(fontLeading('typewriter')).toBe(1.15)
  })
})
