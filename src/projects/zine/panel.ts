import { SOLO_PAGE } from '../../lib/soloPage'
import { COLORS, COLOR_NAMES } from './looks'
import { KIND_LABEL, kindOf, pageSizeOf } from './kind'
import { elementPanel } from './elementPanel'
import { h, target } from './util'
import { marginLimits, setMargin } from './margins'
import { render } from './view'
import { renderLayers, layersSection } from './layersPanel'
import { save, change, liveChange } from './history'
import { snapOn } from './selection'
import { swapPage } from './pages'
import { allCopied, setAllCopied, setWholePhotos } from './photoZine'
import { type El, isCleanWhite, WHITE_PAPER } from './doc'
import { type PanelTab, type TabKind, ed, dom, pageLabel, compact, saveLastTab, findEl, pageAt } from './state'
import { ui } from './ui'

// Modifica panel: zine and page settings, or the selected element (elementPanel.ts).

/** `last`: at the end of its tab in compact (the text box: long, and writing on the page comes first). */
export type Sec = { tab: PanelTab | null; nodes: Node[]; last?: boolean }

export const PANEL_TABS: Record<TabKind, PanelTab[]> = {
  text: ['stile', 'testo', 'effetti', 'pos'],
  image: ['effetti', 'pos'],
  tape: ['stile', 'pos'],
  box: ['stile', 'pos'],
  none: ['pagina', 'zine'],
}

export const TAB_LABEL: Record<PanelTab, string> = {
  stile: 'Stile',
  testo: 'Testo',
  effetti: 'Effetti',
  pos: 'Posizione',
  pagina: 'Pagina',
  zine: 'Zine',
}

export const field = (label: string, ctrl: Node) =>
  h('label', { class: 'field' }, h('span', { class: ui.label }, label), ctrl)

export const range = (v: number, min: number, max: number, step: number, fn: (v: number) => void) =>
  h('input', {
    type: 'range',
    class: ui.range,
    min,
    max,
    step,
    value: v,
    oninput: (e: Event) => fn(+target(e).value),
  })

export const select = (v: string, opts: Record<string, string>, fn: (v: string) => void) =>
  h(
    'select',
    { class: ui.select, onchange: (e: Event) => fn(target<HTMLSelectElement>(e).value) },
    Object.entries(opts).map(([k, l]) => h('option', { value: k, selected: k === v }, l)),
  )

export const check = (label: string, v: boolean, fn: (v: boolean) => void) =>
  h(
    'label',
    { class: 'check' },
    h('input', { type: 'checkbox', class: ui.check, checked: v, onchange: (e: Event) => fn(target(e).checked) }),
    label,
  )

export const swatches = (v: string, keys: string[], fn: (v: string) => void) =>
  h(
    'div',
    { class: 'swatches' },
    keys.map((k) =>
      h('button', {
        class: ui.swatch(k === v),
        title: COLOR_NAMES[k],
        'aria-label': COLOR_NAMES[k],
        style: { background: k === 'ink' ? ed.zine.ink : k === 'paper' ? ed.zine.paper : COLORS[k] },
        onclick: () => fn(k),
      }),
    ),
  )

// Sheet header (compact): title, Scrivi / Duplica / Elimina, close (In primo piano is in Posizione and the
// quick bar since T15, so the title fits an iPhone SE). Hidden on desktop.
export function renderPanelHead(found: { el: El; pi: number } | null | '' | undefined) {
  const close = h('button', { class: ui.icon, 'data-act': 'sheet-close', 'aria-label': 'Chiudi' }, '✕')
  if (!found) {
    dom.panelHead.replaceChildren(h('span', { class: 'z-sheet-title' }, `Zine · ${pageLabel(ed.selPage)}`), close)
    return
  }
  const name = { text: 'Testo', image: 'Immagine', tape: 'Nastro', box: 'Blocco' }[found.el.type]
  dom.panelHead.replaceChildren(
    h('span', { class: 'z-sheet-title' }, name),
    ...(found.el.type === 'text' ? [h('button', { class: ui.btn, 'data-act': 'el-edit' }, 'Scrivi')] : []),
    h('button', { class: ui.btn, 'data-act': 'el-dup', 'aria-label': 'Duplica', title: 'Duplica' }, '⧉'),
    h('button', { class: ui.danger, 'data-act': 'el-del', 'aria-label': 'Elimina', title: 'Elimina' }, 'Elimina'),
    close,
  )
}

// Desktop: every section in one list, in order. Compact (T15): a tab row under the sheet head shows one
// tab's sections at a time; the last tab is remembered per element type (and for the zine/page panel).
export function showSecs(kind: TabKind, secs: Sec[]) {
  if (!compact()) {
    dom.panelTabs.replaceChildren()
    dom.panel.append(...secs.flatMap((s) => s.nodes))
    return
  }
  const tabs = PANEL_TABS[kind]
  const t = tabOf(kind)
  const pick = (id: PanelTab) => {
    ed.lastTab[kind] = id
    saveLastTab()
    renderPanel()
    dom.panel.scrollTop = 0
    dom.panelTabs.querySelector<HTMLElement>(`[data-tab="${id}"]`)?.focus()
  }
  dom.panelTabs.replaceChildren(
    ...tabs.map((id) =>
      h(
        'button',
        {
          type: 'button',
          role: 'tab',
          id: `z-ptab-${id}`,
          class: ui.ptab(id === t),
          'aria-selected': String(id === t),
          'aria-controls': 'z-ptab-panel',
          tabindex: id === t ? 0 : -1,
          'data-tab': id,
          onclick: () => pick(id),
          onkeydown: (e: KeyboardEvent) => {
            const i = tabs.indexOf(id)
            const j = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: tabs.length - 1 }[e.key]
            if (j == null) return
            e.preventDefault()
            pick(tabs[(j + tabs.length) % tabs.length]!)
          },
        },
        TAB_LABEL[id],
      ),
    ),
  )
  dom.panel.id = 'z-ptab-panel'
  dom.panel.setAttribute('role', 'tabpanel')
  dom.panel.setAttribute('aria-labelledby', `z-ptab-${t}`)
  const mine = secs.filter((s) => s.tab === t)
  dom.panel.append(...[...mine.filter((s) => !s.last), ...mine.filter((s) => s.last)].flatMap((s) => s.nodes))
}

export const tabOf = (kind: TabKind) => {
  const t = ed.lastTab[kind]
  return t && PANEL_TABS[kind].includes(t) ? t : PANEL_TABS[kind][0]!
}

/** Desktop: a closed section of the zine settings, remembered while the editor is open. Compact: just its nodes (tabs do the job there). */
function fold(title: string, nodes: Node[]): Node[] {
  if (compact()) return nodes
  const d = h(
    'details',
    { class: 'z-fold', open: ed.openFolds.has(title) },
    h('summary', { class: ui.heading }, title),
    ...nodes,
  )
  d.addEventListener('toggle', () => {
    if (d.open) ed.openFolds.add(title)
    else ed.openFolds.delete(title)
  })
  return [d]
}

export function renderPanel() {
  renderLayers()
  dom.panel.innerHTML = ''
  dom.panel.removeAttribute('role')
  dom.panel.removeAttribute('aria-labelledby')
  dom.panel.removeAttribute('id')
  const found = ed.sel && findEl(ed.sel)
  renderPanelHead(found)
  // Desktop: Livelli is a section at the top of the side panel; compact: its own sheet (bottom bar).
  if (!compact()) dom.panel.append(layersSection())
  if (found) {
    showSecs(found.el.type, elementPanel(found.el, found.pi))
    return
  }

  const page = pageAt(ed.selPage)
  const dirtLabel = h('span', { class: ui.label }, `Sporcizia fotocopia: ${Math.round(ed.zine.dirt * 100)}%`)
  const zineSec = [
    h('h3', { class: ui.heading }, 'Zine'),
    h(
      'p',
      { class: `z-kind ${ui.hint}`, style: { marginBottom: '8px' } },
      'Tipo: ',
      h('b', {}, KIND_LABEL[kindOf(ed.zine)]),
      ' · si sceglie con Nuova',
    ),
    h(
      'p',
      { class: ui.hint, style: { marginBottom: '8px' } },
      `La zine è salvata solo su questo dispositivo${SOLO_PAGE ? '' : ' e non entra nel backup della dashboard'}: per una copia usa Salva .json.`,
    ),
    field(
      'Titolo',
      h('input', {
        type: 'text',
        class: ui.input,
        value: ed.zine.title,
        oninput: (e: Event) => {
          ed.zine.title = target(e).value
          save()
        },
      }),
    ),
    ed.zine.photos && check('foto intere (senza tagli)', !!ed.zine.wholePhotos, setWholePhotos),
    ed.zine.photos &&
      check('tutte le foto in fotocopia (bianco e nero)', allCopied(ed.zine), (v) => void setAllCopied(v)),
    check('numeri di pagina', ed.zine.pageNumbers, (v) =>
      change(() => {
        ed.zine.pageNumbers = v
      }),
    ),
    check('guide margini (non stampate)', ed.zine.guides, (v) =>
      change(() => {
        ed.zine.guides = v
      }),
    ),
    check('Calamita: aggancia a bordi, centro, margini e altri elementi', snapOn(), (v) =>
      change(() => {
        ed.zine.snap = v
      }),
    ),
    ...fold('Carta e fotocopia', [
      h(
        'button',
        {
          class: ui.toggle(isCleanWhite(ed.zine)),
          type: 'button',
          'aria-pressed': String(isCleanWhite(ed.zine)),
          onclick: () =>
            change(() => {
              ed.zine.paper = WHITE_PAPER
              ed.zine.dirt = 0
              ed.zine.crooked = false
            }),
        },
        'Carta bianca pulita',
      ),
      h(
        'label',
        { class: 'field' },
        dirtLabel,
        range(ed.zine.dirt, 0, 1, 0.05, (v) =>
          liveChange(() => {
            ed.zine.dirt = v
            dirtLabel.textContent = `Sporcizia fotocopia: ${Math.round(v * 100)}%`
          }),
        ),
      ),
      check('copia storta (pagine leggermente ruotate)', ed.zine.crooked, (v) =>
        change(() => {
          ed.zine.crooked = v
        }),
      ),
      field(
        'Colore carta (anteprima)',
        h('input', {
          type: 'color',
          class: ui.color,
          value: ed.zine.paper,
          onchange: (e: Event) =>
            change(() => {
              ed.zine.paper = target(e).value
            }),
        }),
      ),
      field(
        'Colore inchiostro',
        h('input', {
          type: 'color',
          class: ui.color,
          value: ed.zine.ink,
          onchange: (e: Event) =>
            change(() => {
              ed.zine.ink = target(e).value
            }),
        }),
      ),
    ]),
    ...fold('Margini', [
      h(
        'div',
        { class: 'z-margins' },
        (
          [
            ['top', 'Alto mm'],
            ['bottom', 'Basso mm'],
            ['outer', 'Esterno mm'],
            ['spine', 'Dorso mm'],
          ] as const
        ).map(([side, label]) =>
          field(
            label,
            h('input', {
              type: 'number',
              class: ui.input,
              inputmode: 'decimal',
              min: 0,
              max: marginLimits(pageSizeOf(ed.zine)).maxMargin,
              step: 0.5,
              value: ed.zine.margins[side],
              'data-margin': side,
              onchange: (e: Event) => {
                const v = parseFloat(target(e).value.replace(',', '.'))
                if (isNaN(v)) return render()
                change(() => {
                  ed.zine.margins = setMargin(ed.zine.margins, side, v, ed.zine.linkMargins, pageSizeOf(ed.zine))
                })
              },
            }),
          ),
        ),
      ),
      check('collega alto, basso ed esterno', ed.zine.linkMargins, (v) =>
        change(() => {
          ed.zine.linkMargins = v
        }),
      ),
    ]),
  ]
  const pageSec: Node[] = [
    h('h3', { class: ui.heading }, `Pagina ${ed.selPage + 1}`),
    h(
      'div',
      { class: 'row' },
      h(
        'button',
        {
          class: ui.toggle(page.bg !== 'ink'),
          onclick: () =>
            change(() => {
              page.bg = 'paper'
            }),
        },
        'Carta',
      ),
      h(
        'button',
        {
          class: ui.toggle(page.bg === 'ink'),
          onclick: () =>
            change(() => {
              page.bg = 'ink'
            }),
        },
        'Nera',
      ),
    ),
    h(
      'div',
      { class: 'row' },
      h(
        'button',
        { class: ui.btn, title: 'Scambia con la pagina precedente', onclick: () => swapPage(ed.selPage, -1) },
        '← Sposta',
      ),
      h(
        'button',
        { class: ui.btn, title: 'Scambia con la pagina successiva', onclick: () => swapPage(ed.selPage, 1) },
        'Sposta →',
      ),
      h(
        'button',
        {
          class: ui.btn,
          onclick: () => {
            if (confirm('Svuotare la pagina?'))
              change(() => {
                page.els = []
              })
          },
        },
        'Svuota',
      ),
      compact() && h('button', { class: ui.btn, 'data-act': 'layers-open' }, 'Livelli'),
    ),
    ...(compact()
      ? [
          h(
            'p',
            { class: ui.hint },
            'Tocca un elemento per selezionarlo, poi trascinalo; tocca di nuovo lo stesso punto per prendere quello sotto. Doppio tocco su un testo per scriverlo. Con due dita su un elemento selezionato lo scali e lo ruoti. Altrove: scorri per sfogliare, pizzica per ingrandire. Trascina le guide azzurre per spostare i margini. Livelli: ordine, selezione e blocco.',
          ),
        ]
      : [
          h(
            'p',
            { class: ui.hint },
            'Clicca una pagina per selezionarla. Trascina immagini dal computer direttamente sulla pagina, oppure incollale (Ctrl/Cmd+V). Trascina le guide azzurre per spostare i margini.',
          ),
          ...fold('Scorciatoie', [
            h(
              'p',
              { class: ui.hint },
              'Canc elimina · frecce spostano (Shift = 5mm) · Cmd/Ctrl+D duplica · Shift mentre ridimensioni un testo = scala il font · Shift mentre ruoti = scatti di 15° · Alt mentre trascini = senza calamita.',
            ),
          ]),
        ]),
  ]
  showSecs('none', [
    { tab: 'zine', nodes: zineSec.filter((n) => !!n) },
    { tab: 'pagina', nodes: pageSec },
  ])
}
