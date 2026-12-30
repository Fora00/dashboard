import { animateView, ensureSelVisible } from './view'
import { ed, compact, dom, on } from './state'
import { layoutEffects } from './effects'
import { renderNav } from './navPanel'
import { syncQuick } from './selection'

// Bottom sheets of the compact modes, menus, and peeking at the page while a slider moves.

export function setSheet(s: typeof ed.sheet, size: typeof ed.sheetSize = 'half') {
  if (!compact()) s = 'none'
  const was = ed.sheet
  ed.sheet = s
  ed.sheetSize = size
  dom.root.dataset.sheet = s
  dom.root.dataset.sheetSize = size
  if (s === 'nav' && was !== 'nav') renderNav()
  if (s === 'none' && was !== 'none' && ed.vz === 1 && !ed.editing) {
    ed.vy = 0
    animateView()
  }
  if (s !== 'none') requestAnimationFrame(() => ensureSelVisible())
  setAddMenu(false)
  setPeek(null)
  // The quick bar keeps clear of the sheet: again once its height has settled.
  syncQuick()
  clearTimeout(ed.quickTimer)
  ed.quickTimer = setTimeout(syncQuick, 260)
  // Curved texts are measured once the sheet is on screen.
  if (s === 'nav') requestAnimationFrame(() => layoutEffects(dom.nav))
}

export const toggleSheet = (s: 'panel' | 'nav' | 'layers') => setSheet(ed.sheet === s ? 'none' : s, 'half')

export function setMenu(open: boolean) {
  dom.menu.hidden = !open
  dom.moreBtn.setAttribute('aria-expanded', String(open))
}

// + Aggiungi (T15, compact): Testo, Immagine, Nastro, Blocco in a small menu above the tab.
export function setAddMenu(open: boolean) {
  dom.addMenu.hidden = !open
  dom.addBtn.setAttribute('aria-expanded', String(open))
}

export function setPeek(row: HTMLElement | null) {
  clearTimeout(ed.peekTimer)
  if (ed.peekRow === row) return
  ed.peekRow?.classList.remove('z-peek-on')
  ed.peekRow = row
  row?.classList.add('z-peek-on')
  dom.root.classList.toggle('z-peek', !!row)
  syncQuick()
}

export function bindSheets() {
  // The sheet peeks (T15) while one of its sliders is being dragged: only that slider's row stays, the rest
  // of the sheet goes see-through so the page under it shows. Ends on release (pointerup or the range's
  // change); a fallback timer covers a press the browser took over (pointercancel).
  let rangeDown = false
  const isRange = (t: EventTarget | null): t is HTMLInputElement => t instanceof HTMLInputElement && t.type === 'range'
  // Colour pickers and number fields peek too while their value changes (no press to wait for: a timer ends it).
  const isPeeky = (t: EventTarget | null): t is HTMLInputElement =>
    t instanceof HTMLInputElement && (t.type === 'range' || t.type === 'color' || t.type === 'number')
  for (const box of [dom.panelSheet, dom.navSheet, dom.layersSheet]) {
    box.addEventListener(
      'pointerdown',
      (e) => {
        if (isRange(e.target)) rangeDown = true
      },
      { signal: ed.ac.signal, capture: true },
    )
    box.addEventListener(
      'input',
      (e) => {
        if (!compact() || !isPeeky(e.target)) return
        setPeek(e.target.closest<HTMLElement>('.field, label') ?? e.target)
        if (!rangeDown) ed.peekTimer = setTimeout(() => setPeek(null), 1500)
      },
      { signal: ed.ac.signal },
    )
    box.addEventListener(
      'change',
      (e) => {
        if (isPeeky(e.target)) setPeek(null)
      },
      { signal: ed.ac.signal },
    )
  }
  on(window, 'pointerup', () => {
    rangeDown = false
    if (ed.peekRow) setPeek(null)
  })
  on(window, 'pointercancel', () => {
    if (!rangeDown) return
    rangeDown = false
    if (ed.peekRow) {
      clearTimeout(ed.peekTimer)
      ed.peekTimer = setTimeout(() => setPeek(null), 1500)
    }
  })
  // Sheet header: tap = half/full, drag down = smaller/close, drag up = full.
  for (const box of [dom.panelSheet, dom.navSheet, dom.layersSheet])
    box.querySelector('.z-sheet-head')!.addEventListener(
      'pointerdown',
      (e) => {
        const pe = e as PointerEvent
        if ((pe.target as HTMLElement).closest('button')) return
        ed.sheetDrag = { sy: pe.clientY, dy: 0, box, moved: false }
        syncQuick()
        pe.preventDefault()
      },
      { signal: ed.ac.signal },
    )
}
