import { MM, clamp } from './util'
import { ed, PW, PH, compact, dom, selNode, type Mode, N, spreads, spreadLabel, pageLabel } from './state'
import { layoutEffects } from './effects'
import { renderNavSoon } from './navPanel'
import { renderPanel } from './panel'
import { setSheet } from './sheets'
import { setVars, renderPage, renderSpreadInto } from './renderPage'
import { syncQuick, sheetBox, selBox, QUICK_GAP, syncSel } from './selection'

// The page area: layout, zoom, modes (phone / tablet / desktop), turning pages.

export const stageSize = () => ({ sw: (ed.mode === 'phone' ? 1 : 2) * PW() * MM, sh: PH() * MM })

// Where the spread sits at scale s with no pan (stage coordinates).
export function centerPos(s: number) {
  const { sw, sh } = stageSize()
  if (!compact())
    return { left: (dom.stage.clientWidth - sw * s) / 2, top: Math.max(10, (dom.stage.clientHeight - 40 - sh * s) / 2) }
  return { left: (dom.stage.clientWidth - sw * s) / 2, top: Math.max(8, (dom.stage.clientHeight - 52 - sh * s) / 2) }
}

export function layoutStage() {
  if (ed.disposed) return
  const { sw, sh } = stageSize()
  if (!compact()) {
    const W = dom.stage.clientWidth - 60,
      H = dom.stage.clientHeight - 70
    ed.baseScale = ed.scale = Math.max(0.1, Math.min(W / sw, H / sh))
    ed.vz = 1
    ed.vx = ed.vy = 0
  } else {
    const W = dom.stage.clientWidth - 24,
      H = dom.stage.clientHeight - 64
    ed.baseScale = Math.max(0.1, Math.min(W / sw, H / sh))
    ed.scale = ed.baseScale * ed.vz
  }
  const pos = centerPos(ed.scale)
  if (compact()) {
    // Keep at least 80px of the page on screen; at fit zoom the page stays centred horizontally.
    const m = 80,
      w = sw * ed.scale,
      hh = sh * ed.scale
    ed.vx = ed.vz === 1 ? 0 : clamp(ed.vx, m - w - pos.left, dom.stage.clientWidth - m - pos.left)
    ed.vy = clamp(ed.vy, m - hh - pos.top, dom.stage.clientHeight - m - pos.top)
  }
  dom.spreadEl.style.transform = `scale(${ed.scale})`
  dom.spreadEl.style.setProperty('--scale', String(ed.scale))
  dom.spreadWrap.style.width = sw * ed.scale + 'px'
  dom.spreadWrap.style.height = sh * ed.scale + 'px'
  dom.spreadWrap.style.left = pos.left + ed.vx + 'px'
  dom.spreadWrap.style.top = pos.top + ed.vy + 'px'
  if (compact()) syncQuick()
}

export function resetView() {
  ed.vz = 1
  ed.vx = ed.vy = 0
}

// Programmatic view moves glide; finger-driven ones must not lag.
export function animateView() {
  dom.spreadWrap.classList.add('z-anim')
  layoutStage()
  setTimeout(() => dom.spreadWrap.classList.remove('z-anim'), 240)
}

// Pan the page so `r` (a screen rect) is clear of the open sheet and the stage edges.
export function ensureVisible(r: DOMRect | undefined) {
  if (!r || !compact()) return
  const st = dom.stage.getBoundingClientRect()
  const box = sheetBox()
  const top = st.top + 8,
    bottom =
      (box
        ? st.bottom - box.offsetHeight
        : dom.wordBar.hidden
          ? st.bottom - 48
          : dom.wordBar.getBoundingClientRect().top) - 8
  let d = 0
  if (r.bottom > bottom) d = bottom - r.bottom
  if (r.top + d < top) d = top - r.top
  if (!d) return
  ed.vy += d
  animateView()
}

// Not writing (compact): the frame with its handles and room for the quick bar above it (T15).
export function ensureSelVisible() {
  if (ed.editNode || !compact()) return ensureVisible((ed.editNode ?? selNode())?.getBoundingClientRect())
  const r = selBox() ?? selNode()?.getBoundingClientRect()
  if (!r) return
  const room = (dom.quick.offsetHeight || 50) + QUICK_GAP
  ensureVisible(new DOMRect(r.x, r.y - room, r.width, r.height + room))
}

export function computeMode(): Mode {
  const w = window.innerWidth,
    hh = window.innerHeight
  const coarse = window.matchMedia('(pointer: coarse)').matches
  if (w < 640 || (coarse && hh < 520)) return 'phone'
  if (w < 1024 || (coarse && hh > w)) return 'tablet'
  return 'desktop'
}

export function applyMode() {
  const m = computeMode()
  dom.root.classList.toggle('z-touch', window.matchMedia('(pointer: coarse)').matches)
  if (m === ed.mode && dom.root.dataset.mode) return false
  ed.mode = m
  dom.root.dataset.mode = m
  dom.root.classList.toggle('z-compact', m !== 'desktop')
  resetView()
  setSheet('none')
  return true
}

// Desktop: the root sits in <main> and fills the viewport below the dashboard header (zine.css reads
// --zine-top). Compact: the root is fixed between the header and the bottom of the *visual* viewport, so the
// iOS keyboard shrinks the editor instead of covering it.
export function layoutRoot() {
  if (ed.disposed) return
  if (!compact()) {
    const top = dom.root.getBoundingClientRect().top + window.scrollY
    dom.root.style.setProperty('--zine-top', Math.max(0, Math.round(top)) + 'px')
    dom.root.classList.remove('z-kb')
    return
  }
  const main = dom.root.closest('main')
  const box = main?.parentElement ?? document.body
  const vv = window.visualViewport
  const vTop = vv?.offsetTop ?? 0,
    vH = vv?.height ?? window.innerHeight
  const kb = Math.max(0, Math.round(window.innerHeight - (vTop + vH)))
  if (kb < 80 && !ed.editing && window.scrollY) window.scrollTo(0, 0)
  const br = box.getBoundingClientRect()
  const top = Math.max(main?.getBoundingClientRect().top ?? 0, vTop, 0)
  dom.root.style.setProperty('--zine-top', Math.round(top) + 'px')
  dom.root.style.setProperty('--zine-left', Math.max(0, Math.round(br.left)) + 'px')
  dom.root.style.setProperty(
    '--zine-right',
    Math.max(0, Math.round(document.documentElement.clientWidth - br.right)) + 'px',
  )
  dom.root.style.setProperty('--zine-kb', kb + 'px')
  dom.root.classList.toggle('z-kb', kb >= 80)
}

export function renderStage() {
  setVars()
  dom.spreadEl.classList.add('edit')
  if (ed.mode === 'phone') {
    ed.selPage = clamp(ed.selPage, 0, N() - 1)
    ed.cur = Math.max(
      0,
      spreads().findIndex((s) => s.includes(ed.selPage)),
    )
    dom.spreadEl.replaceChildren(renderPage(ed.selPage, { edit: true }))
  } else {
    renderSpreadInto(dom.spreadEl, ed.cur, true)
    const s = spreads()[ed.cur]!
    if (s[0] !== ed.selPage && s[1] !== ed.selPage) ed.selPage = s[1] ?? s[0]!
  }
  layoutStage()
  layoutEffects(dom.spreadEl)
  syncSel()
  dom.spreadLabelEl.textContent = `${spreadLabel(ed.cur)} · ${ed.cur + 1}/${spreads().length} · PagSu/PagGiù per sfogliare`
  dom.pagerLabel.textContent =
    ed.mode === 'phone'
      ? `${pageLabel(ed.selPage)} · ${ed.selPage + 1}/${N()}`
      : `${spreadLabel(ed.cur)} · ${ed.cur + 1}/${spreads().length}`
}

// Next/previous page (phone) or spread (wider): the swipe, the pager arrows and PagSu/PagGiù.
export function goPage(delta: number) {
  if (ed.mode === 'phone') {
    const t = clamp(ed.selPage + delta, 0, N() - 1)
    if (t === ed.selPage) return false
    ed.selPage = t
  } else {
    const t = clamp(ed.cur + delta, 0, spreads().length - 1)
    if (t === ed.cur) return false
    ed.cur = t
  }
  ed.sel = null
  resetView()
  if (ed.sheet === 'panel') setSheet('none')
  render()
  return true
}

export function render() {
  if (ed.disposed) return
  renderStage()
  renderPanel()
  renderNavSoon()
}
