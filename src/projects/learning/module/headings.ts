/** Id prefix of the lesson's <h3>s, numbered in document order (HtmlText `anchorPrefix`). */
export const ANCHOR = 'lez-'

/** Scrolls to the lesson's nth <h3> and puts the focus there; false when there is no such heading. */
export function goToHeading(n: number | string, behavior: ScrollBehavior = 'auto'): boolean {
  const el = document.getElementById(`${ANCHOR}${n}`)
  if (!el) return false
  el.scrollIntoView({ behavior, block: 'start' })
  el.focus({ preventScroll: true })
  return true
}
