import { saveTextFile } from '../../lib/share'
import { FALLBACK_DPI } from './pdfRetry'
import { FONT_FACES } from './looks'
import { flushSave, markEdited } from './history'
import { h, isTouchDevice } from './util'
import { isMini, ed, N, dom, q, compact } from './state'
import { layoutEffects } from './effects'
import { pageSizeOf } from './kind'
import { setVars, renderPage } from './renderPage'
import { type PrintOptions, miniImposition, selectSides, slug } from './imposition'
import { ui } from './ui'

// Print, PDF and .json.

// Default rasterization resolution for "Scarica PDF" ("Qualità PDF" in the dialog; A4 sheet = 2923 x 2067 px, well under iOS canvas limits).
export const PDF_DPI = 250

// iPhone/iPad default (T16): lighter on memory when the zine has no saved Qualità.
export const TOUCH_PDF_DPI = 200

/** Home-screen web app (iOS): there a download opens the file full-screen with no way back (T16). */
export const isStandalone = () =>
  (navigator as Navigator & { standalone?: boolean }).standalone === true ||
  window.matchMedia('(display-mode: standalone)').matches

export function downloadBlob(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob)
  const a = h('a', { href: url, download: name })
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

// Builds the imposed sheets into `into`; returns the sheet size in mm. Used by print and by the PDF.
export function buildSheets(opt: PrintOptions, into: HTMLElement) {
  into.innerHTML = ''
  into.classList.toggle('no-paper', !opt.paper)
  setVars()
  if (isMini()) {
    // One A4 landscape sheet: 4 x 2 cells, the top row turned (imposition.ts); marks = folds + the cut.
    const { w: cw, h: ch } = pageSizeOf(ed.zine)
    const sheet = h(
      'div',
      { class: 'sheet mini' },
      miniImposition().map((c) =>
        h(
          'div',
          {
            class: 'cell' + (c.rotated ? ' turned' : ''),
            style: { left: c.col * cw + 'mm', top: c.row * ch + 'mm' },
          },
          renderPage(c.page),
        ),
      ),
    )
    if (opt.marks)
      sheet.append(
        ...[1, 2, 3].map((c) => h('div', { class: 'mfold v', style: { left: c * cw + 'mm' } })),
        h('div', { class: 'mfold h', style: { left: '0', width: cw + 'mm' } }),
        h('div', { class: 'mfold h', style: { left: 3 * cw + 'mm', width: cw + 'mm' } }),
        h('div', { class: 'mcut', style: { left: cw + 'mm', width: 2 * cw + 'mm' } }, h('span', {}, '✂')),
      )
    into.append(sheet)
    return { w: 297, h: 210 }
  }
  if (opt.mode === 'single') {
    for (let pi = 0; pi < N(); pi++) into.append(h('div', { class: 'sheet a5' }, renderPage(pi)))
    return { w: 148, h: 210 }
  }
  for (const s of selectSides(N(), opt.sides)) {
    const shift = s.i * opt.creep // fogli interni: contenuto verso il dorso
    const sheet = h(
      'div',
      { class: 'sheet' },
      renderPage(s.pages[0], { creep: shift }),
      renderPage(s.pages[1], { creep: -shift }),
    )
    if (opt.marks) sheet.append(h('div', { class: 'fold t' }), h('div', { class: 'fold b' }))
    into.append(sheet)
  }
  return { w: 297, h: 210 }
}

export async function sheetsReady(into: HTMLElement) {
  await Promise.all(FONT_FACES.map((f) => document.fonts.load(f).catch(() => [])))
  await document.fonts.ready
  await Promise.all([...into.querySelectorAll('img')].map((i) => i.decode().catch(() => {})))
}

export function printInfo() {
  const f = dom.printForm.elements
  const mode = (f.namedItem('mode') as HTMLSelectElement).value,
    n = N(),
    mini = isMini(),
    touch = isTouchDevice(),
    pdfBtn = touch ? 'Crea PDF' : 'Scarica PDF'
  q('.z-format').style.display = mini ? 'none' : ''
  q('.booklet-only').style.display = !mini && mode === 'booklet' ? '' : 'none'
  q('.z-marks').style.display = mini || mode === 'booklet' ? '' : 'none'
  q('.z-marks-label').textContent = mini ? 'segni di piega e di taglio' : 'segni di piega'
  q('.z-dpi-warn').hidden = !(touch && (f.namedItem('dpi') as HTMLSelectElement).value === '300')
  q('.z-sum').innerHTML = mini
    ? 'Mini zine: 8 pagine su <b>1 foglio A4</b>, solo fronte.'
    : mode === 'booklet'
      ? `${n} pagine → <b>${n / 4} fogli A4</b> fronte/retro.`
      : `${n} pagine A5 singole, in ordine.`
  // iPhone/iPad (T16): the only path is the PDF, then the iOS share sheet (Stampa, Salva su File, AirDrop).
  const phoneHow = !touch
    ? ''
    : `<b>Da iPhone/iPad</b>: ${pdfBtn} → <b>Stampa o salva…</b> → Stampa. ` +
      (mini
        ? 'Solo fronte, carta <b>A4</b>.'
        : mode === 'booklet'
          ? 'Attiva <b>Fronte/retro</b> (lato corto) se la stampante lo offre; altrimenti scegli Lati = <b>Solo fronti</b>, stampa, rimetti i fogli nel cassetto e crea il PDF con <b>Solo retri</b>.'
          : 'Oppure Salva su File / AirDrop per mandarlo in copisteria.') +
      '<br>Il PDF ha già la misura giusta: AirPrint lo stampa al 100%.<br><br>'
  q('.z-info').innerHTML =
    phoneHow +
    (mini
      ? `Stampa: <b>solo fronte</b>, <b>orizzontale</b>, scala <b>100%</b>, margini <b>nessuno</b>.<br>1. Piega in 8 (a metà per il lungo, poi due volte per il corto) e riapri.<br>2. Piega a metà per il corto e taglia dalla piega lungo la linea ✂ (fino all’incrocio).<br>3. Riapri, piega per il lungo con la stampa fuori, spingi i lati verso il centro.<br>4. Chiudi a libretto con la copertina (pagina 1) davanti.<br><b>${pdfBtn}</b> fa il foglio già impaginato (A4 orizzontale).`
      : mode === 'booklet'
        ? `Stampa: <b>orizzontale</b>, margini <b>nessuno</b>, scala <b>100%</b>, fronte-retro <b>lato corto</b>.<br>Piega a metà, impila i fogli uno dentro l'altro, spilla sul dorso (2 punti).<br><b>${pdfBtn}</b> fa un file già impaginato (A4 orizzontale) da stampare dove vuoi.`
        : `Già ruotate e numerate. Perfetto da mandare in copisteria per spirale o brossura: chiedi “imposizione libretto” se vogliono farla loro.`)
}

export function readPrintForm(): PrintOptions {
  const f = dom.printForm.elements
  const val = (n: string) => (f.namedItem(n) as HTMLInputElement).value
  const chk = (n: string) => (f.namedItem(n) as HTMLInputElement).checked
  return {
    mode: val('mode') === 'single' ? 'single' : 'booklet',
    sides: val('sides') as PrintOptions['sides'],
    creep: +val('creep') || 0,
    marks: chk('marks'),
    paper: chk('paper'),
    dpi: [200, 250, 300].includes(+val('dpi')) ? +val('dpi') : PDF_DPI,
  }
}

const defaultDpi = () => (isTouchDevice() ? TOUCH_PDF_DPI : PDF_DPI)

export function openPrint() {
  if (ed.pdfBusy || dom.printDlg.open) return
  const f = dom.printForm.elements
  const p = ed.zine.print
  ;(f.namedItem('mode') as HTMLSelectElement).value = p.mode
  ;(f.namedItem('sides') as HTMLSelectElement).value = p.sides
  ;(f.namedItem('creep') as HTMLInputElement).value = String(p.creep)
  ;(f.namedItem('marks') as HTMLInputElement).checked = p.marks
  ;(f.namedItem('paper') as HTMLInputElement).checked = p.paper
  const touch = isTouchDevice()
  ;(f.namedItem('dpi') as HTMLSelectElement).value = String(p.dpi ?? defaultDpi())
  // iPhone/iPad (T16): no window.print() (unreliable in a home-screen app, AirPrint may scale); one path
  // through the PDF. The how-to is folded on a phone sheet, open on desktop.
  q('.z-print-ok').hidden = touch
  q('.z-pdf-btn').textContent = touch ? 'Crea PDF' : 'Scarica PDF'
  q<HTMLDetailsElement>('.z-how').open = !compact()
  dom.printForm.oninput = printInfo
  printInfo()
  dom.printDlg.returnValue = ''
  dom.printDlg.showModal()
  // Not the Formato select: no focus ring (or picker) jumping up on a phone.
  q<HTMLElement>('#z-print-title').focus()
}

export async function onPrintClose() {
  const me = ed
  const action = dom.printDlg.returnValue
  if (action !== 'ok' && action !== 'pdf') return
  // Printing alone is not an edit: only changed options are saved.
  const old: PrintOptions = { ...ed.zine.print, dpi: ed.zine.print.dpi ?? defaultDpi() }
  const opt = readPrintForm()
  if ((Object.keys(opt) as (keyof PrintOptions)[]).some((k) => opt[k] !== old[k])) markEdited()
  ed.zine.print = opt
  flushSave()
  if (action === 'pdf') return makePdf(ed.zine.print)
  buildSheets(ed.zine.print, dom.printRoot)
  dom.pageStyle.textContent =
    ed.zine.print.mode === 'single' && !isMini()
      ? '@page { size: 148mm 210mm; margin: 0; }'
      : '@page { size: 297mm 210mm; margin: 0; }'
  await sheetsReady(dom.printRoot)
  if (me.disposed) return
  // The print root is display:none on screen: lay it out off-screen for a moment to bend curved texts.
  dom.printRoot.classList.add('measure')
  layoutEffects(dom.printRoot)
  dom.printRoot.classList.remove('measure')
  const prev = document.title
  document.title = slug(ed.zine.title)
  window.print()
  document.title = prev
}

export function progress(msg: string, value: number | null, actions: HTMLElement[] = [], title = 'PDF') {
  dom.progDlg.querySelector('h2')!.textContent = title
  dom.progMsg.textContent = msg
  if (value == null) dom.progBar.removeAttribute('value')
  else dom.progBar.value = value
  dom.progBar.style.display = value === 1 && actions.length ? 'none' : ''
  dom.progActions.replaceChildren(...actions)
  if (!dom.progDlg.open) dom.progDlg.showModal()
}

export const closeBtn = (label = 'Chiudi') =>
  h('button', { class: ui.btn, type: 'button', onclick: () => dom.progDlg.close() }, label)

export async function makePdf(opt: PrintOptions) {
  const me = ed
  const { pdfRoot, progDlg } = dom
  if (me.pdfBusy) return
  me.pdfBusy = true
  me.cancelPdf = false
  const cancel = h(
    'button',
    {
      class: ui.btn,
      type: 'button',
      onclick: () => {
        me.cancelPdf = true
      },
    },
    'Annulla',
  )
  try {
    progress('Preparo i fogli…', null, [cancel])
    const size = buildSheets(opt, pdfRoot)
    pdfRoot.classList.add('on')
    const [{ renderSheetsToPdf }] = await Promise.all([import('./pdf'), sheetsReady(pdfRoot)])
    layoutEffects(pdfRoot)
    const sheets = [...pdfRoot.querySelectorAll<HTMLElement>('.sheet')]
    let lowered = 0
    const blob = await renderSheetsToPdf(sheets, {
      widthMm: size.w,
      heightMm: size.h,
      dpi: opt.dpi ?? PDF_DPI,
      title: ed.zine.title,
      onProgress: (done, total) => progress(`Foglio ${Math.min(done + 1, total)} di ${total}…`, done / total, [cancel]),
      isCancelled: () => me.cancelPdf || me.disposed,
      fallbackDpi: FALLBACK_DPI,
      onLowered: () => lowered++,
    })
    if (!blob || me.disposed) {
      if (progDlg.open) progDlg.close()
      return
    }
    deliverPdf(blob, slug(ed.zine.title) + '.pdf', lowered)
  } catch (e) {
    console.error('PDF failed', e)
    if (!me.disposed)
      progress('Non sono riuscito a creare il PDF: ' + (e instanceof Error ? e.message : String(e)), 0, [closeBtn()])
  } finally {
    pdfRoot.classList.remove('on')
    pdfRoot.innerHTML = ''
    me.pdfBusy = false
  }
}

// Desktop: plain download, as always. iPhone/iPad (T16): a ready screen that stays until closed; "Stampa o
// salva…" opens the iOS share sheet with the file (Stampa, Salva su File, AirDrop), a fresh tap each time
// since the share needs one after the long render; a successful share closes it. Never a[download] in the
// home-screen app (the PDF would open full-screen with no way back).
export function deliverPdf(blob: Blob, name: string, lowered = 0) {
  const file = new File([blob], name, { type: 'application/pdf' })
  const mb = (blob.size / 1024 / 1024).toFixed(1)
  const low = lowered
    ? ` ${lowered === 1 ? '1 foglio è' : lowered + ' fogli sono'} a ${FALLBACK_DPI} dpi (memoria piena alla qualità scelta).`
    : ''
  const ready = `PDF pronto: ${name} (${mb} MB).${low}`
  if (!isTouchDevice()) {
    downloadBlob(name, blob)
    progress(`${ready} Controlla i download.`, 1, [closeBtn('OK')])
    return
  }
  const standalone = isStandalone()
  const canShare = typeof navigator.share === 'function' && !!navigator.canShare?.({ files: [file] })
  let url = ''
  dom.progDlg.addEventListener(
    'close',
    () => {
      const u = url
      if (u) setTimeout(() => URL.revokeObjectURL(u), 60_000)
    },
    { once: true },
  )
  const open = h(
    'button',
    {
      class: ui.btn,
      type: 'button',
      onclick: () => {
        url ||= URL.createObjectURL(blob)
        window.open(url, '_blank')
      },
    },
    'Apri',
  )
  if (canShare) {
    const actions = () => [closeBtn(), ...(standalone ? [] : [open]), share]
    const share = h(
      'button',
      {
        class: ui.primary,
        type: 'button',
        onclick: () => {
          navigator
            .share({ files: [file] })
            .then(() => dom.progDlg.close())
            .catch((e: unknown) => {
              if (e instanceof DOMException && e.name === 'AbortError') return
              progress(`${ready} Condivisione non riuscita, riprova.`, 1, actions())
            })
        },
      },
      'Stampa o salva…',
    )
    progress(`${ready} Tocca Stampa o salva… per stamparlo, salvarlo in File o mandarlo con AirDrop.`, 1, actions())
    return
  }
  if (!standalone) {
    const dl = h('button', { class: ui.primary, type: 'button', onclick: () => downloadBlob(name, blob) }, 'Scarica')
    progress(`${ready} Scarica lo mette nei download; Apri lo mostra in una nuova scheda.`, 1, [closeBtn(), open, dl])
    return
  }
  const json = h('button', { class: ui.btn, type: 'button', onclick: exportJson }, 'Salva .json')
  progress(
    `PDF pronto, ma da qui iOS non lo passa ad altre app (serve iOS 15 o più recente). Aggiorna iOS, apri la zine in Safari, oppure salvala in .json e crea il PDF dal Mac.`,
    1,
    [closeBtn(), json],
  )
}

// iPhone/iPad: the share sheet (Salva su File, AirDrop), a download only where files cannot be shared; a dismissed
// sheet does nothing. Called straight from the tap: the share needs it.
export async function exportJson() {
  const name = slug(ed.zine.title) + '.zine.json',
    text = JSON.stringify(ed.zine),
    type = 'application/json'
  if (isTouchDevice()) await saveTextFile(text, name, { type })
  else downloadBlob(name, new Blob([text], { type }))
}
