import { ed, dom, compact, isMini, N, PW, spreads, PH, spreadLabel, pageLabel } from './state'
import { h, MM } from './util'
import { layoutEffects } from './effects'
import { removePages, addPages, movePage } from './pages'
import { render, resetView } from './view'
import { renderSpreadInto, renderPage } from './renderPage'
import { setSheet } from './sheets'
import { ui } from './ui'

// Pages panel: thumbnails, reorder, add and remove.

export function renderNavSoon() {
  clearTimeout(ed.navTimer)
  ed.navTimer = setTimeout(renderNav, 250)
}

export function renderNav() {
  if (ed.disposed) return
  // A rebuild must not throw the keyboard off the thumbnail it is on.
  const thumbs = () => [...dom.nav.querySelectorAll<HTMLElement>('button.thumb')]
  const focused = thumbs().indexOf(document.activeElement as HTMLElement)
  dom.nav.innerHTML = ''
  // Compact with the Pagine sheet closed: no thumbnails to draw (setSheet draws them when it opens).
  if (compact() && ed.sheet !== 'nav') return
  renderNavHead()
  if (compact()) return renderNavSheet()
  dom.nav.append(
    h('div', { class: 'nav-title' }, 'Pagine'),
    h(
      'div',
      { class: 'nav-pages' },
      !isMini() && h('button', { class: ui.btn, title: 'Togli 4 pagine', onclick: removePages }, '−4'),
      h('b', {}, `${N()} pag.`),
      !isMini() && h('button', { class: ui.btn, title: 'Aggiungi 4 pagine (un foglio A4)', onclick: addPages }, '+4'),
    ),
    h('div', { class: ui.hint, style: { marginBottom: '10px' } }, pagesHint()),
  )
  const tw = dom.root.classList.contains('z-touch')
    ? 124
    : window.matchMedia('(max-width: 1100px) and (min-width: 761px)').matches
      ? 124
      : 160
  const s = tw / (2 * PW() * MM)
  spreads().forEach((_, i) => {
    const sp = h('div', { class: 'spread', style: { transform: `scale(${s})` } })
    sp.style.setProperty('--scale', String(s))
    renderSpreadInto(sp, i, false)
    dom.nav.append(
      h(
        'button',
        {
          type: 'button',
          class: ui.thumb(i === ed.cur),
          'aria-label': spreadLabel(i),
          'aria-current': i === ed.cur && 'page',
          onclick: () => {
            ed.cur = i
            ed.sel = null
            render()
          },
        },
        h('div', { class: 'thumb-box', style: { width: tw + 'px', height: PH() * MM * s + 'px' } }, sp),
        h('div', { class: 'thumb-label' }, spreadLabel(i)),
      ),
    )
  })
  layoutEffects(dom.nav)
  thumbs()[focused]?.focus({ preventScroll: true })
}

export const pagesHint = () =>
  isMini()
    ? 'Mini zine: 8 pagine su un foglio A4 · puoi cambiarne l’ordine'
    : `${N() / 4} fogli A4 · le pagine vanno a multipli di 4`

export function renderNavHead() {
  const mini = isMini()
  dom.navHead.replaceChildren(
    h('span', { class: 'z-sheet-title' }, 'Pagine'),
    ...(mini ? [] : [h('button', { class: ui.btn, 'data-act': 'rm4', 'aria-label': 'Togli 4 pagine' }, '−4')]),
    h('b', { class: 'z-count' }, `${N()} pag.`),
    ...(mini ? [] : [h('button', { class: ui.btn, 'data-act': 'add4', 'aria-label': 'Aggiungi 4 pagine' }, '+4')]),
    h('button', { class: ui.icon, 'data-act': 'sheet-close', 'aria-label': 'Chiudi' }, '✕'),
  )
}

// Phone pages sheet: drag a thumbnail by its grip onto another to move that page there (touch-action: none
// on the grip only, so the sheet still scrolls with a finger on the thumbnail).
export function dragReorder(grid: HTMLElement) {
  for (const grip of grid.querySelectorAll<HTMLElement>('.z-grip')) {
    const wrap = grip.parentElement!
    const from = +wrap.dataset.pi!
    let over = from
    let sx = 0,
      sy = 0
    grip.addEventListener('pointerdown', (e) => {
      e.preventDefault()
      grip.setPointerCapture(e.pointerId)
      sx = e.clientX
      sy = e.clientY
      wrap.classList.add('dragging')
    })
    grip.addEventListener('pointermove', (e) => {
      if (!wrap.classList.contains('dragging')) return
      wrap.style.transform = `translate(${e.clientX - sx}px, ${e.clientY - sy}px)`
      const under = document
        .elementsFromPoint(e.clientX, e.clientY)
        .find((n) => n !== wrap && !wrap.contains(n) && n.closest('.z-thumbwrap'))
      const t = under?.closest<HTMLElement>('.z-thumbwrap')
      over = t ? +t.dataset.pi! : from
      for (const w of grid.querySelectorAll<HTMLElement>('.z-thumbwrap'))
        w.classList.toggle('drop', +w.dataset.pi! === over && over !== from)
    })
    const end = (e: PointerEvent) => {
      if (!wrap.classList.contains('dragging')) return
      wrap.classList.remove('dragging')
      wrap.style.transform = ''
      for (const w of grid.querySelectorAll('.drop')) w.classList.remove('drop')
      if (e.type === 'pointerup' && over !== from) movePage(from, over)
    }
    grip.addEventListener('pointerup', end)
    grip.addEventListener('pointercancel', end)
  }
}

// Compact: a grid of thumbnails (single pages on the phone, spreads wider) plus reorder for the current page.
export function renderNavSheet() {
  const single = ed.mode === 'phone'
  dom.nav.append(
    h(
      'div',
      { class: 'row z-reorder' },
      h('span', {}, `${pageLabel(ed.selPage)}:`),
      h('button', { class: ui.btn, 'data-act': 'pg-left', disabled: ed.selPage === 0 }, '← Sposta'),
      h('button', { class: ui.btn, 'data-act': 'pg-right', disabled: ed.selPage === N() - 1 }, 'Sposta →'),
    ),
  )
  const grid = h('div', { class: 'z-thumbs' + (single ? ' single' : '') })
  const tw = single ? 96 : 200
  const pick = (pi: number, i: number) => () => {
    if (single) ed.selPage = pi
    else ed.cur = i
    ed.sel = null
    resetView()
    setSheet('none')
    render()
  }
  if (single)
    for (let pi = 0; pi < N(); pi++) {
      const s = tw / (PW() * MM)
      const sp = h('div', { class: 'spread', style: { transform: `scale(${s})` } }, renderPage(pi))
      sp.style.setProperty('--scale', String(s))
      grid.append(
        h(
          'div',
          { class: 'z-thumbwrap', 'data-pi': pi },
          h(
            'button',
            { class: ui.thumb(pi === ed.selPage), 'aria-current': pi === ed.selPage && 'page', onclick: pick(pi, 0) },
            h('div', { class: 'thumb-box', style: { width: tw + 'px', height: PH() * MM * s + 'px' } }, sp),
            h('div', { class: 'thumb-label' }, pi === 0 ? 'Copertina' : pi === N() - 1 ? 'Retro' : String(pi + 1)),
          ),
          h(
            'span',
            { class: 'z-grip', role: 'img', 'aria-label': 'Trascina per spostare la pagina', title: 'Trascina' },
            '⠿',
          ),
        ),
      )
    }
  else
    spreads().forEach((_, i) => {
      const s = tw / (2 * PW() * MM)
      const sp = h('div', { class: 'spread', style: { transform: `scale(${s})` } })
      sp.style.setProperty('--scale', String(s))
      renderSpreadInto(sp, i, false)
      grid.append(
        h(
          'button',
          { class: ui.thumb(i === ed.cur), 'aria-current': i === ed.cur && 'page', onclick: pick(0, i) },
          h('div', { class: 'thumb-box', style: { width: tw + 'px', height: PH() * MM * s + 'px' } }, sp),
          h('div', { class: 'thumb-label' }, spreadLabel(i)),
        ),
      )
    })
  if (single) dragReorder(grid)
  dom.nav.append(grid, h('p', { class: ui.hint }, pagesHint()))
  layoutEffects(dom.nav)
}
