import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { db, type CustomEvent } from '../../lib/db'
import { deleteCustomEvent } from '../../lib/customEventsSync'
import { PREFILL_KEYS, parsePrefill, type CustomEventForm } from './custom'
import type { EventItem } from './types'

/** The add/edit sheet: closed, adding (with an optional prefill) or editing a row. */
export type Editor =
  | { open: false }
  | {
      open: true
      editing: CustomEvent | null
      prefill: Partial<CustomEventForm> | null
    }

/**
 * The hand-added events sheet (CustomEventSheet): open to add or edit, the
 * share-sheet deep link, delete with Undo through `triggerUndo`.
 */
export function useCustomEditor(triggerUndo: (label: string, undo: () => void | Promise<void>) => void) {
  const [editor, setEditor] = useState<Editor>({ open: false })
  const [searchParams, setSearchParams] = useSearchParams()

  // Deep link from a Shortcut / share sheet: #/events?add=1&url=…&title=…
  // Opens the add sheet prefilled, then strips the keys so a reload or Back
  // doesn't open it again.
  useEffect(() => {
    const prefill = parsePrefill(searchParams)
    if (!PREFILL_KEYS.some((k) => searchParams.has(k))) return
    // oxlint-disable-next-line react/set-state-in-effect -- syncs the URL deep-link params into the add sheet, then strips them
    if (prefill) setEditor({ open: true, editing: null, prefill })
    const next = new URLSearchParams(searchParams)
    for (const k of PREFILL_KEYS) next.delete(k)
    setSearchParams(next, { replace: true })
  }, [searchParams, setSearchParams])

  const onEdit = useCallback((e: EventItem) => {
    void db.customEvents.get(e.id).then((row) => {
      if (row) setEditor({ open: true, editing: row, prefill: null })
    })
  }, [])
  const openAdd = () => setEditor({ open: true, editing: null, prefill: null })
  const closeEditor = () => setEditor({ open: false })
  const onDeleteCustom = (row: CustomEvent) => {
    closeEditor()
    void deleteCustomEvent(row.id).then((undo) => triggerUndo('Evento eliminato', undo))
  }
  return { editor, onEdit, openAdd, closeEditor, onDeleteCustom }
}
