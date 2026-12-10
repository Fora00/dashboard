import { useCallback, useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'
import { healthSources } from '../lib/engines'
import { offlineSinceLabel, trackPendingSince } from '../lib/offlineSince'
import { useAuth } from '../lib/useAuth'

// OF11: slim strip under SyncHealth when this device has held unsent changes for over a day
// (days offline). Hidden when signed out and for engines whose sync is switched off (localOnly).
// Tapping opens the project holding the most pending changes (its SyncCard).

let cache: { key: string; value: { label: string; path: string } | null } = { key: '', value: null }

function snapshot() {
  let pending = 0
  let top = { n: 0, path: '/' }
  for (const e of healthSources) {
    const s = e.sync.getStatus()
    if (s.localOnly) continue
    pending += s.pending
    if (s.pending > top.n) top = { n: s.pending, path: e.path }
  }
  const now = Date.now()
  const since = trackPendingSince(pending, now, localStorage)
  const label = offlineSinceLabel(pending, since, now)
  const key = `${label}|${top.path}`
  if (key !== cache.key) cache = { key, value: label ? { label, path: top.path } : null }
  return cache.value
}

export function OfflineSince() {
  const session = useAuth()
  const subscribe = useCallback((onChange: () => void) => {
    const unsubs = healthSources.map((e) => e.sync.subscribe(onChange))
    const timer = setInterval(onChange, 60_000)
    return () => {
      unsubs.forEach((u) => u())
      clearInterval(timer)
    }
  }, [])
  const v = useSyncExternalStore(subscribe, snapshot, snapshot)
  if (!session || !v) return null
  return (
    <div
      role="status"
      className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs font-medium text-amber-700 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300"
    >
      <Link to={v.path} className="underline underline-offset-2">
        {v.label}
      </Link>
    </div>
  )
}
