import { useCallback, useEffect, useRef } from 'react'
import type { EventMark } from '../../lib/db'
import { hideEvents, toggleDislike, toggleGoing, toggleHidden, toggleSaved } from '../../lib/eventInterestSync'
import { useUndoSnackbar } from '../../lib/useUndoSnackbar'
import { otherDates } from './groups'
import type { EventItem } from './types'

const hiddenLabel = (n: number) => (n > 1 ? `Nascoste tutte le ${n} date` : 'Evento nascosto')

/**
 * ★, "Ci vado", 👎 and Nascondi for event cards, with the Undo snackbar state.
 * Shared by every page that shows EventCards. The handlers are stable (they
 * read the current rows from Dexie), so memoised cards only re-render when
 * their own props change. `marks` is the page's live event id -> mark map: a
 * mark may be stored under an id its event no longer has (markState.ts).
 * `events`: every live event, where the other dates of a repeating one are.
 */
export function useEventActions(marks: ReadonlyMap<string, EventMark>, events: readonly EventItem[], now: number) {
  const ref = useRef({ marks, events, now })
  useEffect(() => {
    ref.current = { marks, events, now }
  })
  const { trigger: triggerUndo, pending: pendingUndo, confirmUndo } = useUndoSnackbar()
  const shownId = (e: EventItem) => ref.current.marks.get(e.id)?.id
  /** The dates that go with this one; the ones the owner marked are left alone. */
  const datesOf = (e: EventItem) =>
    otherDates(e, ref.current.events, ref.current.now).filter((d) => !ref.current.marks.has(d.id))

  const onToggleSave = useCallback(
    (e: EventItem) =>
      void toggleSaved(e, shownId(e)).then(({ on, undo }) => {
        if (!on) triggerUndo('Tolto dai salvati', undo)
      }),
    [triggerUndo],
  )
  const onToggleGoing = useCallback((e: EventItem) => void toggleGoing(e, shownId(e)), [])
  // Hiding makes the card vanish, so both ways of doing it offer one Undo, for all the dates.
  const onToggleHide = useCallback(
    (e: EventItem) =>
      void toggleHidden(e, datesOf(e), shownId(e)).then(({ hidden, undo }) => {
        if (hidden > 0) triggerUndo(hiddenLabel(hidden), undo)
      }),
    [triggerUndo],
  )
  const onDislike = useCallback(
    (e: EventItem) =>
      void toggleDislike(e, datesOf(e), shownId(e)).then(({ hidden, undo }) => {
        if (hidden > 0) triggerUndo(`${hiddenLabel(hidden)} · classifica aggiornata`, undo)
      }),
    [triggerUndo],
  )
  const onHideMany = useCallback(
    (picked: readonly EventItem[]) =>
      void hideEvents(picked, picked.flatMap(datesOf)).then(({ hidden, undo }) => {
        if (hidden > 0) triggerUndo(`${hidden} ${hidden === 1 ? 'evento nascosto' : 'eventi nascosti'}`, undo)
      }),
    [triggerUndo],
  )
  return { triggerUndo, pendingUndo, confirmUndo, onToggleSave, onToggleGoing, onToggleHide, onDislike, onHideMany }
}
