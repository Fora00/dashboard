import { FONTS, RUN_FONT, COLOR_KEYS, COLOR_NAMES } from './looks'
import { STARTER_TEXT } from './doc'
import { change, pushHistory, save, cloneDoc } from './history'
import { dropEffectLayout } from './effects'
import { ed, findEl, compact, dom, colorHex, on } from './state'
import { h, colorVar, clamp } from './util'
import { insertPlain, renderEditable, selectOffsets, caretOffsetAt, selectionOffsets, readRuns } from './richEdit'
import { render, centerPos, animateView, ensureSelVisible } from './view'
import { renderNavSoon } from './navPanel'
import { runStyleCss } from './renderPage'
import {
  runsOf,
  plainOf,
  type Run,
  setRuns,
  wordAt,
  allHave,
  commonValue,
  applyStyle,
  mapRange,
  stepSize,
  clearStyle,
} from './runs'
import { setSheet } from './sheets'
import { syncSel } from './selection'
import { ui } from './ui'
import { writeZoom, panX, panY, recentre } from './writeZoom'

// Writing in a text on the page: caret, zoom, per-word style bar, big text box.

// Typing into a contenteditable: plain text only (plaintext-only, or a paste handler where unsupported).
export function makeEditable(t: HTMLElement) {
  t.contentEditable = 'plaintext-only'
  if (t.contentEditable !== 'plaintext-only') {
    t.contentEditable = 'true'
    t.addEventListener('paste', (e) => {
      e.preventDefault()
      insertPlain(e.clipboardData?.getData('text/plain') ?? '')
    })
  }
}

/** Writes in a text on the page. `at`: the tapped spot (caret there); none = caret at the end. Untouched
 *  starter text of a new element is selected whole, so typing replaces it. */
export function editText(elD: HTMLElement, at?: { x: number; y: number }) {
  if (ed.editing) return
  const found = findEl(elD.dataset.id ?? '')
  if (!found || found.el.type !== 'text') return
  const el = found.el
  const t = elD.querySelector<HTMLElement>('.txt')
  if (!t) return
  // One span per run (richEdit.ts): typing inside a word keeps its style, the bar styles the selection.
  renderEditable(t, runsOf(el), runStyleCss)
  // Effects fall back to the plain layout while writing; render() on blur puts them back.
  dropEffectLayout(elD, t)
  t.style.background = ''
  t.style.color = ''
  t.style.padding = ''
  // Show what is typed, not the uppercased look (the text is read back from the nodes, not innerText).
  if (el.upper) t.style.textTransform = 'none'
  makeEditable(t)
  ed.editing = true
  // No handles while writing (the box grows with the text); render() on blur puts them back.
  syncSel()
  ed.editNode = elD
  ed.editT = t
  ed.editEl = el
  ed.wordSel = null
  ed.barRow = 'color'
  const sheetWasOpen = ed.sheet !== 'none'
  // Compact: the keyboard needs the room; the visualViewport handler keeps the text above it.
  if (compact()) setSheet('none')
  t.focus()
  const text = plainOf(runsOf(el))
  if (el.text === STARTER_TEXT && !el.runs) selectOffsets(t, 0, text.length)
  else {
    const o = at ? caretOffsetAt(t, at.x, at.y) : null
    selectOffsets(t, o ?? text.length, o ?? text.length)
  }
  ed.wordSel = selectionOffsets(t)
  renderWordBar()
  if (compact()) {
    ed.writeView = { vz: ed.vz, vx: ed.vx, vy: sheetWasOpen && ed.vz === 1 ? 0 : ed.vy }
    zoomToWrite()
  }
  setTimeout(followCaret, 350)
  const onBlur = () => {
    // A press on the style bar takes the focus for a moment; the bar gives it back (applyWord / endBarPress).
    // The big text box takes it for good: writing goes on there.
    if (ed.barPress || ed.bigBox) return
    stopWriting()
  }
  ed.endWriting = () => {
    t.removeEventListener('blur', onBlur)
    const box = ed.bigBox
    const runs = readRuns(box ?? t)
    ed.bigBox = null
    box?.closest('.z-bigtext')?.remove()
    ed.editing = false
    ed.editNode = null
    ed.editT = null
    ed.editEl = null
    ed.wordSel = null
    dom.wordBar.hidden = true
    ed.wordBarKey = ''
    if (document.activeElement === t) t.blur()
    // Back to the view from before writing (compact), gliding.
    if (ed.writeView && compact()) {
      ;({ vz: ed.vz, vx: ed.vx, vy: ed.vy } = ed.writeView)
      dom.spreadWrap.classList.add('z-anim')
      setTimeout(() => dom.spreadWrap.classList.remove('z-anim'), 240)
    }
    ed.writeView = null
    // The doc may have been replaced meanwhile (undo from the top bar): write into the element as it is now.
    const cur = findEl(el.id)?.el
    const probe: { text: string; runs?: Run[] } = { text: '' }
    setRuns(probe, runs)
    if (
      cur?.type === 'text' &&
      (probe.text !== cur.text || JSON.stringify(probe.runs ?? null) !== JSON.stringify(cur.runs ?? null))
    )
      change(() => {
        setRuns(cur, runs)
      })
    else render()
  }
  t.addEventListener('blur', onBlur)
}

/** Ends writing (Fatto, blur, a tap outside the text): what was typed is one undo step. */
export function stopWriting() {
  const end = ed.endWriting
  ed.endWriting = null
  ed.barPress = false
  end?.()
}

// The caret's screen rect in the text being written (the line box when the range has none, e.g. empty line).
export function caretRect(): DOMRect | null {
  const t = ed.editT,
    s = getSelection()
  if (!t || !s?.rangeCount) return null
  const r = s.getRangeAt(0).cloneRange()
  r.collapse(false)
  if (!t.contains(r.endContainer)) return null
  const rs = r.getClientRects()
  if (rs.length) return rs[rs.length - 1]!
  const n = r.endContainer
  const box = (n instanceof Element ? n : n.parentElement) ?? t
  const b = box.getBoundingClientRect()
  const lh = parseFloat(getComputedStyle(t).fontSize) * ed.scale * 1.2
  return new DOMRect(b.left, b.top, 1, Math.min(b.height, lh))
}

// The part of the stage (screen px) where the caret may sit: under the top edge, above the style bar.
export function writeArea() {
  const st = dom.stage.getBoundingClientRect()
  const barTop = dom.wordBar.hidden ? st.bottom - 48 : dom.wordBar.getBoundingClientRect().top
  return { st, top: st.top + 8, bottom: Math.max(st.top + 40, barTop - 8), left: st.left + 12, right: st.right - 12 }
}

// Compact, entering a text: zoom so its font reads at ~17 screen px, caret line in the middle of the free area.
export function zoomToWrite() {
  const t = ed.editT
  if (!t || !compact() || ed.bigBox) return
  const fontPx = parseFloat(getComputedStyle(t).fontSize)
  const nz = writeZoom(fontPx, ed.baseScale, ed.vz)
  const wr = dom.spreadWrap.getBoundingClientRect(),
    tr = t.getBoundingClientRect(),
    cr = caretRect() ?? tr
  const a = writeArea()
  // Unscaled spread coordinates of the caret and the text box.
  const u = (x: number) => (x - wr.left) / ed.scale,
    v = (y: number) => (y - wr.top) / ed.scale
  const s = ed.baseScale * nz,
    pos = centerPos(s)
  ed.vz = nz
  ed.vx = panX(u(tr.left), u(tr.right), u(cr.left), s, pos.left, a.st.width)
  ed.vy = panY(v(cr.top + cr.height / 2), s, pos.top, a.top - a.st.top, a.bottom - a.st.top)
  animateView()
}

// Compact, while writing: keep the caret line in the free area (typing new lines, the keyboard opening).
export function followCaret() {
  if (!ed.editing || !compact() || ed.bigBox) return
  // Mid-glide the caret is not where it will be: look again once the view has landed.
  if (dom.spreadWrap.classList.contains('z-anim')) {
    clearTimeout(ed.followTimer)
    ed.followTimer = setTimeout(followCaret, 260)
    return
  }
  const cr = caretRect()
  if (!cr) return ensureSelVisible()
  const a = writeArea()
  const dy = recentre(cr.top, cr.bottom, a.top, a.bottom),
    dx = ed.vz > 1 ? recentre(cr.left, cr.right, a.left, a.right) : 0
  if (!dx && !dy) return
  ed.vx += dx
  ed.vy += dy
  animateView()
}

export const followSoon = () => {
  cancelAnimationFrame(ed.followFrame)
  ed.followFrame = requestAnimationFrame(followCaret)
}

/* Casella grande ("Testo lungo"): the text being written, large (~17 px, the element's font, real line
     breaks) in a sheet over the page area; the style bar acts on it; Fatto writes it back as one step. */
export function openBig() {
  const t = ed.editT,
    el = ed.editEl
  if (!t || !el || ed.bigBox) return
  const runs = readRuns(t)
  const ws = ed.wordSel
  const box = h('div', {
    class: `z-bigtext-edit f-${el.font === 'ransom' ? 'typewriter' : el.font}`,
    role: 'textbox',
    'aria-multiline': 'true',
    'aria-label': 'Testo lungo',
    style: {
      textAlign: el.align,
      color: colorVar(el.color === 'paper' ? 'ink' : el.color),
    },
  })
  renderEditable(box, runs, runStyleCss)
  makeEditable(box)
  const sheetD = h(
    'div',
    { class: 'z-bigtext', role: 'dialog', 'aria-label': 'Testo lungo' },
    h('div', { class: 'z-bigtext-head' }, h('span', { class: ui.heading }, 'Testo lungo')),
    box,
  )
  dom.stage.append(sheetD)
  // Set before the focus moves: the page text's blur must not end writing.
  ed.bigBox = box
  ed.editT = box
  box.focus()
  const n = plainOf(runs).length
  if (ws) selectOffsets(box, ...ws)
  else selectOffsets(box, n, n)
  ed.wordSel = selectionOffsets(box)
  renderWordBar()
}

/** The range the bar acts on: the selection, or the word around the cursor. */
export function wordRange(text: string): [number, number] {
  let [a, b] = ed.wordSel ?? [0, text.length]
  a = clamp(a, 0, text.length)
  b = clamp(b, 0, text.length)
  return a === b ? wordAt(text, a) : [a, b]
}

/** One bar action: the typing so far plus the style on the range, as one undo step; editing goes on. */
export function applyWord(fn: (runs: Run[], a: number, b: number) => Run[]) {
  const t = ed.editT,
    el = ed.editEl
  ed.barPress = false
  if (!t || !el) return
  const runs = readRuns(t)
  const [a, b] = wordRange(plainOf(runs))
  if (a < b) {
    const snap = cloneDoc(ed.zine)
    setRuns(el, fn(runs, a, b))
    pushHistory(snap)
    save()
    renderEditable(t, runsOf(el), runStyleCss)
    renderNavSoon()
  }
  t.focus()
  selectOffsets(t, a, b)
  ed.wordSel = [a, b]
  renderWordBar()
}

// The press ended without a click (finger slid off): give the focus back to the text.
export function endBarPress() {
  if (!ed.barPress) return
  ed.barPress = false
  if (ed.editT && document.activeElement !== ed.editT) {
    ed.editT.focus()
    if (ed.wordSel) selectOffsets(ed.editT, ...ed.wordSel)
  }
}

// Style bar over the bottom of the page area while writing: bold, underline, size, clear, colours / fonts.
export function renderWordBar() {
  const t = ed.editT,
    el = ed.editEl
  if (!t || !el) {
    dom.wordBar.hidden = true
    ed.wordBarKey = ''
    return
  }
  // From the nodes, not the doc: what is typed is only saved when writing ends (or on a bar action).
  const runs = readRuns(t)
  const [a, b] = wordRange(plainOf(runs))
  const bold = allHave(runs, a, b, 'bold'),
    under = allHave(runs, a, b, 'underline')
  const color = commonValue(runs, a, b, 'color') ?? el.color
  const font = commonValue(runs, a, b, 'font') ?? el.font
  // Rebuilt only when what it shows changes: a button replaced between pointerdown and click loses the tap.
  const key = [bold, under, color, font, ed.barRow, !!ed.bigBox, el.font, el.color, el.id].join('|')
  if (key === ed.wordBarKey && !dom.wordBar.hidden) return
  ed.wordBarKey = key
  const btn = (label: string, aria: string, fn: () => void, pressed?: boolean, style?: Partial<CSSStyleDeclaration>) =>
    h(
      'button',
      {
        type: 'button',
        class: pressed == null ? ui.btn : ui.toggle(pressed),
        'aria-label': aria,
        title: aria,
        'aria-pressed': pressed == null ? null : String(pressed),
        style,
        onclick: fn,
      },
      label,
    )
  const row1 = h(
    'div',
    { class: 'z-wordbar-row' },
    btn('G', 'Grassetto', () => applyWord((r, x, y) => applyStyle(r, x, y, { bold: !bold })), bold, {
      fontWeight: '700',
    }),
    btn('S', 'Sottolineato', () => applyWord((r, x, y) => applyStyle(r, x, y, { underline: !under })), under, {
      textDecoration: 'underline',
    }),
    btn('A−', 'Più piccolo', () =>
      applyWord((r, x, y) => mapRange(r, x, y, (st) => ({ ...st, size: stepSize(st.size, -1) }))),
    ),
    btn('A+', 'Più grande', () =>
      applyWord((r, x, y) => mapRange(r, x, y, (st) => ({ ...st, size: stepSize(st.size, 1) }))),
    ),
    btn(
      '🎨',
      'Colore parole',
      () => {
        ed.barRow = 'color'
        renderWordBar()
        endBarPress()
      },
      ed.barRow === 'color',
    ),
    el.font === 'ransom'
      ? null
      : btn(
          'Aa',
          'Font parole',
          () => {
            ed.barRow = 'font'
            renderWordBar()
            endBarPress()
          },
          ed.barRow === 'font',
        ),
    btn('⌫', 'Togli stile parole', () => applyWord((r, x, y) => clearStyle(r, x, y))),
  )
  const row2 =
    ed.barRow === 'font' && el.font !== 'ransom'
      ? h(
          'div',
          { class: 'z-wordbar-row' },
          Object.entries(FONTS)
            .filter(([k]) => k !== 'ransom')
            .map(([k, label]) =>
              btn(
                label,
                `Font: ${label}`,
                () => applyWord((r, x, y) => applyStyle(r, x, y, { font: k === el.font ? undefined : k })),
                k === font,
                Object.assign({}, RUN_FONT[k], { textTransform: '' }),
              ),
            ),
        )
      : h(
          'div',
          { class: 'z-wordbar-row' },
          COLOR_KEYS.map((k) =>
            h('button', {
              type: 'button',
              class: ui.swatch(k === color) + ' z-wordbar-sw',
              title: COLOR_NAMES[k],
              'aria-label': `Colore: ${COLOR_NAMES[k]}`,
              'aria-pressed': String(k === color),
              style: { background: colorHex(k) },
              onclick: () => applyWord((r, x, y) => applyStyle(r, x, y, { color: k === el.color ? undefined : k })),
            }),
          ),
        )
  // Pinned at the end of each row, never scrolled away: Fatto ends writing; ⤢ opens the big text box.
  const done = h(
    'button',
    {
      type: 'button',
      class: ui.primary + ' z-wordbar-done',
      onclick: () => stopWriting(),
    },
    'Fatto',
  )
  const big = ed.bigBox
    ? null
    : h(
        'button',
        {
          type: 'button',
          class: ui.btn + ' z-wordbar-pin',
          'aria-label': 'Testo lungo',
          title: 'Testo lungo: scrivi in una casella grande',
          onclick: () => {
            ed.barPress = false
            openBig()
          },
        },
        '⤢',
      )
  dom.wordBar.replaceChildren(
    h('div', { class: 'z-wordbar-line' }, row1, done),
    h('div', { class: 'z-wordbar-line' }, row2, big),
  )
  dom.wordBar.hidden = false
  dom.stage.style.setProperty('--z-wordbar-h', dom.wordBar.offsetHeight + 'px')
}

export const barRelease = () => {
  if (ed.barPress) setTimeout(endBarPress, 300)
}

export function bindWriting() {
  // Keep focus and selection in the text: no focus change on press, and the stage never sees the press.
  dom.wordBar.addEventListener('pointerdown', (e) => {
    e.stopPropagation()
    e.preventDefault()
    ed.barPress = true
  })
  dom.wordBar.addEventListener('mousedown', (e) => e.preventDefault())
  on(window, 'pointerup', barRelease)
  on(window, 'pointercancel', barRelease)
  document.addEventListener(
    'selectionchange',
    () => {
      if (!ed.editT || ed.barPress) return
      const o = selectionOffsets(ed.editT)
      if (!o) return
      const changed = !ed.wordSel || o[0] !== ed.wordSel[0] || o[1] !== ed.wordSel[1]
      ed.wordSel = o
      if (changed) renderWordBar()
      followSoon()
    },
    { signal: ed.ac.signal },
  )
}
