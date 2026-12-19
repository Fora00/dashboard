import { liveQuery } from 'dexie'
import { useSyncExternalStore } from 'react'
import { db } from '../../lib/db'
import { emojiIndex } from './moneyGroups'

// Soldi: a category name with its GreenBooks emoji in front. The emojis come
// with the totals import (moneyTotals.emoji); one shared live query feeds every
// name on the page, so a long list does not open a query per row.

let index: ReadonlyMap<string, string> = new Map()
let sub: { unsubscribe: () => void } | null = null
const listeners = new Set<() => void>()

function subscribe(fn: () => void) {
  listeners.add(fn)
  sub ??= liveQuery(() => db.moneyTotals.toArray()).subscribe({
    next: (rows) => {
      index = emojiIndex(rows)
      for (const l of listeners) l()
    },
    error: (e: unknown) => console.error('category emojis', e),
  })
  return () => {
    listeners.delete(fn)
    if (listeners.size === 0) {
      sub?.unsubscribe()
      sub = null
    }
  }
}

function useCategoryEmoji(name: string): string | null {
  const emojis = useSyncExternalStore(subscribe, () => index)
  const e = emojis.get(name)
  // "Macchina 🚗" already shows it.
  return e && !name.includes(e) ? e : null
}

export function CategoryName({ name }: { name: string }) {
  const emoji = useCategoryEmoji(name)
  return (
    <>
      {emoji && <span aria-hidden>{emoji} </span>}
      {name}
    </>
  )
}
