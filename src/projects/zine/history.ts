import type { ZineDoc } from './doc'
import { clamp } from './util'
import { ed, findEl, spreads, N } from './state'
import { render, renderStage } from './view'
import { renderNavSoon } from './navPanel'

// Saving, undo and redo. Every edit goes through change (one undo step) or liveChange (sliders).

/** A deep copy of plain data that shares its strings: photos are megabytes of data URL each, and structuredClone
 *  would copy them all again for every undo step. */
export function cloneDoc<T>(v: T): T {
  if (Array.isArray(v)) return v.map((x: unknown) => cloneDoc(x)) as T
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, cloneDoc(x)])) as T
  return v
}

export function save() {
  if (ed.saveTimer) clearTimeout(ed.saveTimer)
  ed.saveTimer = setTimeout(flushSave, 400)
}

export function flushSave() {
  if (ed.saveTimer) clearTimeout(ed.saveTimer)
  ed.saveTimer = null
  if (ed.store.db) ed.store.set('zine', ed.zine).catch((e: unknown) => console.warn('save failed', e))
}

export function pushHistory(snap?: ZineDoc) {
  ed.past.push(snap || cloneDoc(ed.zine))
  if (ed.past.length > 40) ed.past.shift()
  ed.future = []
}

export function change(fn: () => void) {
  pushHistory()
  fn()
  save()
  render()
}

export function liveChange(fn: () => void) {
  if (!ed.liveTimer) pushHistory()
  if (ed.liveTimer) clearTimeout(ed.liveTimer)
  ed.liveTimer = setTimeout(() => {
    ed.liveTimer = null
  }, 700)
  fn()
  save()
  renderStage()
  renderNavSoon()
}

export function undo() {
  const prev = ed.past.pop()
  if (!prev) return
  ed.future.push(cloneDoc(ed.zine))
  ed.zine = prev
  afterLoad()
}

export function redo() {
  const next = ed.future.pop()
  if (!next) return
  ed.past.push(cloneDoc(ed.zine))
  ed.zine = next
  afterLoad()
}

export function afterLoad() {
  if (ed.sel && !findEl(ed.sel)) ed.sel = null
  ed.cur = clamp(ed.cur, 0, spreads().length - 1)
  ed.selPage = clamp(ed.selPage, 0, N() - 1)
  save()
  render()
}
