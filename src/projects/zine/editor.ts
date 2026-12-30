import { FONT_FACES } from './looks'
import { applyMode, layoutRoot, render, layoutStage } from './view'
import { bindEvents } from './events'
import { bindGestures } from './gestures'
import { bindSheets } from './sheets'
import { ed, on, dom, openEditor } from './state'
import { flushSave, showDoc } from './history'
import type { SaveWarning } from './saving'
import { followCaret, bindWriting, stopWriting } from './writing'
import { isTouchDevice } from './util'
import { type ZineDoc, loadDoc } from './doc'

/* ZINE//SPORCA: editor di zine A5 rilegabili. Port of the standalone vanilla tool (public/tools/zine/app.js)
   as modules: mountZine(container) builds the UI inside `container` and returns a cleanup that removes every
   global listener, the print root and the @page style. Plain DOM on purpose (not React): the editor re-renders
   by hand and drags mutate the nodes directly. Data stays in its own per-device IndexedDB 'zine-sporca'.
   Shared state: state.ts (one editor at a time). */

const WARNINGS: Record<NonNullable<SaveWarning>, string> = {
  load: 'Non riesco ad aprire la zine salvata: le modifiche che fai ora non vengono salvate. Chiudi e riapri la pagina per riprovare.',
  save: 'Non salvata: salva il .json per non perdere le modifiche.',
}

const readSaved = (raw: unknown): ZineDoc => {
  const z = raw as Partial<ZineDoc>
  if (!Array.isArray(z.pages)) throw new Error('saved zine without pages')
  return loadDoc(z)
}

export function mountZine(root: HTMLElement): () => void {
  openEditor(root)
  const me = ed
  const nodes = dom
  bindWriting()
  bindSheets()
  bindEvents()
  bindGestures()

  const relayout = () => {
    if (me.disposed) return
    const changed = applyMode()
    layoutRoot()
    if (changed) render()
    else layoutStage()
  }
  on(window, 'resize', relayout)
  on(window, 'online', relayout)
  on(window, 'offline', relayout)
  // The stage also changes size without a window resize (dashboard sidebar collapsing).
  const ro = new ResizeObserver(() => {
    layoutStage()
    if (ed.editing) followCaret()
  })
  ro.observe(dom.stage)
  window.visualViewport?.addEventListener('resize', relayout, { signal: ed.ac.signal })
  window.visualViewport?.addEventListener('scroll', relayout, { signal: ed.ac.signal })
  me.saver.onWarning = (w) => {
    nodes.warn.hidden = !w
    nodes.warn.querySelector('.z-warn-msg')!.textContent = w ? WARNINGS[w] : ''
  }
  // Save at once when the tab is hidden or closed (iOS kills background PWAs). Text being typed is in the doc
  // only when writing ends, so that comes first; without edits nothing is written.
  const saveNow = () => {
    stopWriting()
    flushSave()
  }
  on(window, 'pagehide', saveNow)
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && saveNow(), {
    signal: ed.ac.signal,
  })

  /* ---------- boot ---------- */
  // Touch: no auto-zoom when an input or the page text gets focus (iOS still allows pinch-zoom).
  const vpMeta = document.querySelector<HTMLMetaElement>('meta[name="viewport"]')
  const vpPrev = vpMeta?.content
  if (vpMeta && isTouchDevice() && !/maximum-scale/.test(vpPrev ?? '')) vpMeta.content = `${vpPrev}, maximum-scale=1`
  applyMode()
  layoutRoot()
  render()
  // No edits until the saved zine is in (a moment): they would be made on the blank one.
  root.inert = true
  const boot = async () => {
    const saved = await me.saver.open(readSaved)
    if (me.disposed) return me.saver.close()
    root.inert = false
    if (!saved) return
    me.zine = saved
    showDoc()
  }
  void boot()
  void Promise.all(FONT_FACES.map((f) => document.fonts.load(f).catch(() => []))).then(() => {
    if (!me.disposed) render()
  })

  return () => {
    me.disposed = true
    saveNow()
    if (me.liveTimer) clearTimeout(me.liveTimer)
    clearTimeout(me.navTimer)
    clearTimeout(me.followTimer)
    cancelAnimationFrame(me.followFrame)
    if (vpMeta && vpPrev != null) vpMeta.content = vpPrev
    me.ac.abort()
    ro.disconnect()
    if (nodes.printDlg.open) nodes.printDlg.close()
    if (nodes.progDlg.open) nodes.progDlg.close()
    if (nodes.newDlg.open) nodes.newDlg.close()
    me.saver.close()
    nodes.printRoot.remove()
    nodes.pdfRoot.remove()
    nodes.pageStyle.remove()
    document.documentElement.classList.remove('zine-mounted')
    root.innerHTML = ''
    root.inert = false
  }
}
