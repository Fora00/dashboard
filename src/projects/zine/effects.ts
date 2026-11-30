// Text effects (T11d): text on a curve/circle, vertical text, smudged/crooked photocopy letters. All optional on
// a text element: a doc saved before them has none of the fields and renders exactly as before (no letter
// spans, no classes, no inline styles).
//
// - Smudge ("Fotocopia sbavata"): every letter becomes an inline-block span (ransom letters are already spans
//   and are reused, never wrapped twice) with a small offset, tilt, blur and opacity drawn from the element's
//   `seed` and the letter index, so a re-render never moves them. Words are wrapped in nowrap spans so lines
//   still break between words only. T11a outline/shadow/spacing are inherited by the letters; a run underline
//   is copied onto each letter (decorations do not reach inside inline-blocks).
// - Curve ("Curva"): the same letter spans, laid out on one line per text line (white-space: pre), then moved
//   onto an arc by a measure-and-place pass (layoutCurve): offsetLeft/offsetTop of each letter (layout
//   coordinates, untouched by zoom, page tilt, rotation or deform transforms) -> curveLayout() (pure) -> one
//   inline `translate() rotate()` per letter and an explicit .txt height so the box hugs the curve. Chosen
//   over SVG textPath because it keeps every run style, ransom cut-outs, strips, outline and shadow as plain
//   HTML/CSS, which the print (same DOM) and Scarica PDF (modern-screenshot copies the inline transforms) draw
//   identically. The pass needs layout, so it runs after the DOM is attached (editor, thumbnails, and the
//   print/PDF roots once their fonts are loaded) and again on resize/deform drags.
// - Vertical ("Testo verticale"): pure CSS, writing-mode vertical-lr + text-orientation upright: letters stay
//   upright stacked top to bottom, each text line is a column, first line on the left; the box is max-content.
//   Curve and vertical are mutually exclusive (setting one clears the other; a doc with both shows the curve).
//
// Editing falls back to the plain layout: editText() re-renders the .txt as editable run spans and drops the
// effect classes and the curve height; the effect comes back when editing ends (render()).

export interface TextEffects {
  /** Arc in degrees: positive arches up (a rainbow), negative bends down (a bowl), ±360 a full circle. */
  curve?: number
  /** Letters stacked upright, one per line; text lines become columns. */
  vertical?: boolean
  /** Photocopy smudge intensity, 0..1. */
  smudge?: number
}

export const CURVE_MAX = 360
export const EFFECT_KEYS = ['curve', 'vertical', 'smudge'] as const

const r2 = (n: number) => Math.round(n * 100) / 100
const r3 = (n: number) => Math.round(n * 1000) / 1000
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
export const clampCurve = (v: number) => Math.round(clamp(Number.isFinite(v) ? v : 0, -CURVE_MAX, CURVE_MAX))
export const clampSmudge = (v: number) => r2(clamp(Number.isFinite(v) ? v : 0, 0, 1))

/** The effective values: curve wins over vertical; 0 / false = off. */
export function effectsOf(e: TextEffects) {
  const curve = clampCurve(e.curve ?? 0)
  return { curve, vertical: !curve && e.vertical === true, smudge: clampSmudge(e.smudge ?? 0) }
}

export function hasEffects(e: TextEffects) {
  const f = effectsOf(e)
  return !!(f.curve || f.vertical || f.smudge)
}

export function clearEffects(e: TextEffects) {
  for (const k of EFFECT_KEYS) delete e[k]
}

/** Sets the arc (clamped); a curve turns vertical off. */
export function setCurve(e: TextEffects, deg: number) {
  const v = clampCurve(deg)
  if (v) {
    e.curve = v
    delete e.vertical
  } else delete e.curve
}

/** Vertical on turns the curve off. */
export function setVertical(e: TextEffects, on: boolean) {
  if (on) {
    e.vertical = true
    delete e.curve
  } else delete e.vertical
}

export function setSmudge(e: TextEffects, v: number) {
  const s = clampSmudge(v)
  if (s) e.smudge = s
  else delete e.smudge
}

/** A doc from disk (.json or IndexedDB): drops invalid or neutral values. */
export function fixEffects(e: TextEffects) {
  if (typeof e.curve === 'number') setCurve(e, e.curve)
  else delete e.curve
  if (e.vertical === true && !e.curve) e.vertical = true
  else delete e.vertical
  if (typeof e.smudge === 'number') setSmudge(e, e.smudge)
  else delete e.smudge
}

/* ---------- smudge ---------- */

function mulberry32(a: number) {
  return function () {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export interface Smudge {
  /** Offset, em. */
  dx: number
  dy: number
  /** Tilt, degrees. */
  rot: number
  /** Ink spread (blur radius), em. */
  blur: number
  opacity: number
}

/**
 * The smudge of letter i (reading order) of an element with this seed, at intensity s (0..1); null when off.
 * Its own random stream per letter: the same letter always gets the same look, whatever the others do.
 */
export function smudgeOf(seed: number, i: number, s: number): Smudge | null {
  s = clampSmudge(s)
  if (!s) return null
  const rnd = mulberry32((seed ^ Math.imul(i + 1, 0x9e3779b1)) >>> 0)
  const dx = (rnd() - 0.5) * 0.12 * s
  const dy = (rnd() - 0.5) * 0.14 * s
  const rot = (rnd() - 0.5) * 14 * s
  const blur = rnd() * 0.035 * s
  // Every draw happens whatever the outcome, so the stream stays aligned.
  const faded = rnd() < 0.1 * s
  const fade = rnd()
  const opacity = faded ? 0.3 + fade * 0.2 : 1 - fade * 0.3 * s
  return { dx: r3(dx), dy: r3(dy), rot: r2(rot), blur: r3(blur), opacity: r2(opacity) }
}

/** Inline CSS for a smudged letter (its transform is appended after any transform the letter already has). */
export function smudgeCss(j: Smudge) {
  return {
    transform: `translate(${j.dx}em, ${j.dy}em) rotate(${j.rot}deg)`,
    filter: j.blur >= 0.002 ? `blur(${j.blur}em)` : '',
    opacity: j.opacity < 1 ? String(j.opacity) : '',
  }
}

/* ---------- curve (pure geometry) ---------- */

/** A letter in the straight layout: centre, size (px, .txt padding-box frame) and text line index. */
export interface Glyph {
  cx: number
  cy: number
  w: number
  h: number
  line: number
}
export interface Placed {
  /** Move from the straight centre to the arc, px. */
  dx: number
  dy: number
  /** Tilt along the arc, degrees. */
  rot: number
}

/**
 * Letters on an arc of `deg` degrees. The longest line spans the whole arc (radius = length / angle); the
 * other lines sit on concentric arcs (a letter's radius follows its vertical offset from the first line), each
 * centred on the top (or bottom, for a bowl). The result is centred in a box `boxW` wide and starts at `padT`;
 * `height` is the curved text's height (the box hugs it). Null when there is nothing to bend.
 */
export function curveLayout(gs: readonly Glyph[], deg: number, boxW: number, padT = 0) {
  const A = (clampCurve(deg) * Math.PI) / 180
  if (!gs.length || !A) return null
  const lines = new Map<number, { a: number; b: number; y: number; n: number }>()
  for (const g of gs) {
    const l = lines.get(g.line)
    const a = g.cx - g.w / 2,
      b = g.cx + g.w / 2
    if (!l) lines.set(g.line, { a, b, y: g.cy, n: 1 })
    else {
      l.a = Math.min(l.a, a)
      l.b = Math.max(l.b, b)
      l.y += g.cy
      l.n++
    }
  }
  const mid0 = lines.get(gs[0]!.line)!
  const sign = Math.sign(A)
  // Line k sits dk below the first one, on radius R - dk. R is the smallest radius (in size) that keeps every
  // line within the arc, so the line spanning the widest angle spans exactly `deg`.
  let R = 0
  for (const l of lines.values()) {
    const dk = l.y / l.n - mid0.y / mid0.n
    const need = sign * ((l.b - l.a) / A + dk)
    if (need > R * sign) R = sign * need
  }
  if (!(Math.abs(R) > 0)) return null
  const y0 = mid0.y / mid0.n
  let minX = Infinity,
    maxX = -Infinity,
    minY = Infinity,
    maxY = -Infinity
  const pts = gs.map((g) => {
    const l = lines.get(g.line)!
    const u = g.cx - (l.a + l.b) / 2
    // Lower letters sit closer to the centre of an arch and farther from the centre of a bowl.
    let r = R - (g.cy - y0)
    if (r * sign < 1) r = sign
    const phi = u / r
    const x = r * Math.sin(phi),
      y = -r * Math.cos(phi)
    const c = Math.abs(Math.cos(phi)),
      s = Math.abs(Math.sin(phi))
    const ex = (g.w / 2) * c + (g.h / 2) * s,
      ey = (g.w / 2) * s + (g.h / 2) * c
    minX = Math.min(minX, x - ex)
    maxX = Math.max(maxX, x + ex)
    minY = Math.min(minY, y - ey)
    maxY = Math.max(maxY, y + ey)
    return { x, y, phi }
  })
  const ox = boxW / 2 - (minX + maxX) / 2,
    oy = padT - minY
  const placed: Placed[] = pts.map((p, i) => ({
    dx: r2(p.x + ox - gs[i]!.cx),
    dy: r2(p.y + oy - gs[i]!.cy),
    rot: r2((p.phi * 180) / Math.PI),
  }))
  return { placed, height: r2(maxY - minY) }
}

/* ---------- DOM ---------- */

const DECO = ['textDecorationLine', 'textDecorationThickness', 'textUnderlineOffset'] as const

/**
 * Splits the rendered .txt into letter spans (.fx-l) for smudge and/or curve. Ransom letters (.rs) are the
 * letters already. Each letter keeps its base transform (ransom tilt + smudge) in data-t0 for the curve pass.
 */
export function letterize(t: HTMLElement, seed: number, smudge: number, curve: boolean) {
  let line = 0
  let i = 0
  const decorated = new Set<HTMLElement>()
  const mark = (l: HTMLElement, ln: number, ransom: boolean) => {
    l.classList.add('fx-l')
    l.dataset.line = String(ln)
    if (!ransom) {
      // The nearest run span with an underline: copy it onto the letter.
      for (let p = l.parentElement; p && p !== t; p = p.parentElement)
        if (p.style.textDecorationLine) {
          for (const k of DECO) l.style[k] = p.style[k]
          decorated.add(p)
          break
        }
    }
    let base = l.style.transform
    const j = smudgeOf(seed, i++, smudge)
    if (j) {
      const css = smudgeCss(j)
      base = base ? `${base} ${css.transform}` : css.transform
      l.style.filter = css.filter
      l.style.opacity = css.opacity
    }
    l.style.transform = base
    l.dataset.t0 = base
  }
  const split = (node: Text) => {
    const frag = document.createDocumentFragment()
    const letters: [HTMLElement, number][] = []
    for (const tok of node.data.match(/\s+|\S+/gu) ?? []) {
      if (/^\s/u.test(tok)) {
        frag.append(tok)
        line += tok.split('\n').length - 1
        continue
      }
      const w = document.createElement('span')
      w.className = 'fx-w'
      for (const ch of Array.from(tok)) {
        const l = document.createElement('span')
        l.textContent = ch
        w.append(l)
        letters.push([l, line])
      }
      frag.append(w)
    }
    node.replaceWith(frag)
    // Marked once in the tree, so the underline lookup can walk up to the run span.
    for (const [l, ln] of letters) mark(l, ln, false)
  }
  const walk = (n: Node) => {
    for (const c of [...n.childNodes]) {
      if (c.nodeType === Node.TEXT_NODE) split(c as Text)
      else if (c instanceof HTMLElement) {
        if (c.tagName === 'BR') line++
        else if (c.classList.contains('rs')) mark(c, line, true)
        else walk(c)
      }
    }
  }
  walk(t)
  if (!curve) return
  // On a curve the run spans stay on the straight line: their underline and strip background move onto the
  // letters (which carry their own underline already).
  for (const p of decorated) for (const k of DECO) p.style[k] = ''
  for (const s of t.querySelectorAll<HTMLElement>('.strip')) {
    for (const l of s.querySelectorAll<HTMLElement>('.fx-l')) {
      l.style.background = s.style.background
      l.style.padding = '0.02em 0.06em'
    }
    s.style.background = ''
    s.style.padding = '0'
  }
}

/** Moves the letters of a curved .txt onto the arc; needs layout (no-op while detached or hidden). */
export function layoutCurve(t: HTMLElement) {
  const deg = Number(t.dataset.curve)
  if (!deg || !t.isConnected || !t.offsetWidth) return
  const ls = [...t.querySelectorAll<HTMLElement>('.fx-l')]
  t.style.height = ''
  const gs: Glyph[] = []
  for (const l of ls) {
    // offsetParent is the .txt (position: relative): sum up in case a positioned span sits in between.
    let x = 0,
      y = 0
    let n: HTMLElement | null = l
    while (n && n !== t) {
      x += n.offsetLeft
      y += n.offsetTop
      n = n.offsetParent as HTMLElement | null
    }
    gs.push({
      cx: x + l.offsetWidth / 2,
      cy: y + l.offsetHeight / 2,
      w: l.offsetWidth,
      h: l.offsetHeight,
      line: +(l.dataset.line ?? 0),
    })
  }
  const cs = getComputedStyle(t)
  const padT = parseFloat(cs.paddingTop) || 0,
    padB = parseFloat(cs.paddingBottom) || 0
  const res = curveLayout(gs, deg, t.clientWidth, padT)
  if (!res) return
  ls.forEach((l, i) => {
    const p = res.placed[i]!
    const t0 = l.dataset.t0 ?? ''
    l.style.transform = `translate(${p.dx}px, ${p.dy}px) rotate(${p.rot}deg)${t0 ? ' ' + t0 : ''}`
  })
  t.style.height = `${r2(res.height + padT + padB)}px`
}

/** Re-runs the curve pass for every curved text under scope (after a render, fonts loading, print, PDF). */
export function layoutEffects(scope: ParentNode) {
  for (const t of scope.querySelectorAll<HTMLElement>('.txt.fx-curve')) layoutCurve(t)
}

/** Back to the plain layout for editing (the editable spans replace the letters). */
export function dropEffectLayout(elD: HTMLElement, t: HTMLElement) {
  elD.classList.remove('fx-vertical')
  t.classList.remove('fx-curve', 'fx-vertical')
  t.style.height = ''
  delete t.dataset.curve
}
