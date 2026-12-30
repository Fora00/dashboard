import type { TextEl, El, ZineDoc } from './doc'
import { COLOR_KEYS, FONTS, IMG_MODES } from './looks'
import { change, liveChange, pushHistory, save, markEdited, cloneDoc } from './history'
import { deformOf, SCALE_MIN, SCALE_MAX, setScale, SKEW_MAX, setSkew, hasDeform, clearDeform } from './deform'
import { ed, type PanelTab, nextZ, pageAt, compact } from './state'
import { effectsOf, CURVE_MAX, setCurve, setVertical, setSmudge, hasEffects, clearEffects } from './effects'
import { field, range, check, swatches, select, type Sec } from './panel'
import { fitImage, duplicate, moveToOtherPage, removeSel } from './pages'
import { fontLeading, DEFAULT_OUTLINE_W, SHADOWS, type ShadowKind, hasTextStyle, clearTextStyle } from './textStyle'
import { h, target, seed, r1 } from './util'
import { isLocked } from './layers'
import { processImage } from './images'
import { renderNavSoon } from './navPanel'
import { renderStage, render } from './view'
import { setRuns, replaceText, runsOf } from './runs'
import { toggleLock } from './layersPanel'
import { ui } from './ui'

// Settings of the selected element.

// Per-word style (T11c): the controls are the bar shown while writing in the text; here the how-to and a reset.
export function wordStylePanel(el: TextEl): Node[] {
  return [
    h('h3', { class: ui.heading }, 'Stile parole'),
    h(
      'p',
      { class: ui.hint },
      'Doppio tocco sul testo per scrivere, seleziona una o più parole (o metti il cursore in una parola) e usa la barra in basso: grassetto, sottolineato, grandezza, colore, font.' +
        (el.font === 'ransom' ? ' Con la lettera anonima ogni lettera tiene il suo font a caso.' : ''),
    ),
    h(
      'div',
      { class: 'row' },
      h('button', { class: ui.btn, 'data-act': 'el-edit' }, 'Scrivi'),
      el.runs
        ? h(
            'button',
            {
              class: ui.btn,
              onclick: () =>
                change(() => {
                  setRuns(el, [{ text: el.text }])
                }),
            },
            'Togli stili parole',
          )
        : null,
    ),
  ]
}

// Spacing and lines (textStyle.ts): sliders are live, toggles re-render the panel to show their options.
export function textStylePanel(el: TextEl): Node[] {
  const out: Node[] = [
    h('h3', { class: ui.heading }, 'Spaziatura e linee'),
    field(
      'Spaziatura lettere',
      range(el.tracking ?? 0, -0.1, 0.6, 0.01, (v) =>
        liveChange(() => {
          if (v) el.tracking = v
          else delete el.tracking
        }),
      ),
    ),
    field(
      'Interlinea',
      range(el.leading ?? fontLeading(el.font), 0.6, 2.5, 0.05, (v) =>
        liveChange(() => {
          el.leading = v
        }),
      ),
    ),
    check('Tutto maiuscolo', !!el.upper, (v) =>
      change(() => {
        if (v) el.upper = true
        else delete el.upper
      }),
    ),
    check('Contorno', !!el.outline, (v) =>
      change(() => {
        if (v) el.outline = el.color === 'ink' ? 'paper' : 'ink'
        else delete el.outline
      }),
    ),
  ]
  if (el.outline)
    out.push(
      field(
        'Colore contorno',
        swatches(el.outline, COLOR_KEYS, (v) =>
          change(() => {
            el.outline = v
          }),
        ),
      ),
      field(
        'Spessore contorno',
        range(el.outlineW ?? DEFAULT_OUTLINE_W, 0.01, 0.2, 0.01, (v) =>
          liveChange(() => {
            el.outlineW = v
          }),
        ),
      ),
    )
  out.push(
    field(
      'Ombra',
      select(el.shadow ?? 'none', SHADOWS, (v) =>
        change(() => {
          if (v === 'none') delete el.shadow
          else el.shadow = v as ShadowKind
        }),
      ),
    ),
  )
  if (el.shadow && el.shadow !== 'none')
    out.push(
      field(
        'Colore ombra',
        swatches(el.shadowColor ?? 'ink', COLOR_KEYS, (v) =>
          change(() => {
            el.shadowColor = v
          }),
        ),
      ),
    )
  if (hasTextStyle(el))
    out.push(
      h(
        'div',
        { class: 'row' },
        h('button', { class: ui.btn, onclick: () => change(() => clearTextStyle(el)) }, 'Stile normale'),
      ),
    )
  return out
}

// Deform (deform.ts): the toggle swaps the resize handle for the stretch/skew ones; sliders are live.
export function deformPanel(el: TextEl): Node[] {
  const { sx, sy, skew } = deformOf(el)
  return [
    h('h3', { class: ui.heading }, 'Deforma'),
    check('Maniglie per deformare', ed.deformOn, (v) => {
      ed.deformOn = v
      renderStage()
    }),
    field(
      'Larghezza',
      range(sx, SCALE_MIN, SCALE_MAX, 0.05, (v) =>
        liveChange(() => {
          setScale(el, 'x', v)
        }),
      ),
    ),
    field(
      'Altezza',
      range(sy, SCALE_MIN, SCALE_MAX, 0.05, (v) =>
        liveChange(() => {
          setScale(el, 'y', v)
        }),
      ),
    ),
    field(
      'Inclinazione',
      range(skew, -SKEW_MAX, SKEW_MAX, 1, (v) =>
        liveChange(() => {
          setSkew(el, v)
        }),
      ),
    ),
    h(
      'div',
      { class: 'row' },
      h('button', { class: ui.btn, onclick: () => hasDeform(el) && change(() => clearDeform(el)) }, 'Forma normale'),
    ),
  ]
}

// Effects (effects.ts): curve and vertical exclude each other (the vertical toggle hides the curve slider);
// sliders are live.
export function effectsPanel(el: TextEl): Node[] {
  const fx = effectsOf(el)
  const out: Node[] = [h('h3', { class: ui.heading }, 'Effetti')]
  if (fx.vertical)
    out.push(h('p', { class: ui.hint }, 'La curva non va col testo verticale: togli “Testo verticale” per curvare.'))
  else
    out.push(
      field(
        'Curva',
        range(fx.curve, -CURVE_MAX, CURVE_MAX, 5, (v) =>
          liveChange(() => {
            setCurve(el, v)
          }),
        ),
      ),
    )
  out.push(
    check('Testo verticale', fx.vertical, (v) =>
      change(() => {
        setVertical(el, v)
      }),
    ),
    field(
      'Fotocopia sbavata',
      range(fx.smudge, 0, 1, 0.05, (v) =>
        liveChange(() => {
          setSmudge(el, v)
        }),
      ),
    ),
  )
  if (hasEffects(el))
    out.push(
      h(
        'div',
        { class: 'row' },
        h('button', { class: ui.btn, onclick: () => change(() => clearEffects(el)) }, 'Nessun effetto'),
      ),
    )
  return out
}

// The element's sections, in the desktop order, each tagged with its compact tab (null = desktop only).
export function elementPanel(el: El, pi: number): Sec[] {
  const out: Sec[] = []
  const add = (tab: PanelTab | null, ...nodes: Node[]) => out.push({ tab, nodes })
  const addLast = (tab: PanelTab, ...nodes: Node[]) => out.push({ tab, nodes, last: true })
  add(
    null,
    h(
      'h3',
      { class: ui.heading },
      { text: 'Testo', image: 'Immagine', tape: 'Nastro', box: 'Blocco' }[el.type] + ` · pag. ${pi + 1}`,
    ),
  )
  if (el.type === 'text') {
    addLast(
      'testo',
      field(
        'Testo',
        h('textarea', {
          class: ui.textarea,
          value: el.text,
          oninput: (e: Event) =>
            liveChange(() => {
              // Keeps the per-word styles of the parts not retyped (runs.ts replaceText).
              setRuns(el, replaceText(runsOf(el), target<HTMLTextAreaElement>(e).value))
            }),
        }),
      ),
    )
    add(
      'stile',
      field(
        'Font',
        select(el.font, FONTS, (v) =>
          change(() => {
            el.font = v
          }),
        ),
      ),
      field(
        'Dimensione',
        range(el.size, 2, 40, 0.2, (v) =>
          liveChange(() => {
            el.size = v
          }),
        ),
      ),
      field(
        'Colore',
        swatches(el.color, COLOR_KEYS, (v) =>
          change(() => {
            el.color = v
          }),
        ),
      ),
    )
    if (el.font === 'ransom')
      add(
        'stile',
        h(
          'div',
          { class: 'row' },
          h(
            'button',
            {
              class: ui.btn,
              onclick: () =>
                change(() => {
                  el.seed = seed()
                }),
            },
            '🎲 Rimescola lettere',
          ),
        ),
      )
    else
      add(
        'stile',
        field(
          'Sfondo',
          select(el.bg, { none: 'Nessuno', strips: 'Strisce ritagliate', block: 'Blocco pieno' }, (v) =>
            change(() => {
              el.bg = v
            }),
          ),
        ),
        h(
          'div',
          { class: 'row' },
          (['left', 'center', 'right', 'justify'] as const).map((a) =>
            h(
              'button',
              {
                class: ui.toggle(el.align === a),
                'aria-label': a,
                onclick: () =>
                  change(() => {
                    el.align = a
                  }),
              },
              { left: '⇤', center: '↔', right: '⇥', justify: '☰' }[a],
            ),
          ),
        ),
      )
    add('stile', ...wordStylePanel(el))
    add('testo', ...textStylePanel(el), ...deformPanel(el))
    add('effetti', ...effectsPanel(el))
  } else if (el.type === 'image') {
    const reprocess = async (fn: () => void) => {
      pushHistory()
      fn()
      markEdited()
      await processImage(el)
      save()
      render()
    }
    let ctTimer: ReturnType<typeof setTimeout> | undefined
    let ctSnap: ZineDoc | null = null
    // While the slider is dragged the element and the page update but the panel stays (so the sheet's peek
    // row survives); the full render comes on `change`, with one undo step for the whole drag.
    const setContrast = async (v: number, full: boolean) => {
      el.contrast = v
      markEdited()
      await processImage(el)
      save()
      if (full) render()
      else {
        renderStage()
        renderNavSoon()
      }
    }
    const contrast = range(el.contrast, -80, 150, 5, (v) => {
      ctSnap ??= cloneDoc(ed.zine)
      clearTimeout(ctTimer)
      ctTimer = setTimeout(() => void setContrast(v, false), 150)
    })
    contrast.addEventListener('change', () => {
      clearTimeout(ctTimer)
      if (ctSnap) pushHistory(ctSnap)
      ctSnap = null
      void setContrast(+contrast.value, true)
    })
    add(
      'effetti',
      field(
        'Effetto',
        select(el.mode, IMG_MODES, (v) => {
          void reprocess(() => {
            el.mode = v
          })
        }),
      ),
      field('Contrasto', contrast),
      field(
        'Inchiostro',
        swatches(
          el.tint,
          COLOR_KEYS.filter((k) => k !== 'paper'),
          (v) => {
            void reprocess(() => {
              el.tint = v
            })
          },
        ),
      ),
      check('inverti', el.invert, (v) => {
        void reprocess(() => {
          el.invert = v
        })
      }),
      check('il bianco diventa trasparente (multiply)', el.multiply, (v) =>
        change(() => {
          el.multiply = v
        }),
      ),
    )
    add(
      'pos',
      h(
        'div',
        { class: 'row' },
        h(
          'button',
          {
            class: ui.btn,
            title: 'Tutta la foto visibile, dentro i margini',
            onclick: () => change(() => fitImage(el, pi, 'contain')),
          },
          'Adatta',
        ),
        h(
          'button',
          {
            class: ui.btn,
            title: 'Riempie la pagina fino al bordo (al vivo)',
            onclick: () => change(() => fitImage(el, pi, 'cover')),
          },
          'Riempi al vivo',
        ),
      ),
    )
  } else if (el.type === 'tape') {
    add(
      'stile',
      field(
        'Tipo',
        select(el.color, { masking: 'Carta', clear: 'Trasparente', pink: 'Rosa', black: 'Nero (isolante)' }, (v) =>
          change(() => {
            el.color = v
          }),
        ),
      ),
    )
  } else {
    add(
      'stile',
      field(
        'Colore',
        swatches(el.fill, COLOR_KEYS, (v) =>
          change(() => {
            el.fill = v
          }),
        ),
      ),
      field(
        'Opacità',
        range(el.opacity, 0.1, 1, 0.05, (v) =>
          liveChange(() => {
            el.opacity = v
          }),
        ),
      ),
    )
  }
  const nums = el as unknown as Record<string, number>
  const keys: [string, string][] = [
    ['x', 'X'],
    ['y', 'Y'],
    ['w', 'L'],
    ...(el.type === 'text' ? [] : ([['h', 'A']] as [string, string][])),
    ['rot', '°'],
  ]
  add(
    'pos',
    h('h3', { class: ui.heading }, 'Posizione'),
    h(
      'div',
      { class: 'z-pos' },
      ...keys.map(([k, l]) =>
        field(
          l,
          h('input', {
            type: 'number',
            class: ui.input,
            step: k === 'rot' ? 1 : 0.5,
            value: nums[k] || 0,
            onchange: (e: Event) =>
              change(() => {
                const v = +target(e).value
                if (el.type === 'image' && k === 'w') el.h = r1((v * el.h) / el.w)
                if (el.type === 'image' && k === 'h') el.w = r1((v * el.w) / el.h)
                nums[k] = v
              }),
          }),
        ),
      ),
    ),
    h(
      'div',
      { class: 'row' },
      h(
        'button',
        {
          class: ui.btn,
          onclick: () =>
            change(() => {
              el.z = nextZ(pi)
            }),
        },
        'In primo piano',
      ),
      h(
        'button',
        {
          class: ui.btn,
          onclick: () =>
            change(() => {
              const els = pageAt(pi).els
              els.forEach((e) => {
                e.z = (e.z || 0) + 1
              })
              el.z = 0
            }),
        },
        'Sullo sfondo',
      ),
      compact() && h('button', { class: ui.btn, 'data-act': 'layers-open' }, 'Livelli'),
      h(
        'button',
        { class: ui.toggle(isLocked(el)), 'aria-pressed': String(isLocked(el)), onclick: () => toggleLock(el) },
        isLocked(el) ? '🔒 Bloccato' : 'Blocca',
      ),
    ),
    h(
      'div',
      { class: 'row' },
      h('button', { class: ui.btn, onclick: duplicate }, 'Duplica'),
      h('button', { class: ui.btn, onclick: () => moveToOtherPage(el, pi) }, 'Sposta su altra pag.'),
      h('button', { class: ui.danger, onclick: removeSel }, 'Elimina'),
    ),
  )
  return out
}
