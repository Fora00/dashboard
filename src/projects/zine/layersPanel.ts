import type { El } from './doc'
import { change } from './history'
import { h } from './util'
import { moveLayer, isLocked, layerOrder, moveLayerTo } from './layers'
import { pageAt, ed, pageLabel, compact, dom } from './state'
import { selectLayer } from './selection'
import { ui } from './ui'

// Livelli (T13): the list of elements of the page.

export const LAYER_ICON = { text: 'T', image: '▣', tape: '▱', box: '■' } as const

export const layerName = (el: El) =>
  el.type === 'text'
    ? el.text.replace(/\s+/g, ' ').trim() || 'Testo vuoto'
    : { image: 'Immagine', tape: 'Nastro', box: 'Blocco' }[el.type]

// Desktop side panel: a collapsible section at the top.
export function layersSection() {
  const n = pageAt(ed.selPage).els.length
  const d = h(
    'details',
    { class: 'z-layers-sec', open: ed.layersOpen },
    h('summary', { class: ui.heading }, `Livelli · ${pageLabel(ed.selPage)} (${n})`),
    ...layersList(),
  )
  d.addEventListener('toggle', () => {
    ed.layersOpen = d.open
  })
  return d
}

// Compact: the Livelli sheet.
export function renderLayers() {
  if (!compact()) return
  dom.layersHead.replaceChildren(
    h('span', { class: 'z-sheet-title' }, `Livelli · ${pageLabel(ed.selPage)}`),
    h('button', { class: ui.icon, 'data-act': 'sheet-close', 'aria-label': 'Chiudi' }, '✕'),
  )
  dom.layersBody.replaceChildren(...layersList())
}

export function layerStep(id: string, delta: number) {
  const els = pageAt(ed.selPage).els
  const probe = structuredClone(els)
  if (moveLayer(probe, id, delta))
    change(() => {
      moveLayer(els, id, delta)
    })
}

export function toggleLock(el: El) {
  change(() => {
    if (isLocked(el)) delete el.locked
    else el.locked = true
  })
}

export function layersList(): Node[] {
  const top = layerOrder(pageAt(ed.selPage).els)
  if (!top.length) return [h('p', { class: ui.hint }, 'Nessun elemento su questa pagina.')]
  const list = h(
    'ol',
    { class: 'z-layers', 'aria-label': `Livelli, ${pageLabel(ed.selPage)}` },
    top.map((el, i) => {
      const locked = isLocked(el)
      return h(
        'li',
        { class: 'z-layer' + (el.id === ed.sel ? ' on' : '') + (locked ? ' locked' : ''), 'data-id': el.id },
        h(
          'span',
          { class: 'z-lgrip', role: 'img', 'aria-label': 'Trascina per cambiare livello', title: 'Trascina' },
          '⠿',
        ),
        h(
          'button',
          { class: 'z-lpick', 'aria-pressed': String(el.id === ed.sel), onclick: () => selectLayer(el.id) },
          h('span', { class: 'z-licon', 'aria-hidden': 'true' }, LAYER_ICON[el.type]),
          h('span', { class: 'z-lname' }, layerName(el)),
        ),
        h(
          'button',
          { class: ui.icon, 'aria-label': 'Su', title: 'Su', disabled: i === 0, onclick: () => layerStep(el.id, -1) },
          '↑',
        ),
        h(
          'button',
          {
            class: ui.icon,
            'aria-label': 'Giù',
            title: 'Giù',
            disabled: i === top.length - 1,
            onclick: () => layerStep(el.id, 1),
          },
          '↓',
        ),
        h(
          'button',
          {
            class: `${ui.icon} z-llock`,
            'aria-label': 'Blocca',
            'aria-pressed': String(locked),
            title: locked ? 'Bloccato: tocca per sbloccare' : 'Blocca',
            onclick: () => toggleLock(el),
          },
          locked ? '🔒' : '🔓',
        ),
      )
    }),
  )
  dragLayers(list)
  return [
    list,
    h('p', { class: ui.hint }, 'In alto = sopra. Un elemento bloccato si seleziona e si sposta solo da qui.'),
  ]
}

// Drag a row by its grip to another place in the list (pointer capture on the grip, so the sheet still
// scrolls with a finger on the rest of the row).
export function dragLayers(list: HTMLElement) {
  for (const grip of list.querySelectorAll<HTMLElement>('.z-lgrip')) {
    const row = grip.parentElement!
    let sy = 0,
      to = -1
    const rows = () => [...list.querySelectorAll<HTMLElement>('.z-layer')]
    grip.addEventListener('pointerdown', (e) => {
      e.preventDefault()
      grip.setPointerCapture(e.pointerId)
      sy = e.clientY
      to = rows().indexOf(row)
      row.classList.add('dragging')
    })
    grip.addEventListener('pointermove', (e) => {
      if (!row.classList.contains('dragging')) return
      row.style.translate = `0 ${e.clientY - sy}px`
      const all = rows(),
        from = all.indexOf(row)
      // Target slot: how many other rows' middles the pointer is below.
      to = all.filter((r) => r !== row && e.clientY > r.getBoundingClientRect().top + r.offsetHeight / 2).length
      all.forEach((r, i) => {
        r.classList.toggle('drop-before', r !== row && to !== from && i === (to > from ? -1 : to))
        r.classList.toggle('drop-after', r !== row && to !== from && to > from && i === to)
      })
    })
    const end = (e: PointerEvent) => {
      if (!row.classList.contains('dragging')) return
      row.classList.remove('dragging')
      row.style.translate = ''
      for (const r of rows()) r.classList.remove('drop-before', 'drop-after')
      const id = row.dataset.id ?? ''
      const els = pageAt(ed.selPage).els
      if (e.type === 'pointerup' && moveLayerTo(structuredClone(els), id, to))
        change(() => {
          moveLayerTo(els, id, to)
        })
    }
    grip.addEventListener('pointerup', end)
    grip.addEventListener('pointercancel', end)
  }
}
