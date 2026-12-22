import type { MarginSide } from './margins'
import { ctx2d, mulberry32 } from './util'

// Palettes, fonts and labels of the zine editor.
// px per mm (CSS)
// Page size in mm depends on the zine's kind (kind.ts): A5 booklet or A4/8 mini.

export const COLORS: Record<string, string> = {
  red: '#e3342f',
  blue: '#0078bf',
  pink: '#ff48b0',
  yellow: '#ffe800',
  green: '#00a95c',
}

export const COLOR_KEYS = ['ink', 'paper', 'red', 'blue', 'pink', 'yellow', 'green']

export const TAPE: Record<string, string> = {
  masking: 'rgba(232, 220, 180, .82)',
  clear: 'rgba(255, 255, 255, .5)',
  pink: 'rgba(255, 120, 180, .7)',
  black: 'rgba(20, 20, 20, .9)',
}

export const TAPE_KEYS = Object.keys(TAPE)

export const FONTS: Record<string, string> = {
  typewriter: 'Macchina da scrivere',
  mono: 'Courier',
  marker: 'Pennarello',
  hand: 'A mano',
  stencil: 'Stencil',
  impact: 'Titolone',
  serif: 'Tabloid',
  block: 'Blocco',
  ransom: 'Lettera anonima',
}

/** A run font (T11c) as inline CSS: the same face, weight and case as the .f-* class in zine.css. */
export const RUN_FONT: Record<string, Partial<CSSStyleDeclaration>> = {
  typewriter: { fontFamily: "'Special Elite', monospace" },
  mono: { fontFamily: "'Courier Prime', monospace" },
  marker: { fontFamily: "'Permanent Marker', cursive" },
  hand: { fontFamily: "'Rock Salt', cursive" },
  stencil: { fontFamily: "'Stardos Stencil', sans-serif", fontWeight: '700' },
  impact: { fontFamily: "'Anton', sans-serif", textTransform: 'uppercase' },
  serif: { fontFamily: "'Playfair Display', serif", fontWeight: '900' },
  block: { fontFamily: "'Rubik Mono One', sans-serif" },
}

export const COLOR_NAMES: Record<string, string> = {
  ink: 'Inchiostro',
  paper: 'Carta',
  red: 'Rosso',
  blue: 'Blu',
  pink: 'Rosa',
  yellow: 'Giallo',
  green: 'Verde',
}

export const RANSOM_FONTS = [
  "'Anton'",
  "'Abril Fatface'",
  "'Special Elite'",
  "'Bungee'",
  "'Playfair Display'",
  "'Courier Prime'",
  "'Permanent Marker'",
  "'Stardos Stencil'",
  "'Rubik Mono One'",
]

// Every self-hosted face (fonts.css): loaded up front so pages, print and PDF never fall back.
export const FONT_FACES = [
  "16px 'Abril Fatface'",
  "16px 'Anton'",
  "16px 'Bungee'",
  "16px 'Courier Prime'",
  "700 16px 'Courier Prime'",
  "16px 'Permanent Marker'",
  "700 16px 'Playfair Display'",
  "900 16px 'Playfair Display'",
  "16px 'Rock Salt'",
  "16px 'Rubik Mono One'",
  "16px 'Special Elite'",
  "700 16px 'Stardos Stencil'",
]

export const IMG_MODES: Record<string, string> = {
  orig: 'Originale',
  xerox: 'Fotocopia',
  halftone: 'Retino',
  dither: 'Dither',
  threshold: 'Soglia 1-bit',
}

export const SIDE_LABEL: Record<MarginSide, string> = { top: 'alto', bottom: 'basso', outer: 'esterno', spine: 'dorso' }

// Grain texture: canvas PNG with toner specks + roller streaks. (SVG feTurbulence greys the first tile in
// Chrome's print.) Shared across mounts: pure function of n.
export const noiseCache: Record<number, string> = {}

export function noise(n: number) {
  n = n % 5
  if (noiseCache[n]) return noiseCache[n]
  const S = 1040,
    c = document.createElement('canvas')
  c.width = c.height = S
  const ctx = ctx2d(c),
    rnd = mulberry32(n * 7919 + 1)
  ctx.fillStyle = '#000'
  for (let i = 0; i < 9000; i++) {
    const r = rnd() < 0.93 ? 0.8 + rnd() * 1.2 : 2 + rnd() * 2.5
    ctx.globalAlpha = 0.25 + rnd() * 0.6
    ctx.beginPath()
    ctx.arc(rnd() * S, rnd() * S, r, 0, Math.PI * 2)
    ctx.fill()
  }
  for (let i = 0; i < 18; i++) {
    ctx.globalAlpha = 0.05 + rnd() * 0.1
    ctx.fillRect(rnd() * S, rnd() * S, 1.5 + rnd() * 2, 60 + rnd() * 300)
  }
  return (noiseCache[n] = `url(${c.toDataURL('image/png')})`)
}
