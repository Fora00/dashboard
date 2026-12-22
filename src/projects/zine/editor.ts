import { FONT_FACES } from './looks'
import { applyMode, layoutRoot, render, layoutStage } from './view'
import { bindEvents } from './events'
import { bindGestures } from './gestures'
import { bindSheets } from './sheets'
import { ed, on, dom, openEditor } from './state'
import { flushSave, afterLoad } from './history'
import { followCaret, bindWriting } from './writing'
import { isTouchDevice } from './util'
import { type ZineDoc, loadDoc } from './doc'

/* ZINE//SPORCA: editor di zine A5 rilegabili. Port of the standalone vanilla tool (public/tools/zine/app.js)
   as modules: mountZine(container) builds the UI inside `container` and returns a cleanup that removes every
   global listener, the print root and the @page style. Plain DOM on purpose (not React): the editor re-renders
   by hand and drags mutate the nodes directly. Data stays in its own per-device IndexedDB 'zine-sporca'.
   Shared state: state.ts (one editor at a time). */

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
  // Flush the debounced save when the tab is hidden or closed (iOS kills background PWAs).
  on(window, 'pagehide', flushSave)
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && flushSave(), {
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
  const boot = async () => {
    try {
      await me.store.open()
      if (me.disposed) return me.store.close()
      const saved = await me.store.get<Partial<ZineDoc>>('zine')
      if (me.disposed) return
      // Only take the saved zine if the user has not started editing in the meantime.
      if (saved && !me.past.length) {
        me.zine = loadDoc(saved)
        afterLoad()
      }
    } catch (e) {
      console.warn('IndexedDB non disponibile', e)
    }
  }
  void boot()
  void Promise.all(FONT_FACES.map((f) => document.fonts.load(f).catch(() => []))).then(() => {
    if (!me.disposed) render()
  })

  return () => {
    me.disposed = true
    if (me.saveTimer) flushSave()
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
    me.store.close()
    nodes.printRoot.remove()
    nodes.pdfRoot.remove()
    nodes.pageStyle.remove()
    document.documentElement.classList.remove('zine-mounted')
    root.innerHTML = ''
  }
}
