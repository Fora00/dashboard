import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { isTypingTarget, listKeyAction, moveSelection, rangeBetween } from './selection'
import type { EventItem } from './types'
import type { EventMark } from '../../lib/db'

/**
 * Master-detail (lg+, UI2): the event shown in the detail panel and the arrow
 * keys that move it. Local UI state only; below lg cards expand inline and
 * this stays unused.
 */
export function useActiveEvent(
  order: readonly string[],
  events: EventItem[],
  marksRaw: readonly EventMark[] | undefined,
  selecting: boolean,
) {
  // undefined = nothing chosen yet: the first event of the list is shown. null = closed by the owner.
  const [picked, setActiveId] = useState<string | null | undefined>(undefined)
  const activeId = picked === undefined ? (order[0] ?? null) : picked
  const listRef = useRef<HTMLDivElement>(null)
  // The shown event, even after it leaves the list (hidden, filtered out) so
  // Unhide/Save stay at hand; a saved one may only exist as its mark snapshot.
  const activeEvent = useMemo(() => {
    if (activeId === null) return null
    return events.find((e) => e.id === activeId) ?? marksRaw?.find((m) => m.id === activeId)?.event ?? null
  }, [activeId, events, marksRaw])
  const onActivate = useCallback((e: EventItem) => {
    setActiveId(e.id)
    // Safari doesn't focus a clicked button: keep the keyboard on the list so
    // the arrows work right after a click (no ring: the list has no outline).
    const list = listRef.current
    if (list && !list.contains(document.activeElement)) list.focus({ preventScroll: true })
  }, [])
  const focusCard = (id: string) => {
    const btn = listRef.current?.querySelector<HTMLElement>(`[data-event-id="${CSS.escape(id)}"]`)
    btn?.focus({ preventScroll: true })
    btn?.scrollIntoView({ block: 'nearest' })
  }
  const onListKeyDown = (ev: KeyboardEvent<HTMLElement>) => {
    if (ev.defaultPrevented || selecting || isTypingTarget(ev.target as HTMLElement)) return
    const action = listKeyAction(ev)
    if (!action) return
    if (action.kind === 'clear') {
      if (activeId === null) return
      ev.preventDefault()
      const prev = activeId
      setActiveId(null)
      // Focus was maybe inside the panel that is about to empty: back to the card.
      if (!listRef.current?.contains(document.activeElement)) focusCard(prev)
      return
    }
    const next = moveSelection(order, activeId, action.move)
    if (next === null) return
    ev.preventDefault()
    setActiveId(next)
    focusCard(next)
  }
  return { activeId, setActiveId, activeEvent, onActivate, onListKeyDown, listRef }
}

/** Multi-select: pick several cards (shift-click picks a range), hide them in one go. */
export function useMultiSelect(order: readonly string[]) {
  const [selecting, setSelecting] = useState(false)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set())
  // The last card picked is the anchor; the list order is read through a ref
  // so onSelect stays stable for the memoised cards.
  const orderRef = useRef(order)
  useEffect(() => {
    orderRef.current = order
  })
  const anchorRef = useRef<string | null>(null)
  const onSelect = useCallback((e: EventItem, range = false) => {
    const from = anchorRef.current
    anchorRef.current = e.id
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (range && from !== null) {
        for (const id of rangeBetween(orderRef.current, from, e.id)) next.add(id)
      } else if (!next.delete(e.id)) next.add(e.id)
      return next
    })
  }, [])
  const exitSelect = () => {
    anchorRef.current = null
    setSelecting(false)
    setSelectedIds(new Set())
  }
  return { selecting, setSelecting, selectedIds, setSelectedIds, onSelect, exitSelect }
}
