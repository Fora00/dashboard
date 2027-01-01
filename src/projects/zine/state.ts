import { SOLO_BACK, SOLO_PAGE } from '../../lib/soloPage'
import type { Edge, MarginSide, Margins } from './margins'
import type { Targets } from './snap'
import { COLORS } from './looks'
import { IMAGE_ACCEPT } from './imageFiles'
import { KV } from './store'
import { Saver } from './saving'
import { h } from './util'
import { kindOf, pageSizeOf } from './kind'
import { type El, type ZineDoc, type TextEl, blankZine } from './doc'
import { ui } from './ui'

// Shared state of the one mounted editor. Every module reads and writes it through `ed` (what the editor is doing)
// and `dom` (its nodes); both are replaced at each mount, so nothing leaks from a page visit to the next. Async
// code that outlives an await keeps its own `const me = ed` and checks `me.disposed`.

/* Modifica sheet tabs (T15, compact only): per element type, and for the zine/page panel (no selection). */
export type PanelTab = 'stile' | 'testo' | 'effetti' | 'pos' | 'pagina' | 'zine'

export type TabKind = 'text' | 'image' | 'tape' | 'box' | 'none'

export type Mode = 'phone' | 'tablet' | 'desktop'

export type Pt = { x: number; y: number }

// Touch gestures on the page area. 'view' = one finger on empty space (tap, swipe to turn, pan);
// 'pinch-view' = two fingers there (zoom the page area); 'pinch-el' = a second finger while dragging an
// element (scale + rotate it); 'dead' = ignore the remaining fingers until all are lifted.
export type Gesture =
  | {
      kind: 'view'
      id: number
      sx: number
      sy: number
      vx0: number
      vy0: number
      moved: boolean
      axis: '' | 'x' | 'y' | 'pan'
      target: HTMLElement
      /** A finger on an element that is not selected (T13): a tap selects it (the top one under the finger). */
      pick: string
      /** The elements under the finger, top first (tap again cycles through them). */
      stack: string[]
      /** Pressed while writing (T14): a tap only ends writing; a drag still pans the view. */
      endWrite?: boolean
    }
  | { kind: 'pinch-view'; d0: number; c0: Pt; vz0: number; u0: Pt }
  | {
      kind: 'pinch-el'
      el: El
      node: HTMLElement
      snap: ZineDoc
      start: El
      hmm: number
      d0: number
      a0: number
      c0: Pt
      /** Second finger minus first at the start (deform pinch: stretch along each axis). */
      v0: Pt
    }
  | {
      kind: 'margin'
      id: number
      edge: Edge
      side: MarginSide
      sx: number
      sy: number
      start: Margins
      snap: ZineDoc
      moved: boolean
      pointerType: string
      grip: HTMLElement
      target: HTMLElement
    }
  | { kind: 'dead' }

export const on = <K extends keyof WindowEventMap>(t: Window, type: K, fn: (e: WindowEventMap[K]) => void) =>
  t.addEventListener(type, fn, { signal: ed.ac.signal })

export const q = <T extends Element = HTMLElement>(s: string) => dom.root.querySelector(s) as T

// Modifica sheet (T15, compact): the last tab per element type; the sheet "peeking" (only the slider being
// dragged shows, so the page under the sheet is visible) and its fallback timer.
export const TAB_KEY = 'zine:lastTab'

export const saveLastTab = () => {
  try {
    localStorage.setItem(TAB_KEY, JSON.stringify(ed.lastTab))
  } catch {
    /* private mode / quota: the tab is just not remembered */
  }
}

export const compact = () => ed.mode !== 'desktop'

export const N = () => ed.zine.pages.length

export const pageAt = (pi: number) => ed.zine.pages[pi]!

// Page size of the current zine (mm) and its scale against the A5 page (defaults for new elements).
export const isMini = () => kindOf(ed.zine) === 'mini'

export const PW = () => pageSizeOf(ed.zine).w

export const PH = () => pageSizeOf(ed.zine).h

export const pk = () => PW() / 148

export function spreads(): (number | null)[][] {
  const s: (number | null)[][] = [[null, 0]]
  for (let p = 1; p < N() - 1; p += 2) s.push([p, p + 1])
  s.push([N() - 1, null])
  return s
}

export function spreadLabel(i: number) {
  const s = spreads()
  if (i === 0) return 'Copertina'
  if (i === s.length - 1) return 'Retro'
  return `Pagine ${s[i]![0]! + 1}–${s[i]![1]! + 1}`
}

export function findEl(id: string) {
  for (let pi = 0; pi < N(); pi++) {
    const el = pageAt(pi).els.find((e) => e.id === id)
    if (el) return { el, pi }
  }
  return null
}

export const nextZ = (pi: number) => Math.max(0, ...pageAt(pi).els.map((e) => e.z || 0)) + 1

export const colorHex = (k: string) =>
  k === 'ink' ? ed.zine.ink : k === 'paper' ? ed.zine.paper : COLORS[k] || '#111111'

export const selNode = () => (ed.sel ? dom.spreadEl.querySelector<HTMLElement>(`.el[data-id="${ed.sel}"]`) : null)

export function pageLabel(pi: number) {
  return pi === 0 ? 'Copertina' : pi === N() - 1 ? 'Retro' : `Pagina ${pi + 1}`
}

export interface EditorState {
  ac: AbortController
  disposed: boolean
  saver: Saver
  zine: ZineDoc
  cur: number
  sel: string | null
  selPage: number
  scale: number
  past: ZineDoc[]
  future: ZineDoc[]
  editing: boolean
  liveTimer: ReturnType<typeof setTimeout> | null
  saveTimer: ReturnType<typeof setTimeout> | null
  navTimer: ReturnType<typeof setTimeout> | undefined
  // Last tap on an element (touch/pen): double tap on a text = write; a tap again on the same spot (page mm)
  // selects the next element down the stack under it (T13).
  lastTap: { id: string; t: number; pi: number; x: number; y: number } | null
  pdfBusy: boolean
  // Deform handles (T11b) instead of resize on the selected text; editor state, not saved in the doc.
  deformOn: boolean
  lastTab: Partial<Record<TabKind, PanelTab>>
  wordBarKey: string
  peekTimer: ReturnType<typeof setTimeout> | undefined
  peekRow: HTMLElement | null
  drag: {
    el: El
    node: HTMLElement
    mode: 'move' | 'resize' | 'rotate' | 'sx' | 'sy' | 'skew'
    /** Element height at the start, mm (deform handles). */
    hmm: number
    sx: number
    sy: number
    start: El
    cx: number
    cy: number
    snap: ZineDoc
    moved: boolean
    pointerType: string
    /** Calamita: the lines this element may snap to on its page (null = off). */
    targets: Targets | null
    /** The elements under the press, top first (tap again cycles). */
    stack: string[]
  } | null
  /* Responsive mode (set on the root as data-mode): 'desktop' = the original three columns; 'tablet' =
     compact bars + bottom sheets, spread view; 'phone' = same, one page at a time. */
  mode: Mode
  sheet: 'none' | 'panel' | 'nav' | 'layers'
  sheetSize: 'half' | 'full'
  // Page-area view (compact modes): zoom on top of the fit scale, and pan in screen px.
  vz: number
  vx: number
  vy: number
  baseScale: number
  touches: Map<number, { x: number; y: number }>
  gesture: Gesture | null
  sheetDrag: { sy: number; dy: number; box: HTMLElement; moved: boolean } | null
  editNode: HTMLElement | null
  // Per-word style while writing (T11c): the edited .txt and element, the last selection in it (plain-text
  // offsets, kept when a bar button takes the focus) and whether a bar button is being pressed.
  editT: HTMLElement | null
  editEl: TextEl | null
  wordSel: [number, number] | null
  barPress: boolean
  barRow: 'color' | 'font'
  // Writing (T14): how it ends (Fatto, blur, a tap outside), the view from before the zoom (compact), and the
  // big text box ("Testo lungo") when open.
  endWriting: (() => void) | null
  writeView: { vz: number; vx: number; vy: number } | null
  bigBox: HTMLElement | null
  quickKey: string
  // The outline and handles of the selected element live in a layer over its page (same crooked transform),
  // outside the page's overflow clip and above every element: handles at the page edge or under a higher
  // element stay visible and reachable. The frame lets presses through; only its handles take them.
  selFrame: HTMLElement | null
  quickTimer: ReturnType<typeof setTimeout> | undefined
  layersOpen: boolean
  /** Desktop panel: the zine settings sections left open (closed at first). */
  openFolds: Set<string>
  cancelPdf: boolean
  followFrame: number
  followTimer: ReturnType<typeof setTimeout> | undefined
}

export interface EditorDom {
  root: HTMLElement
  /** The bar under the header: the zine is not being saved. */
  warn: HTMLElement
  stage: HTMLElement
  spreadWrap: HTMLElement
  spreadEl: HTMLElement
  spreadLabelEl: HTMLElement
  navSheet: HTMLElement
  nav: HTMLElement
  navHead: HTMLElement
  panelSheet: HTMLElement
  panel: HTMLElement
  panelHead: HTMLElement
  panelTabs: HTMLElement
  layersSheet: HTMLElement
  layersHead: HTMLElement
  layersBody: HTMLElement
  pagerLabel: HTMLElement
  menu: HTMLElement
  moreBtn: HTMLElement
  addMenu: HTMLElement
  addBtn: HTMLElement
  printDlg: HTMLDialogElement
  printForm: HTMLFormElement
  progDlg: HTMLDialogElement
  newDlg: HTMLDialogElement
  fileImg: HTMLInputElement
  /** Photos of a new photos-only zine (T19), and the tick in Nuova that asks for one. */
  filePhotos: HTMLInputElement
  photosOnly: HTMLInputElement
  fileJson: HTMLInputElement
  // Print root: a direct child of <body> so @media print can hide the whole dashboard shell (zine.css).
  printRoot: HTMLDivElement
  // Off-screen root the PDF sheets are built in (rasterized from there).
  pdfRoot: HTMLDivElement
  pageStyle: HTMLStyleElement
  wordBar: HTMLDivElement
  // Quick bar (T15, compact): a few actions floating just above the selected element.
  quick: HTMLDivElement
  progMsg: Element
  progBar: HTMLProgressElement
  progActions: Element
}

export let ed: EditorState
export let dom: EditorDom

const newState = (): EditorState => ({
  ac: new AbortController(),
  disposed: false,
  saver: new Saver(new KV()),
  zine: blankZine(),
  cur: 0,
  sel: null,
  selPage: 0,
  scale: 1,
  past: [],
  future: [],
  editing: false,
  liveTimer: null,
  saveTimer: null,
  navTimer: undefined,
  lastTap: null,
  pdfBusy: false,
  deformOn: false,
  lastTab: (() => {
    try {
      const v: unknown = JSON.parse(localStorage.getItem(TAB_KEY) ?? '{}')
      return v && typeof v === 'object' && !Array.isArray(v) ? (v as Partial<Record<TabKind, PanelTab>>) : {}
    } catch {
      return {}
    }
  })(),
  wordBarKey: '',
  peekTimer: undefined,
  peekRow: null,
  drag: null,
  mode: 'desktop',
  sheet: 'none',
  sheetSize: 'half',
  vz: 1,
  vx: 0,
  vy: 0,
  baseScale: 1,
  touches: new Map<number, { x: number; y: number }>(),
  gesture: null,
  sheetDrag: null,
  editNode: null,
  editT: null,
  editEl: null,
  wordSel: null,
  barPress: false,
  barRow: 'color',
  endWriting: null,
  writeView: null,
  bigBox: null,
  quickKey: '',
  selFrame: null,
  quickTimer: undefined,
  layersOpen: true,
  openFolds: new Set(),
  cancelPdf: false,
  followFrame: 0,
  followTimer: undefined,
})

/** The bar's ←: Strumenti, or the list of a link with several projects; a solo app has none. */
function backLink(): string {
  const back = SOLO_PAGE ? SOLO_BACK : { to: '/strumenti', label: 'Strumenti' }
  return back
    ? `<a class="z-back ${ui.icon}" href="#${back.to}" aria-label="${back.label}" title="${back.label}">←</a>`
    : ''
}

/** Starts a fresh editor inside `root`: state, skeleton and the roots print and PDF are built in. */
export function openEditor(root: HTMLElement): void {
  ed = newState()
  // DOM skeleton (ids of the original became classes, queried inside root).
  root.innerHTML = `
    <header class="z-bar">
      ${backLink()}
      <span class="logo"><span aria-hidden="true">✂️</span> Zine</span>
      <button data-act="text" class="z-add ${ui.btn}">+ Testo</button>
      <button data-act="image" class="z-add ${ui.btn}">+ Immagine</button>
      <button data-act="tape" class="z-add ${ui.btn}">+ Nastro</button>
      <button data-act="box" class="z-add ${ui.btn}">+ Blocco</button>
      <span class="sep z-add"></span>
      <button data-act="undo" class="${ui.icon}" title="Ctrl+Z" aria-label="Annulla">↶</button>
      <button data-act="redo" class="${ui.icon}" title="Ctrl+Shift+Z" aria-label="Ripeti">↷</button>
      <span class="sep z-file"></span>
      <button data-act="new" class="z-file ${ui.btn}">Nuova</button>
      <button data-act="open" class="z-file ${ui.btn}">Apri .json</button>
      <button data-act="export" class="z-file ${ui.btn}">Salva .json</button>
      <span class="grow"></span>
      <button data-act="print" class="z-print ${ui.primary}">Stampa / PDF</button>
      <button data-act="menu" class="z-more ${ui.icon}" aria-label="Altro" aria-haspopup="menu" aria-expanded="false">⋯</button>
      <div class="z-menu ${ui.menu}" role="menu" hidden>
        <button data-act="new" role="menuitem" class="${ui.menuItem}">Nuova zine</button>
        <button data-act="open" role="menuitem" class="${ui.menuItem}">Apri .json</button>
        <button data-act="export" role="menuitem" class="${ui.menuItem}">Salva .json</button>
        <button data-act="settings" role="menuitem" class="z-menu-compact ${ui.menuItem}">Impostazioni zine</button>
        <button data-act="print" role="menuitem" class="${ui.primary} min-h-11 w-full justify-start">Stampa / Scarica PDF</button>
      </div>
      <input type="file" class="z-file-img" accept="${IMAGE_ACCEPT}" multiple hidden>
      <input type="file" class="z-file-photos" accept="${IMAGE_ACCEPT}" multiple hidden>
      <input type="file" class="z-file-json" accept="application/json,.json" hidden>
    </header>
    <div class="z-warn ${ui.warnBar}" role="alert" hidden>
      <span class="z-warn-msg"></span>
      <button data-act="export" class="${ui.btn} shrink-0">Salva .json</button>
    </div>
    <aside class="z-nav" aria-label="Pagine"><div class="z-sheet-head z-nav-head"></div><div class="z-nav-body"></div></aside>
    <main class="z-stage">
      <div class="z-spreadwrap"><div class="z-spread spread"></div></div>
      <div class="z-spreadlabel ${ui.hint}"></div>
      <div class="z-pager">
        <button data-act="prev" class="${ui.floating}" aria-label="Pagina precedente">‹</button>
        <span class="z-pager-label ${ui.pill}" aria-live="polite"></span>
        <button data-act="next" class="${ui.floating}" aria-label="Pagina successiva">›</button>
      </div>
    </main>
    <aside class="z-panel" aria-label="Proprietà"><div class="z-sheet-head z-panel-head"></div><div class="z-ptabs ${ui.tabsTrack}" role="tablist" aria-label="Sezioni"></div><div class="z-panel-body"></div></aside>
    <aside class="z-lsheet" aria-label="Livelli"><div class="z-sheet-head z-lsheet-head"></div><div class="z-lsheet-body"></div></aside>
    <nav class="z-tools" aria-label="Strumenti zine">
      <button data-act="add-menu" class="z-addbtn ${ui.tab}" aria-haspopup="menu" aria-expanded="false"><b aria-hidden="true">+</b>Aggiungi</button>
      <button data-act="props" class="${ui.tab}"><b aria-hidden="true">✎</b>Modifica</button>
      <button data-act="layers" class="${ui.tab}"><b aria-hidden="true">☰</b>Livelli</button>
      <button data-act="pages" class="${ui.tab}"><b aria-hidden="true">▤</b>Pagine</button>
      <div class="z-addmenu ${ui.menu}" role="menu" aria-label="Aggiungi" hidden>
        <button data-act="text" role="menuitem" class="${ui.menuItem}"><b aria-hidden="true">T</b>Testo</button>
        <button data-act="image" role="menuitem" class="${ui.menuItem}"><b aria-hidden="true">▣</b>Immagine</button>
        <button data-act="tape" role="menuitem" class="${ui.menuItem}"><b aria-hidden="true">▱</b>Nastro</button>
        <button data-act="box" role="menuitem" class="${ui.menuItem}"><b aria-hidden="true">■</b>Blocco</button>
      </div>
    </nav>
    <dialog class="z-dlg ${ui.dialog} ${ui.sheetDialog}" aria-labelledby="z-print-title">
      <form method="dialog" class="z-form">
        <h2 id="z-print-title" tabindex="-1" class="${ui.dialogTitle}">Stampa / PDF</h2>
        <label class="field z-format"><span class="${ui.label}">Formato</span>
          <select name="mode" class="${ui.select}">
            <option value="booklet">Libretto A5 spillato (fogli A4 fronte/retro)</option>
            <option value="single">Pagine A5 singole (copisteria, spirale, cucitura)</option>
          </select>
        </label>
        <div class="booklet-only">
          <label class="field"><span class="${ui.label}">Lati</span>
            <select name="sides" class="${ui.select}">
              <option value="all">Fronte + retro (stampante duplex)</option>
              <option value="fronts">Solo fronti (duplex manuale, passo 1)</option>
              <option value="backs">Solo retri (passo 2)</option>
              <option value="backs-rev">Solo retri, ordine invertito (passo 2)</option>
            </select>
          </label>
          <label class="field"><span class="${ui.label}">Creep (mm per foglio)</span>
            <input type="number" name="creep" class="${ui.input}" min="0" max="1" step="0.05" value="0">
          </label>
        </div>
        <label class="check z-marks"><input type="checkbox" name="marks" class="${ui.check}" checked> <span class="z-marks-label">segni di piega</span></label>
        <div class="field">
          <label class="field-in"><span class="${ui.label}">Qualità PDF</span>
            <select name="dpi" class="${ui.select}">
              <option value="200">Leggero (200 dpi)</option>
              <option value="250">Normale (250 dpi)</option>
              <option value="300">Alta (300 dpi, file più pesante)</option>
            </select>
          </label>
          <span class="z-dpi-warn ${ui.warn}" hidden>Con molte pagine la qualità Alta può bloccare l’iPhone: meglio Leggero o Normale.</span>
        </div>
        <label class="check"><input type="checkbox" name="paper" class="${ui.check}"> stampa il colore carta (lascia spento se usi carta colorata)</label>
        <p class="z-sum text-sm"></p>
        <details class="z-how">
          <summary class="${ui.disclosure}"><span class="z-chev" aria-hidden="true">›</span>Come stampare e piegare</summary>
          <p class="z-info ${ui.info}"></p>
        </details>
        <div class="dlg-actions">
          <button value="cancel" class="${ui.btn}">Annulla</button>
          <button value="ok" class="z-print-ok ${ui.btn}">Stampa</button>
          <button value="pdf" class="z-pdf-btn ${ui.primary}">Scarica PDF</button>
        </div>
      </form>
    </dialog>
    <dialog class="z-newdlg ${ui.dialog}" aria-labelledby="z-new-title">
      <form method="dialog">
        <h2 id="z-new-title" class="${ui.dialogTitle}">Nuova zine</h2>
        <p class="${ui.hint}">Quella attuale verrà sostituita (salvala prima in .json se ti serve).</p>
        <label class="check z-photos"><input type="checkbox" class="${ui.check}"> Solo foto: le scelgo e si impagina da sola, una per pagina</label>
        <div class="z-kinds">
          <button value="booklet" class="${ui.btn} z-kind-btn"><b>Libretto da rilegare</b><span>A5, fogli A4 fronte/retro</span></button>
          <button value="mini" class="${ui.btn} z-kind-btn"><b>Mini zine</b><span>1 foglio A4, 8 pagine</span></button>
        </div>
        <div class="dlg-actions">
          <button value="cancel" class="${ui.btn}">Annulla</button>
        </div>
      </form>
    </dialog>
    <dialog class="z-progress ${ui.dialog} ${ui.sheetDialog}" aria-live="polite">
      <h2 class="${ui.dialogTitle}">PDF</h2>
      <p class="z-progress-msg"></p>
      <progress class="${ui.range}" max="1" value="0"></progress>
      <div class="dlg-actions"></div>
    </dialog>`
  const q = <T extends Element = HTMLElement>(s: string) => root.querySelector(s) as T
  const progDlg = q<HTMLDialogElement>('.z-progress')
  dom = {
    root,
    warn: q('.z-warn'),
    stage: q('.z-stage'),
    spreadWrap: q('.z-spreadwrap'),
    spreadEl: q('.z-spread'),
    spreadLabelEl: q('.z-spreadlabel'),
    navSheet: q('.z-nav'),
    nav: q('.z-nav-body'),
    navHead: q('.z-nav-head'),
    panelSheet: q('.z-panel'),
    panel: q('.z-panel-body'),
    panelHead: q('.z-panel-head'),
    panelTabs: q('.z-ptabs'),
    layersSheet: q('.z-lsheet'),
    layersHead: q('.z-lsheet-head'),
    layersBody: q('.z-lsheet-body'),
    pagerLabel: q('.z-pager-label'),
    menu: q('.z-menu'),
    moreBtn: q('.z-more'),
    addMenu: q('.z-addmenu'),
    addBtn: q('.z-addbtn'),
    printDlg: q<HTMLDialogElement>('.z-dlg'),
    printForm: q<HTMLFormElement>('.z-form'),
    progDlg: q<HTMLDialogElement>('.z-progress'),
    newDlg: q<HTMLDialogElement>('.z-newdlg'),
    fileImg: q<HTMLInputElement>('.z-file-img'),
    filePhotos: q<HTMLInputElement>('.z-file-photos'),
    photosOnly: q<HTMLInputElement>('.z-photos input'),
    fileJson: q<HTMLInputElement>('.z-file-json'),
    printRoot: h('div', { class: 'zine-scope zine-print' }),
    pdfRoot: h('div', { class: 'zine-scope zine-pdf', 'aria-hidden': 'true' }),
    pageStyle: h('style', { 'data-zine': 'page' }),
    wordBar: h('div', { class: 'z-wordbar', role: 'toolbar', 'aria-label': 'Stile parole', hidden: true }),
    quick: h('div', { class: `z-quick ${ui.quick}`, role: 'toolbar', 'aria-label': 'Azioni rapide', hidden: true }),
    progMsg: progDlg.querySelector('.z-progress-msg')!,
    progBar: progDlg.querySelector('progress')!,
    progActions: progDlg.querySelector('.dlg-actions')!,
  }
  document.body.append(dom.printRoot, dom.pdfRoot)
  document.head.append(dom.pageStyle)
  document.documentElement.classList.add('zine-mounted')
  dom.stage.append(dom.wordBar, dom.quick)
}
