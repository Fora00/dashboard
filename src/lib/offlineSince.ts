// OF11 "Offline da…": how long this device has been holding changes it could not send.
// The first moment the outboxes went from empty to non-empty is kept in localStorage, so the
// count survives reloads and days without a connection; it is cleared once everything is sent.

/** localStorage key: epoch ms since this device has had unsent changes. */
export const PENDING_SINCE_KEY = 'sync.pendingSince'
/** Shown only after this long: a short offline stretch is already covered by OfflineBanner. */
export const OFFLINE_SINCE_AFTER_MS = 24 * 60 * 60_000

const DAY = 24 * 60 * 60_000

/** Pure: the label, or null when there is nothing worth saying. */
export function offlineSinceLabel(pending: number, since: number | null, now: number): string | null {
  if (pending <= 0 || since === null || now - since < OFFLINE_SINCE_AFTER_MS) return null
  const days = Math.floor((now - since) / DAY)
  const changes = pending === 1 ? '1 modifica' : `${pending} modifiche`
  return `⏳ ${changes} da sincronizzare · da ${days === 1 ? '1 giorno' : `${days} giorni`}`
}

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

/** Keeps the stored "since" in step with the pending count; returns it (null = nothing pending). */
export function trackPendingSince(pending: number, now: number, store: Store): number | null {
  const raw = store.getItem(PENDING_SINCE_KEY)
  const stored = raw !== null && Number.isFinite(Number(raw)) ? Number(raw) : null
  if (pending <= 0) {
    if (raw !== null) store.removeItem(PENDING_SINCE_KEY)
    return null
  }
  if (stored === null) {
    store.setItem(PENDING_SINCE_KEY, String(now))
    return now
  }
  return stored
}
