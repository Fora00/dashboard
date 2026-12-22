import type { TextEl, El, TapeEl, BoxEl } from './doc'
import { MM, clamp, r1, r2 } from './util'
import { ed, type Pt, compact, dom, type Gesture, PW, findEl, on } from './state'
import { layoutStage, centerPos, render, renderStage, goPage } from './view'
import { pageSizeOf } from './kind'
import { pushHistory, save } from './history'
import { renderNavSoon } from './navPanel'
import { renderPanel } from './panel'
import { setMargin, type Edge, sideOf } from './margins'
import { setSheet } from './sheets'
import { snapAngle, SNAP_PX, type Guide, snapMove, aabb, snapResize } from './snap'
import { stopWriting, editText } from './writing'
import { stretch, setSkew, skewFromDrag } from './deform'
import { syncQuick, snapOn, snapTargets, showSnap, flipRotate } from './selection'
import { updateGuides, applyElStyle } from './renderPage'

// Mouse, pen and touch on the page: select, move, resize, rotate, pinch, swipe, margins.

export const two = () => {
  const [a, b] = [...ed.touches.values()] as [Pt, Pt]
  return {
    v: { x: b.x - a.x, y: b.y - a.y },
    d: Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)),
    a: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI,
    c: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
  }
}

// A second finger: pinch the element being dragged, or zoom the page area if the first finger was on
// empty space.
export function startPinch() {
  pinchStart()
  syncQuick()
}

export function pinchStart() {
  const p = two()
  if (ed.gesture?.kind === 'margin') {
    finishMargin(ed.gesture)
    ed.gesture = { kind: 'dead' }
  } else if (ed.drag && ed.drag.pointerType === 'touch') {
    const { el, node, snap } = ed.drag
    ed.drag = null
    ed.gesture = {
      kind: 'pinch-el',
      el,
      node,
      snap,
      start: { ...el },
      hmm: node.offsetHeight / MM,
      d0: p.d,
      a0: p.a,
      c0: p.c,
      v0: p.v,
    }
  } else if (ed.gesture?.kind === 'view' && compact()) {
    dom.spreadWrap.style.translate = ''
    const st = dom.stage.getBoundingClientRect()
    const c = { x: p.c.x - st.left, y: p.c.y - st.top }
    const left = dom.spreadWrap.offsetLeft,
      top = dom.spreadWrap.offsetTop
    ed.gesture = {
      kind: 'pinch-view',
      d0: p.d,
      c0: c,
      vz0: ed.vz,
      u0: { x: (c.x - left) / ed.scale, y: (c.y - top) / ed.scale },
    }
  } else {
    ed.drag = null
    ed.gesture = { kind: 'dead' }
  }
}

export function moveGesture(e: PointerEvent, g: Gesture) {
  if (g.kind === 'margin') {
    if (e.pointerId !== g.id) return
    const dx = e.clientX - g.sx,
      dy = e.clientY - g.sy
    if (!g.moved && Math.hypot(dx, dy) < (g.pointerType === 'mouse' ? 2 : 6)) return
    if (!g.moved) {
      g.moved = true
      g.grip.classList.add('on')
      dom.spreadEl.classList.add('z-margin-drag')
    }
    const k = 1 / (ed.scale * MM)
    const delta = { top: dy, bottom: -dy, left: dx, right: -dx }[g.edge] * k
    ed.zine.margins = setMargin(g.start, g.side, g.start[g.side] + delta, ed.zine.linkMargins, pageSizeOf(ed.zine))
    g.grip.dataset.mm = `${String(ed.zine.margins[g.side]).replace('.', ',')} mm`
    updateGuides()
    return
  }
  if (g.kind === 'view') {
    if (e.pointerId !== g.id) return
    const dx = e.clientX - g.sx,
      dy = e.clientY - g.sy
    if (!g.moved && Math.hypot(dx, dy) < 8) return
    if (!g.moved) {
      g.moved = true
      syncQuick()
    }
    // Desktop layout with a finger: the page does not swipe or pan; a moved press just selects nothing.
    if (!compact()) return
    // While writing the page never turns: a drag only pans.
    if (!g.axis) g.axis = ed.vz > 1 || g.endWrite ? 'pan' : Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'
    if (g.axis === 'x') dom.spreadWrap.style.translate = `${dx}px 0`
    else {
      if (g.axis === 'pan') ed.vx = g.vx0 + dx
      ed.vy = g.vy0 + dy
      layoutStage()
    }
  } else if (g.kind === 'pinch-view' && ed.touches.size >= 2) {
    const p = two()
    const st = dom.stage.getBoundingClientRect()
    ed.vz = clamp((g.vz0 * p.d) / g.d0, 1, Math.max(5, g.vz0))
    const s = ed.baseScale * ed.vz,
      pos = centerPos(s)
    ed.vx = p.c.x - st.left - g.u0.x * s - pos.left
    ed.vy = p.c.y - st.top - g.u0.y * s - pos.top
    layoutStage()
  } else if (g.kind === 'pinch-el' && ed.touches.size >= 2) {
    const p = two()
    if (ed.deformOn && g.el.type === 'text' && g.start.type === 'text') return pinchDeform(g, p)
    // At most ~3 page widths, at least a few mm.
    const k = clamp(p.d / g.d0, 3 / g.start.w, (3 * PW()) / g.start.w),
      s = g.start,
      el = g.el
    const cx = s.x + s.w / 2 + (p.c.x - g.c0.x) / (ed.scale * MM),
      cy = s.y + g.hmm / 2 + (p.c.y - g.c0.y) / (ed.scale * MM)
    el.w = Math.max(3, r1(s.w * k))
    let hmm = g.hmm * k
    if ((el.type === 'image' || el.type === 'tape' || el.type === 'box') && 'h' in s)
      hmm = el.h = Math.max(2, r1(s.h * k))
    if (el.type === 'text' && s.type === 'text') el.size = r1(clamp(s.size * k, 1, 80))
    const rot = (s.rot || 0) + p.a - g.a0
    el.rot = Math.round(snapOn() ? snapAngle(rot) : rot)
    el.x = r1(cx - el.w / 2)
    el.y = r1(cy - hmm / 2)
    applyElStyle(g.node, el)
  }
}

// Deform mode, two fingers on a text: the spread along the element's own x and y stretches it on that axis
// (an axis the fingers barely span stays put); the midpoint moves it. No rotation.
export function pinchDeform(g: Extract<Gesture, { kind: 'pinch-el' }>, p: ReturnType<typeof two>) {
  const el = g.el as TextEl,
    s = g.start as TextEl
  const a = (-(s.rot || 0) * Math.PI) / 180
  const local = (v: Pt) => ({
    x: Math.abs(v.x * Math.cos(a) - v.y * Math.sin(a)),
    y: Math.abs(v.x * Math.sin(a) + v.y * Math.cos(a)),
  })
  const l0 = local(g.v0),
    l1 = local(p.v)
  const kx = l0.x > 40 ? l1.x / l0.x : 1,
    ky = l0.y > 40 ? l1.y / l0.y : 1
  stretch(el, s, 'x', kx)
  stretch(el, s, 'y', ky)
  const hmm = (g.hmm * (el.scaleY ?? 1)) / (s.scaleY ?? 1)
  const cx = s.x + s.w / 2 + (p.c.x - g.c0.x) / (ed.scale * MM),
    cy = s.y + g.hmm / 2 + (p.c.y - g.c0.y) / (ed.scale * MM)
  el.x = r1(cx - el.w / 2)
  el.y = r1(cy - hmm / 2)
  applyElStyle(g.node, el)
}

// Tap on empty space (touch): what a press there does with a mouse, deferred to the lift so a swipe or a
// pinch does not deselect.
export function tapEmpty(tgt: HTMLElement) {
  ed.lastTap = null
  if (ed.editing) (document.activeElement as HTMLElement | null)?.blur()
  const pageD = tgt.closest<HTMLElement>('.z-spread .page')
  if (ed.sheet === 'panel') setSheet('none')
  if (!pageD) {
    if (ed.sel) {
      ed.sel = null
      render()
    }
    return
  }
  const pi = +(pageD.dataset.pi ?? 0)
  const changed = ed.sel || ed.selPage !== pi
  ed.selPage = pi
  ed.sel = null
  if (changed) {
    renderStage()
    renderPanel()
  }
}

// End of a margin drag: one undo step and a save if it moved; a press that did not move is a tap on the page.
export function finishMargin(g: Extract<Gesture, { kind: 'margin' }>, tap = false) {
  g.grip.classList.remove('on')
  dom.spreadEl.classList.remove('z-margin-drag')
  if (!g.moved) {
    if (tap) tapEmpty(g.target)
    return
  }
  pushHistory(g.snap)
  save()
  renderPanel()
}

export function endGesture(e: PointerEvent, g: Gesture) {
  if (g.kind === 'margin') {
    if (e.pointerId !== g.id) return
    finishMargin(g, e.type === 'pointerup')
    ed.gesture = ed.touches.size ? { kind: 'dead' } : null
    return
  }
  if (g.kind === 'view') {
    if (e.pointerId !== g.id) return
    ed.gesture = null
    const dx = e.clientX - g.sx
    dom.spreadWrap.style.translate = ''
    if (!g.moved) {
      if (e.type === 'pointerup') {
        if (g.endWrite) stopWriting()
        else if (g.pick) pickTap(g)
        else tapEmpty(g.target)
      }
    } else if (g.axis === 'x') {
      if (Math.abs(dx) < 60 || !goPage(dx < 0 ? 1 : -1)) {
        // Snap back: let the translate glide to 0.
        dom.spreadWrap.style.translate = `${dx}px 0`
        dom.spreadWrap.classList.add('z-anim')
        requestAnimationFrame(() => {
          dom.spreadWrap.style.translate = ''
          setTimeout(() => dom.spreadWrap.classList.remove('z-anim'), 240)
        })
      }
    }
    return
  }
  if (g.kind === 'pinch-el') {
    pushHistory(g.snap)
    save()
    renderPanel()
    renderNavSoon()
  }
  ed.gesture = ed.touches.size ? { kind: 'dead' } : null
}

// The selected element's handle under a press: the nearest centre within reach. A finger gets 24px around
// each dot (48px target), so on a small element the overlapping targets go to the closer handle.
export function handleAt(x: number, y: number, fine: boolean) {
  if (!ed.selFrame) return null
  let best: HTMLElement | null = null,
    bd = Infinity
  for (const hd of ed.selFrame.querySelectorAll<HTMLElement>('.handle')) {
    const r = hd.getBoundingClientRect()
    const d = Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2))
    if (d <= (fine ? r.width / 2 + 3 : 24) && d < bd) {
      best = hd
      bd = d
    }
  }
  return best
}

// The unlocked elements of a page under a point, top first. An element smaller than the minimum hit box
// (44px for a finger) counts as that big around its centre.
export function stackAt(x: number, y: number, pageD: HTMLElement, fine: boolean): HTMLElement[] {
  const min = fine ? 16 : 44
  const under = new Set(document.elementsFromPoint(x, y).map((n) => n.closest('.el')))
  const nodes = [...pageD.querySelectorAll<HTMLElement>('.page-inner > .el')].reverse()
  return nodes.filter((n) => {
    if (n.classList.contains('locked')) return false
    if (under.has(n)) return true
    const r = n.getBoundingClientRect()
    const ex = Math.max(0, (min - r.width) / 2),
      ey = Math.max(0, (min - r.height) / 2)
    return (ex > 0 || ey > 0) && x >= r.left - ex && x <= r.right + ex && y >= r.top - ey && y <= r.bottom + ey
  })
}

export const ids = (nodes: HTMLElement[]) => nodes.map((n) => n.dataset.id ?? '')

// A screen point in page pi's mm (unrotated; good enough to tell "the same spot").
export function spotOf(pi: number, x: number, y: number) {
  const r = dom.spreadEl.querySelector(`.page[data-pi="${pi}"]`)?.getBoundingClientRect()
  const k = ed.scale * MM
  return { pi, x: r ? (x - r.left) / k : 0, y: r ? (y - r.top) / k : 0 }
}

// A tap (touch/pen, no move) on the selected element: double tap on a text writes it; a tap again on the
// same spot selects the next element down the stack under the finger; otherwise (compact) the properties.
export function tapped(el: El, pi: number, x: number, y: number, stack: string[], fresh: boolean) {
  const now = Date.now()
  const spot = spotOf(pi, x, y)
  const same =
    !fresh &&
    ed.lastTap?.id === el.id &&
    ed.lastTap.pi === pi &&
    Math.hypot(ed.lastTap.x - spot.x, ed.lastTap.y - spot.y) < 12 / (ed.scale * MM)
  if (!fresh && el.type === 'text' && ed.lastTap?.id === el.id && now - ed.lastTap.t < 450) {
    ed.lastTap = null
    const elD = dom.spreadEl.querySelector<HTMLElement>(`.el[data-id="${el.id}"]`)
    if (elD) editText(elD, { x, y })
    return
  }
  if (same && stack.length > 1) {
    const next = stack[(stack.indexOf(el.id) + 1) % stack.length]!
    ed.lastTap = { id: next, t: now, ...spot }
    ed.sel = next
    renderStage()
    renderPanel()
    return
  }
  ed.lastTap = { id: el.id, t: now, ...spot }
  // Compact (T15): a tap no longer opens the Modifica sheet; the quick bar over the element has the usual
  // actions and Altro opens the sheet.
}

// Touch: the first tap on an element that is not selected only selects it (it moves once selected).
export function pickTap(g: Extract<Gesture, { kind: 'view' }>) {
  const f = findEl(g.pick)
  if (!f) return tapEmpty(g.target)
  if (ed.editing) (document.activeElement as HTMLElement | null)?.blur()
  ed.sel = f.el.id
  ed.selPage = f.pi
  renderStage()
  renderPanel()
  tapped(f.el, f.pi, g.sx, g.sy, g.stack, true)
}

export function startDrag(
  e: PointerEvent,
  el: El,
  pi: number,
  mode: NonNullable<typeof ed.drag>['mode'],
  stack: string[],
) {
  const node = dom.spreadEl.querySelector<HTMLElement>(`.el[data-id="${el.id}"]`)
  if (!node) return
  const r = node.getBoundingClientRect()
  ed.drag = {
    el,
    node,
    mode,
    hmm: node.offsetHeight / MM,
    sx: e.clientX,
    sy: e.clientY,
    start: { ...el },
    cx: r.left + r.width / 2,
    cy: r.top + r.height / 2,
    snap: structuredClone(ed.zine),
    moved: false,
    pointerType: e.pointerType,
    targets: snapOn() ? snapTargets(pi, el.id) : null,
    stack,
  }
  e.preventDefault()
}

// Every press ends here: the quick bar comes back where the element now is.
export const endDrag = (e: PointerEvent) => {
  endPress(e)
  syncQuick()
}

export const endPress = (e: PointerEvent) => {
  ed.touches.delete(e.pointerId)
  if (ed.gesture) return endGesture(e, ed.gesture)
  if (ed.sheetDrag) {
    const { dy, moved, box } = ed.sheetDrag
    ed.sheetDrag = null
    box.style.translate = ''
    if (!moved) setSheet(ed.sheet, ed.sheetSize === 'half' ? 'full' : 'half')
    else if (dy > 60) setSheet(ed.sheetSize === 'full' ? ed.sheet : 'none', 'half')
    else if (dy < -40) setSheet(ed.sheet, 'full')
    return
  }
  const d = ed.drag
  ed.drag = null
  if (!d) return
  showSnap([])
  if (d.moved) {
    ed.lastTap = null
    pushHistory(d.snap)
    save()
    flipRotate()
    renderPanel()
    renderNavSoon()
    return
  }
  // Touch/pen: taps are handled on pointerup so iOS treats a text's focus as user-initiated (keyboard).
  if (e.type !== 'pointerup' || d.pointerType === 'mouse') return
  const f = findEl(d.el.id)
  if (f) tapped(d.el, f.pi, e.clientX, e.clientY, d.stack, false)
}

export function bindGestures() {
  dom.stage.addEventListener(
    'pointerdown',
    (e) => {
      let tgt = e.target as HTMLElement
      if (tgt.closest('[contenteditable], .z-bigtext')) return
      if (e.button > 0) return
      if (tgt.closest('.z-pager, .z-quick')) return
      const touch = e.pointerType === 'touch',
        fine = e.pointerType === 'mouse'
      if (touch) {
        ed.touches.set(e.pointerId, { x: e.clientX, y: e.clientY })
        if (ed.touches.size > 1) {
          if (ed.touches.size === 2) startPinch()
          e.preventDefault()
          return
        }
        if (ed.gesture) ed.gesture = null
        // Writing (T14): a finger outside the text only ends writing on lift (a drag pans, two fingers zoom);
        // it never selects, moves or edits another element.
        if (ed.editing) {
          ed.gesture = {
            kind: 'view',
            id: e.pointerId,
            sx: e.clientX,
            sy: e.clientY,
            vx0: ed.vx,
            vy0: ed.vy,
            moved: false,
            axis: '',
            target: tgt,
            pick: '',
            stack: [],
            endWrite: true,
          }
          e.preventDefault()
          return
        }
      }
      // The selected element's handles first: they sit above everything, the nearest one within reach wins.
      const hd = handleAt(e.clientX, e.clientY, fine)
      const hf = hd && ed.sel ? findEl(ed.sel) : null
      if (hd && hf) {
        if (ed.editing) (document.activeElement as HTMLElement | null)?.blur()
        const mode = (['rotate', 'sx', 'sy', 'skew'] as const).find((c) => hd.classList.contains(c)) ?? 'resize'
        return startDrag(e, hf.el, hf.pi, mode, [hf.el.id])
      }
      // Margin guides: the knob grabs unless the selected element is under the finger; the rest of the edge
      // strip also lets any element under it win.
      const grip = tgt.closest<HTMLElement>('.z-spread .gh')
      if (grip) {
        const knob = !!tgt.closest('.gh-knob')
        const pageD = grip.closest<HTMLElement>('.page')!
        const st = stackAt(e.clientX, e.clientY, pageD, fine)
        const under = knob ? st.find((n) => n.dataset.id === ed.sel) : st[0]
        if (under) tgt = under
        else {
          const edge = grip.dataset.edge as Edge
          const side = sideOf(edge, +(pageD.dataset.pi ?? 0))
          if (ed.editing) (document.activeElement as HTMLElement | null)?.blur()
          ed.gesture = {
            kind: 'margin',
            id: e.pointerId,
            edge,
            side,
            sx: e.clientX,
            sy: e.clientY,
            start: { ...ed.zine.margins },
            snap: structuredClone(ed.zine),
            moved: false,
            pointerType: e.pointerType,
            grip,
            target: pageD,
          }
          grip.dataset.mm = `${String(ed.zine.margins[side]).replace('.', ',')} mm`
          e.preventDefault()
          return
        }
      }
      const pageD = tgt.closest<HTMLElement>('.z-spread .page')
      const stack = pageD ? stackAt(e.clientX, e.clientY, pageD, fine) : []
      const selHit = stack.find((n) => n.dataset.id === ed.sel)
      // A finger on empty space or on an element that is not selected: a view gesture, resolved on lift (tap
      // = select the top element or the empty page; swipe / pan / pinch move the view). A selected element
      // under the finger moves, even under a higher one.
      if (touch && !selHit) {
        ed.gesture = {
          kind: 'view',
          id: e.pointerId,
          sx: e.clientX,
          sy: e.clientY,
          vx0: ed.vx,
          vy0: ed.vy,
          moved: false,
          axis: '',
          target: tgt,
          pick: stack[0]?.dataset.id ?? '',
          stack: ids(stack),
        }
        e.preventDefault()
        return
      }
      if (!pageD) {
        if (ed.sel) {
          ed.sel = null
          render()
        }
        return
      }
      if (ed.editing) (document.activeElement as HTMLElement | null)?.blur()
      const pi = +(pageD.dataset.pi ?? 0)
      const elD = touch ? selHit : stack[0]
      if (!elD) {
        const changed = ed.sel || ed.selPage !== pi
        ed.selPage = pi
        ed.sel = null
        if (changed) {
          renderStage()
          renderPanel()
        }
        return
      }
      const id = elD.dataset.id ?? ''
      if (ed.sel !== id || ed.selPage !== pi) {
        ed.sel = id
        ed.selPage = pi
        renderStage()
        renderPanel()
      }
      const found = findEl(id)
      if (found) startDrag(e, found.el, pi, 'move', ids(stack))
    },
    { signal: ed.ac.signal },
  )
  on(window, 'pointermove', (e) => {
    if (ed.touches.has(e.pointerId)) ed.touches.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (ed.gesture) return moveGesture(e, ed.gesture)
    if (ed.sheetDrag) {
      ed.sheetDrag.dy = e.clientY - ed.sheetDrag.sy
      if (Math.abs(ed.sheetDrag.dy) > 6) ed.sheetDrag.moved = true
      if (ed.sheetDrag.moved) ed.sheetDrag.box.style.translate = `0 ${Math.max(0, ed.sheetDrag.dy)}px`
      return
    }
    if (!ed.drag) return
    // A finger jitters more than a mouse: bigger dead zone before a tap becomes a drag.
    const dead = ed.drag.pointerType === 'mouse' ? 3 : 8
    if (!ed.drag.moved && Math.hypot(e.clientX - ed.drag.sx, e.clientY - ed.drag.sy) < dead) return
    if (!ed.drag.moved) {
      ed.drag.moved = true
      syncQuick()
    }
    const k = 1 / (ed.scale * MM),
      dx = (e.clientX - ed.drag.sx) * k,
      dy = (e.clientY - ed.drag.sy) * k
    const el = ed.drag.el,
      s = ed.drag.start
    // Calamita (Alt/Option held = free); within SNAP_PX screen px.
    const tg = e.altKey ? null : ed.drag.targets,
      tol = SNAP_PX * k
    let guides: Guide[] = []
    if (ed.drag.mode === 'move') {
      let nx = s.x + dx,
        ny = s.y + dy
      if (tg) {
        const r = snapMove(aabb({ x: nx, y: ny, w: s.w, h: ed.drag.hmm }, s.rot || 0), tg, tol)
        nx += r.dx
        ny += r.dy
        guides = r.guides
      }
      el.x = guides.some((g) => g.axis === 'x') ? r2(nx) : r1(nx)
      el.y = guides.some((g) => g.axis === 'y') ? r2(ny) : r1(ny)
    } else if (ed.drag.mode === 'resize') {
      const a = (-(s.rot || 0) * Math.PI) / 180
      const lx = dx * Math.cos(a) - dy * Math.sin(a),
        ly = dx * Math.sin(a) + dy * Math.cos(a)
      el.w = Math.max(3, r1(s.w + lx))
      if (el.type === 'image' && s.type === 'image') el.h = r1((el.w * s.h) / s.w)
      else if (el.type === 'tape' || el.type === 'box') el.h = Math.max(2, r1((s as TapeEl | BoxEl).h + ly))
      else if (el.type === 'text' && s.type === 'text' && e.shiftKey) el.size = r1(clamp((s.size * el.w) / s.w, 1, 80))
      // Snap the moving edges of an unrotated box (a text's size follows its width only with Shift: no snap).
      const straight = Math.abs((((s.rot || 0) % 360) + 360) % 360) < 0.5
      if (tg && straight && !(el.type === 'text' && e.shiftKey)) {
        const hh = 'h' in el ? el.h : ed.drag.hmm
        const r = snapResize({ x: s.x, y: s.y, w: el.w, h: hh }, tg, tol, {
          bottom: el.type === 'tape' || el.type === 'box',
          ratio: el.type === 'image' && s.type === 'image' ? s.h / s.w : undefined,
        })
        guides = r.guides
        if (guides.length) {
          el.w = Math.max(3, r2(r.w))
          if (el.type !== 'text') el.h = Math.max(2, r2(r.h))
        }
      }
    } else if (ed.drag.mode === 'sx' || ed.drag.mode === 'sy' || ed.drag.mode === 'skew') {
      if (el.type !== 'text' || s.type !== 'text') return
      // Element frame (undo the rotation), as for resize.
      const a = (-(s.rot || 0) * Math.PI) / 180
      const lx = dx * Math.cos(a) - dy * Math.sin(a),
        ly = dx * Math.sin(a) + dy * Math.cos(a)
      if (ed.drag.mode === 'sx') stretch(el, s, 'x', Math.max(1, s.w + lx) / s.w)
      else if (ed.drag.mode === 'sy') stretch(el, s, 'y', Math.max(1, ed.drag.hmm + ly) / Math.max(1, ed.drag.hmm))
      else setSkew(el, skewFromDrag(s.skewX ?? 0, lx, ed.drag.hmm, e.shiftKey))
    } else {
      // The pointer's turn around the centre since the press, wherever the handle sits (corner with a mouse,
      // on a stem with a finger): no jump at the start.
      const deg = (x: number, y: number) => (Math.atan2(y - ed.drag!.cy, x - ed.drag!.cx) * 180) / Math.PI
      let ang = (s.rot || 0) + deg(e.clientX, e.clientY) - deg(ed.drag.sx, ed.drag.sy)
      ang = ((((ang + 180) % 360) + 360) % 360) - 180
      el.rot = e.shiftKey ? Math.round(ang / 15) * 15 : Math.round(tg ? snapAngle(ang) : ang)
    }
    applyElStyle(ed.drag.node, el)
    showSnap(guides)
  })
  on(window, 'pointerup', endDrag)
  on(window, 'pointercancel', endDrag)

  dom.stage.addEventListener(
    'dblclick',
    (e) => {
      const elD = (e.target as HTMLElement).closest<HTMLElement>('.z-spread .el-text')
      if (elD) editText(elD, { x: e.clientX, y: e.clientY })
    },
    { signal: ed.ac.signal },
  )
}
