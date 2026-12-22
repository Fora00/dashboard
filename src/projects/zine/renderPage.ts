import type { El } from './doc'
import { RANSOM_FONTS, RUN_FONT, TAPE, noise, SIDE_LABEL, COLORS } from './looks'
import { deformCss } from './deform'
import { ed, pageAt, N, dom, spreads } from './state'
import { isLocked } from './layers'
import { kindOf } from './kind'
import { layoutCurve, effectsOf, letterize } from './effects'
import { mulberry32, colorVar, h } from './util'
import { placeFrame } from './selection'
import { textStyleCss } from './textStyle'
import { type Edge, sideOf, pageBox } from './margins'
import { type Run, type RunStyle, runCss, type RunPatch, runsOf } from './runs'

// Drawing a page: elements, guides, paper. Used by the stage, the thumbnails, print and PDF.

// Ransom letters. Per-word styles (runs.ts) go on top of each letter's random look: size multiplies it, bold
// and underline apply, colour is the ink (letter colour, or the cut-out on inverted letters); font is ignored.
// The random draws never depend on the runs, so styling a word does not reshuffle the letters.
export function ransom(runs: readonly Run[], s: number, upper = false) {
  const rnd = mulberry32(s)
  const out: HTMLElement[] = []
  let word: HTMLElement | null = null
  const letter = (ch: string, r: RunStyle) => {
    const b = rnd()
    const inv = b < 0.28
    const cls = 'rs' + (inv ? ' rs-inv' : b < 0.42 ? ' rs-yel' : b < 0.75 ? ' rs-paper' : '')
    const fontFamily = RANSOM_FONTS[Math.floor(rnd() * RANSOM_FONTS.length)]!
    const size = (0.8 + rnd() * 0.45) * (r.size ?? 1)
    const style: Partial<CSSStyleDeclaration> = {
      fontFamily,
      fontSize: size.toFixed(2) + 'em',
      transform: `rotate(${((rnd() - 0.5) * 12).toFixed(1)}deg) translateY(${((rnd() - 0.5) * 0.15).toFixed(2)}em)`,
      // rnd() is always drawn so the letters keep their look when "Tutto maiuscolo" toggles.
      textTransform: rnd() < 0.55 || upper ? 'uppercase' : 'lowercase',
    }
    if (r.color) style[inv ? 'background' : 'color'] = colorVar(r.color)
    if (r.bold) style.fontWeight = '700'
    if (r.underline)
      Object.assign(
        style,
        runCss({ underline: true }, colorVar, () => undefined),
      )
    return h('span', { class: cls, style }, ch)
  }
  for (const r of runs)
    for (const ch of r.text) {
      if (ch === '\n' || ch === ' ') {
        word = null
        out.push(ch === '\n' ? h('br') : h('span', { class: 'rs-space' }, ' '))
        continue
      }
      if (!word) {
        word = h('span', { class: 'rs-word' })
        out.push(word)
      }
      word.append(letter(ch, r))
    }
  return out
}

export const runStyleCss = (r: RunPatch) => runCss(r, colorVar, (k) => RUN_FONT[k])

export function applyElStyle(d: HTMLElement, el: El) {
  d.style.left = el.x + 'mm'
  d.style.top = el.y + 'mm'
  d.style.width = el.w + 'mm'
  d.style.height = el.type === 'text' ? '' : el.h + 'mm'
  d.style.transform = `rotate(${el.rot || 0}deg)`
  d.style.zIndex = String(el.z || 1)
  if (ed.selFrame && el.id === ed.sel && d.isConnected) placeFrame(d)
  const t = d.querySelector<HTMLElement>('.txt')
  if (t && el.type === 'text') {
    Object.assign(t.style, deformCss(el, el.w, el.size))
    // A resize or deform drag changes the box: put the curved letters back on the arc.
    if (t.classList.contains('fx-curve')) layoutCurve(t)
  }
}

export function renderEl(el: El, edit: boolean) {
  const d = h('div', {
    class:
      `el el-${el.type}` +
      (edit && el.id === ed.sel ? ' selected' : '') +
      (edit && isLocked(el) ? ' locked' : '') +
      (el.type === 'image' && el.multiply ? ' blend' : ''),
    'data-id': el.id,
  })
  if (el.type === 'text') {
    const t = h('div', { class: `txt f-${el.font}`, style: { textAlign: el.align, color: colorVar(el.color) } })
    const inverse = el.color === 'paper' ? 'var(--c-ink)' : 'var(--paper)'
    Object.assign(t.style, textStyleCss(el, colorVar))
    if (el.font === 'ransom') t.append(...ransom(runsOf(el), el.seed, el.upper))
    else if (el.bg === 'strips') {
      // One strip per run; a run colour is its strip, as the element colour is for the plain text.
      for (const r of runsOf(el)) {
        const c = r.color ?? el.color
        const { color: _c, ...rest } = r
        const css = Object.assign(runStyleCss(rest), {
          background: colorVar(c),
          color: c === 'paper' ? 'var(--c-ink)' : 'var(--paper)',
        })
        t.append(h('span', { class: 'strip', style: css }, r.text))
      }
    } else if (el.runs) t.append(...el.runs.map((r) => h('span', { style: runStyleCss(r) }, r.text)))
    else t.textContent = el.text
    if (el.bg === 'block' && el.font !== 'ransom')
      Object.assign(t.style, { background: colorVar(el.color), color: inverse, padding: '.35em .5em' })
    // Effects (effects.ts): none set = nothing here, the text renders exactly as before.
    const fx = effectsOf(el)
    if (fx.curve || fx.smudge) letterize(t, el.seed, fx.smudge, !!fx.curve)
    if (fx.curve) {
      t.classList.add('fx-curve')
      t.dataset.curve = String(fx.curve)
    } else if (fx.vertical) {
      t.classList.add('fx-vertical')
      d.classList.add('fx-vertical')
    }
    d.append(t)
  } else if (el.type === 'image') {
    d.append(h('img', { src: el.src, draggable: 'false', alt: '' }))
  } else if (el.type === 'tape') {
    // Torn edges on an inner fill: clip-path on the element itself would also clip its resize/rotate handles.
    d.append(
      h('div', {
        class: 'tape-fill',
        style: {
          background: TAPE[el.color] || TAPE.masking,
          clipPath: 'polygon(0 6%,3% 0,97% 4%,100% 0,98% 50%,100% 100%,96% 95%,4% 100%,0 96%,2% 50%)',
        },
      }),
    )
  } else {
    d.style.background = colorVar(el.fill)
    d.style.opacity = String(el.opacity)
  }
  applyElStyle(d, el)
  return d
}

export function renderPage(pi: number, { edit = false, creep = 0 } = {}) {
  const page = pageAt(pi)
  const d = h('div', { class: 'page' + (page.bg === 'ink' ? ' inverted' : ''), 'data-pi': pi })
  const inner = h('div', { class: 'page-inner' })
  const rnd = mulberry32(pi * 977 + 13)
  const tilt = ed.zine.crooked ? (rnd() - 0.5) * 2.4 * ed.zine.dirt : 0
  const off = ed.zine.crooked ? (rnd() - 0.5) * 3 * ed.zine.dirt : 0
  inner.style.transform = `translate(${(creep + off).toFixed(2)}mm, ${off.toFixed(2)}mm) rotate(${tilt.toFixed(2)}deg)`
  for (const el of [...page.els].sort((a, b) => (a.z || 0) - (b.z || 0))) inner.append(renderEl(el, edit))
  if (ed.zine.pageNumbers && pi > 0 && pi < N() - 1)
    inner.append(h('div', { class: 'pnum ' + (pi % 2 ? 'l' : 'r') }, String(pi + 1)))
  d.append(
    inner,
    h('div', {
      class: 'grain',
      style: {
        backgroundImage: `${noise(pi)}, radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,.4) 100%)`,
      },
    }),
  )
  if (edit && ed.zine.guides) {
    // Each edge is a thin drag strip with a knob in the middle (pagine dispari stanno a destra: dorso a
    // sinistra). The strip yields to elements under it, the knob only to the selected element.
    const edges: Edge[] = ['top', 'bottom', 'left', 'right']
    const g = h(
      'div',
      { class: 'guides' },
      edges.map((edge) =>
        h(
          'div',
          { class: `gh gh-${edge}`, 'data-edge': edge, title: `Margine ${SIDE_LABEL[sideOf(edge, pi)]}` },
          h('div', { class: 'gh-knob' }),
        ),
      ),
    )
    placeGuides(g, pi)
    d.append(g)
  }
  return d
}

export function placeGuides(g: HTMLElement, pi: number) {
  const b = pageBox(ed.zine.margins, pi)
  for (const k of ['top', 'bottom', 'left', 'right'] as const) g.style[k] = b[k] + 'mm'
}

// Live update of the guides on screen while a margin is dragged (every page shown, mirrored).
export function updateGuides() {
  for (const p of dom.spreadEl.querySelectorAll<HTMLElement>('.page[data-pi]')) {
    const g = p.querySelector<HTMLElement>(':scope > .guides')
    if (g) placeGuides(g, +(p.dataset.pi ?? 0))
  }
}

// Zine colours as CSS variables on every root that holds pages (editor, print, PDF).
export function setVars() {
  for (const r of [dom.root, dom.printRoot, dom.pdfRoot]) {
    r.dataset.kind = kindOf(ed.zine)
    r.style.setProperty('--c-ink', ed.zine.ink)
    r.style.setProperty('--paper', ed.zine.paper)
    r.style.setProperty('--dirt', String(ed.zine.dirt))
    for (const [k, v] of Object.entries(COLORS)) r.style.setProperty('--c-' + k, v)
  }
}

export function renderSpreadInto(container: HTMLElement, i: number, edit: boolean) {
  container.innerHTML = ''
  for (const pi of spreads()[i]!) container.append(pi == null ? h('div', { class: 'slot' }) : renderPage(pi, { edit }))
}
