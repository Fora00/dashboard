// Livelli (T13): the z order of a page's elements, top first, and the lock flag. Pure; the editor wraps the
// mutations in change() so undo covers them.

export interface Layer {
  id: string
  z: number
  /** Locked: not selectable or movable by touching the page, only from the Livelli list. Absent = unlocked. */
  locked?: boolean
}

/** Absent in every element saved before T13: unlocked. */
export const isLocked = (el: { locked?: unknown }) => el.locked === true

/**
 * The elements top first: highest z first; at equal z the later one in the array is drawn on top (the page
 * renders a stable ascending sort).
 */
export function layerOrder<T extends Layer>(els: readonly T[]): T[] {
  return els
    .map((el, i) => ({ el, i }))
    .sort((a, b) => (b.el.z || 0) - (a.el.z || 0) || b.i - a.i)
    .map((x) => x.el)
}

/** Write z = n…1 down the given top-first order (keeps the elements' array order). */
function renumber(top: readonly Layer[]) {
  top.forEach((el, i) => {
    el.z = top.length - i
  })
}

/** Move element `id` to position `to` of the top-first list (0 = top). Returns false if nothing changed. */
export function moveLayerTo(els: readonly Layer[], id: string, to: number): boolean {
  const top = layerOrder(els)
  const from = top.findIndex((e) => e.id === id)
  if (from < 0) return false
  const t = Math.max(0, Math.min(top.length - 1, to))
  if (t === from) return false
  const [el] = top.splice(from, 1)
  top.splice(t, 0, el!)
  renumber(top)
  return true
}

/** One step up (`delta` = -1, towards the top) or down (+1) in the top-first list. */
export function moveLayer(els: readonly Layer[], id: string, delta: number): boolean {
  const from = layerOrder(els).findIndex((e) => e.id === id)
  if (from < 0) return false
  const to = from + delta
  if (to < 0 || to >= els.length) return false
  return moveLayerTo(els, id, to)
}
