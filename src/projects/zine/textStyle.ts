// Text spacing and lines (T11a): letter spacing, line height, uppercase, outline, shadow. All optional on a
// text element: a doc saved before them has none of the fields and renders exactly as before. Everything is
// plain CSS on the .txt node, so the editor, print (same DOM) and Scarica PDF (modern-screenshot inlines the
// computed styles) draw the same thing. Sizes are in em so they follow the font size.

export type ShadowKind = 'none' | 'hard' | 'soft' | 'double'

export interface TextStyle {
  /** Letter spacing, em (0 = font default). */
  tracking?: number
  /** Line height, multiple of the font size (unset = the font's own, see FONT_LEADING). */
  leading?: number
  upper?: boolean
  /** Outline colour key (palette, as `color`); unset = no outline. */
  outline?: string
  /** Outline width, em. */
  outlineW?: number
  shadow?: ShadowKind
  /** Shadow colour key; unset = ink. */
  shadowColor?: string
}

export const SHADOWS: Record<ShadowKind, string> = {
  none: 'Nessuna',
  hard: 'Netta',
  soft: 'Sfumata',
  double: 'Doppia',
}

/** The line height each font class sets in zine.css (the slider starts here). */
const FONT_LEADING: Record<string, number> = {
  marker: 1.1,
  hand: 1.6,
  impact: 1,
  serif: 1.05,
  block: 1.05,
  ransom: 1.45,
}
export const fontLeading = (font: string) => FONT_LEADING[font] ?? 1.15

export const DEFAULT_OUTLINE_W = 0.06
export const STYLE_KEYS = ['tracking', 'leading', 'upper', 'outline', 'outlineW', 'shadow', 'shadowColor'] as const

/** True when any of the fields changes the look (drives the "Stile normale" reset). */
export function hasTextStyle(s: TextStyle) {
  return !!(s.tracking || s.leading != null || s.upper || s.outline || (s.shadow && s.shadow !== 'none'))
}

/** Clears every field in place (back to the plain look). */
export function clearTextStyle(s: TextStyle) {
  for (const k of STYLE_KEYS) delete s[k]
}

/** Inline CSS for the .txt node; empty for an element without styles. `color` maps a palette key to CSS. */
export function textStyleCss(s: TextStyle, color: (k: string) => string): Partial<CSSStyleDeclaration> {
  const css: Partial<CSSStyleDeclaration> = {}
  if (s.tracking) css.letterSpacing = `${s.tracking}em`
  if (s.leading != null) css.lineHeight = String(s.leading)
  if (s.upper) css.textTransform = 'uppercase'
  if (s.outline) {
    // Stroke drawn under the fill (paint-order), so the width is all outside the letter: double it.
    css.webkitTextStroke = `${2 * (s.outlineW ?? DEFAULT_OUTLINE_W)}em ${color(s.outline)}`
    css.paintOrder = 'stroke fill'
  }
  const sh = s.shadow && s.shadow !== 'none' ? s.shadow : null
  if (sh) {
    const c = color(s.shadowColor ?? 'ink')
    css.textShadow =
      sh === 'hard'
        ? `0.06em 0.06em 0 ${c}`
        : sh === 'soft'
          ? `0.04em 0.06em 0.14em ${c}`
          : `0.05em 0.05em 0 ${c}, 0.1em 0.1em 0 ${c}`
  }
  return css
}
