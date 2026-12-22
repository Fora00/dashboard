import type { El } from './doc'
import { TAPE, COLOR_KEYS, TAPE_KEYS } from './looks'
import { change } from './history'
import { dom, ed, selNode, findEl, colorHex, compact } from './state'
import { h, clamp, r1, MM } from './util'
import { isLocked } from './layers'
import { pageBox } from './margins'
import { pageSizeOf } from './kind'
import { renderPanel } from './panel'
import { renderStage, ensureSelVisible } from './view'
import { type Guide, type Targets, aabb, pageTargets } from './snap'
import { ui } from './ui'

// Selection frame, snap lines and the quick bar of the selected element.

export function syncSel() {
  buildSel()
  syncQuick()
}

export function buildSel() {
  dom.spreadEl.querySelector(':scope > .z-sellayer')?.remove()
  ed.selFrame = null
  const node = selNode()
  const found = node && findEl(node.dataset.id ?? '')
  const pageD = node?.closest<HTMLElement>('.page'),
    inner = node?.parentElement
  if (!node || !found || !pageD || !inner || ed.editing) return
  const el = found.el
  const handles = isLocked(el)
    ? [h('span', { class: 'z-lockbadge', title: 'Bloccato: si sposta solo da Livelli' }, '🔒')]
    : [
        ...(el.type === 'text' && ed.deformOn
          ? [
              h('div', { class: 'handle deform sx', title: 'Larghezza' }),
              h('div', { class: 'handle deform sy', title: 'Altezza' }),
              h('div', { class: 'handle deform skew', title: 'Inclinazione' }),
            ]
          : [h('div', { class: 'handle resize', title: 'Ridimensiona' })]),
        h('div', { class: 'handle rotate', title: 'Ruota' }),
      ]
  ed.selFrame = h('div', { class: 'z-selframe' + (isLocked(el) ? ' locked' : ''), 'data-id': el.id }, handles)
  const layer = h('div', { class: 'z-sellayer' }, ed.selFrame)
  Object.assign(layer.style, {
    left: pageD.offsetLeft + 'px',
    top: pageD.offsetTop + 'px',
    width: pageD.offsetWidth + 'px',
    height: pageD.offsetHeight + 'px',
    transform: inner.style.transform,
  })
  dom.spreadEl.append(layer)
  placeFrame(node)
  flipRotate()
}

export function placeFrame(node: HTMLElement) {
  if (!ed.selFrame) return
  Object.assign(ed.selFrame.style, {
    left: node.offsetLeft + 'px',
    top: node.offsetTop + 'px',
    width: node.offsetWidth + 'px',
    height: node.offsetHeight + 'px',
    transform: node.style.transform,
  })
}

// Touch: the rotate handle sits on a stem above the element; when that is off the page area (element at
// the top of the screen) it goes below instead.
export function flipRotate() {
  const rot = ed.selFrame?.querySelector<HTMLElement>('.handle.rotate')
  if (!ed.selFrame || !rot) return
  ed.selFrame.classList.remove('flip')
  const r = rot.getBoundingClientRect(),
    st = dom.stage.getBoundingClientRect()
  if (r.top < st.top + 2 || r.bottom > st.bottom - 2) ed.selFrame.classList.add('flip')
}

// The selected element's frame with its handles, on screen.
export function selBox() {
  if (!ed.selFrame) return null
  let t = Infinity,
    b = -Infinity,
    l = Infinity,
    r = -Infinity
  for (const n of [ed.selFrame, ...ed.selFrame.querySelectorAll('.handle, .z-lockbadge')]) {
    const q = n.getBoundingClientRect()
    t = Math.min(t, q.top)
    b = Math.max(b, q.bottom)
    l = Math.min(l, q.left)
    r = Math.max(r, q.right)
  }
  return new DOMRect(l, t, r - l, b - t)
}

export const QUICK_GAP = 10

export const quickBtn = (act: string, label: string, icon: Node | string, aria = label, cls = '') =>
  h(
    'button',
    { type: 'button', class: `${ui.quickBtn} ${cls}`, 'data-act': act, 'aria-label': aria, title: aria },
    h('span', { class: 'z-qicon', 'aria-hidden': 'true' }, icon),
    label ? h('span', { 'aria-hidden': 'true' }, label) : null,
  )

export function quickButtons(el: El): HTMLElement[] {
  const sw = (bg: string) => h('span', { class: 'z-qsw', style: { background: bg } })
  const dup = quickBtn('el-dup', 'Duplica', '⧉'),
    del = quickBtn('el-del', 'Elimina', '✕', 'Elimina', 'z-qdel'),
    more = quickBtn('q-more', 'Altro', '⋯', 'Altre opzioni')
  if (el.type === 'text')
    return [
      quickBtn('el-edit', 'Scrivi', '✎'),
      quickBtn('q-smaller', '', 'A−', 'Testo più piccolo', 'z-qsize z-qsmall'),
      quickBtn('q-bigger', '', 'A+', 'Testo più grande', 'z-qsize'),
      quickBtn('q-color', 'Colore', sw(colorHex(el.color)), 'Colore (cambia)'),
      dup,
      del,
      more,
    ]
  if (el.type === 'image') return [dup, quickBtn('el-front', 'Primo piano', '↑', 'In primo piano'), del, more]
  const bg = el.type === 'tape' ? (TAPE[el.color] ?? TAPE.masking!) : colorHex(el.fill)
  return [quickBtn('q-color', 'Colore', sw(bg), 'Colore (cambia)'), dup, del, more]
}

export const sheetBox = () =>
  ed.sheet === 'panel'
    ? dom.panelSheet
    : ed.sheet === 'nav'
      ? dom.navSheet
      : ed.sheet === 'layers'
        ? dom.layersSheet
        : null

// Shown in the compact modes when an element is selected and nothing moves: not while writing, dragging,
// pinching, panning, the view gliding, a sheet being dragged, full or peeking.
export function syncQuick() {
  const f = ed.sel ? findEl(ed.sel) : null
  const busy =
    ed.editing ||
    !!ed.peekRow ||
    !!ed.sheetDrag ||
    !!ed.drag?.moved ||
    (ed.gesture != null && !(ed.gesture.kind === 'view' && !ed.gesture.moved)) ||
    (ed.sheet !== 'none' && ed.sheetSize === 'full')
  if (!f || !ed.selFrame || !compact() || busy) {
    dom.quick.hidden = true
    return
  }
  // Mid-glide the frame is not where it lands: look again once the view has settled.
  if (dom.spreadWrap.classList.contains('z-anim')) {
    dom.quick.hidden = true
    clearTimeout(ed.quickTimer)
    ed.quickTimer = setTimeout(syncQuick, 260)
    return
  }
  const el = f.el
  const key = [
    el.id,
    el.type,
    el.type === 'box' ? el.fill : 'color' in el ? el.color : '',
    ed.zine.ink,
    ed.zine.paper,
  ].join('|')
  if (key !== ed.quickKey) {
    ed.quickKey = key
    dom.quick.replaceChildren(...quickButtons(el))
  }
  dom.quick.hidden = false
  const r = selBox()!,
    st = dom.stage.getBoundingClientRect(),
    box = sheetBox()
  // Free area: under the top of the stage, above the open sheet (or the pager).
  const minY = st.top + 6,
    maxY = (box ? st.bottom - box.offsetHeight : st.bottom - 52) - 6
  const qw = dom.quick.offsetWidth,
    qh = dom.quick.offsetHeight
  if (r.bottom < minY || r.top > maxY || maxY - minY < qh) {
    dom.quick.hidden = true
    return
  }
  // Above the frame; below it when there is no room; else over it, inside the free area.
  let y = r.top - QUICK_GAP - qh
  if (y < minY) y = r.bottom + QUICK_GAP + qh <= maxY ? r.bottom + QUICK_GAP : clamp(y, minY, maxY - qh)
  const x = Math.max(st.left + 2, Math.min(r.left + r.width / 2 - qw / 2, st.right - 2 - qw))
  dom.quick.style.left = Math.round(x - st.left) + 'px'
  dom.quick.style.top = Math.round(y - st.top) + 'px'
}

// Quick bar actions: each is one undo step.
export function quickSize(k: number) {
  const f = ed.sel ? findEl(ed.sel) : null
  if (f?.el.type !== 'text') return
  const el = f.el
  const v = r1(clamp(el.size * k, 1, 80))
  if (v !== el.size)
    change(() => {
      el.size = v
    })
}

export const nextOf = (keys: readonly string[], v: string) => keys[(keys.indexOf(v) + 1) % keys.length]!

export function quickColor() {
  const f = ed.sel ? findEl(ed.sel) : null
  if (!f) return
  const el = f.el
  if (el.type === 'image') return
  change(() => {
    if (el.type === 'box') el.fill = nextOf(COLOR_KEYS, el.fill)
    else if (el.type === 'tape') el.color = nextOf(TAPE_KEYS, el.color)
    else {
      // Not the colour of the paper: the text would vanish.
      const paper = colorHex('paper').toLowerCase()
      let k = nextOf(COLOR_KEYS, el.color)
      for (let i = 0; i < COLOR_KEYS.length && colorHex(k).toLowerCase() === paper; i++) k = nextOf(COLOR_KEYS, k)
      el.color = k
    }
  })
}

// Calamita: thin pink lines over the page for what snapped.
export function showSnap(guides: readonly Guide[]) {
  const layer = ed.selFrame?.parentElement
  if (!layer) return
  for (const g of layer.querySelectorAll('.z-snapline')) g.remove()
  for (const g of guides)
    layer.append(
      h('div', {
        class: `z-snapline ${g.axis}`,
        style: g.axis === 'x' ? { left: g.at + 'mm' } : { top: g.at + 'mm' },
      }),
    )
}

export const snapOn = () => ed.zine.snap !== false

// The lines an element may snap to on page pi: page edges and centre, margin guides, the other elements.
export function snapTargets(pi: number, skip: string): Targets {
  const pageD = dom.spreadEl.querySelector<HTMLElement>(`.page[data-pi="${pi}"]`)
  const others = [...(pageD?.querySelectorAll<HTMLElement>('.page-inner > .el') ?? [])].flatMap((n) => {
    const f = n.dataset.id !== skip && findEl(n.dataset.id ?? '')
    if (!f) return []
    const hh = 'h' in f.el ? f.el.h : n.offsetHeight / MM
    return [aabb({ x: f.el.x, y: f.el.y, w: f.el.w, h: hh }, f.el.rot || 0)]
  })
  return pageTargets(pageSizeOf(ed.zine), pageBox(ed.zine.margins, pi), others)
}

export function selectLayer(id: string) {
  if (ed.editing) (document.activeElement as HTMLElement | null)?.blur()
  ed.sel = id
  renderStage()
  renderPanel()
  requestAnimationFrame(() => ensureSelVisible())
}
