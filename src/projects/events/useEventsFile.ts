import { useEffect, useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../lib/db'
import { romeDate, withCurrentTags } from './model'
import { refreshEvents, type FetchState } from './refresh'

/** Coming back to the page after this long, "already started" is worked out again. */
const STALE_CLOCK_MS = 10 * 60_000

/**
 * events.json through the offline cache (Dexie): the cached copy is live, the
 * network refresh (refresh.ts) replaces it. `cache` is null until Dexie
 * answered, undefined when nothing is cached yet. `now` is read once per mount
 * / refresh, and again on coming back later or when the Rome day has changed.
 */
export function useEventsFile() {
  const stored = useLiveQuery(() => db.eventsCache.get('latest'), [], null)
  const cache = useMemo(() => (stored ? { ...stored, file: withCurrentTags(stored.file) } : stored), [stored])
  const [fetchState, setFetchState] = useState<FetchState>('loading')
  const [now, setNow] = useState(() => Date.now())

  // An app left open past midnight (an iPhone PWA resumed the next morning)
  // must not keep yesterday's clock: on coming back to the foreground, and
  // once a minute while open, `now` moves on when the Rome day changed. That
  // also drops a date chip picked yesterday (filters.ts activeChip, EV2).
  useEffect(() => {
    let gone = false
    const refresh = async () => {
      const { state, changed } = await refreshEvents()
      if (gone) return
      if (changed) setNow(Date.now())
      setFetchState(state)
    }
    const tick = (maxAge: number) => {
      if (document.visibilityState !== 'visible') return
      const t = Date.now()
      setNow((cur) => (romeDate(cur) === romeDate(t) && t - cur < maxAge ? cur : t))
    }
    const onBack = () => {
      tick(STALE_CLOCK_MS)
      if (document.visibilityState === 'visible') void refresh()
    }
    void refresh()
    document.addEventListener('visibilitychange', onBack)
    window.addEventListener('focus', onBack)
    const timer = window.setInterval(() => tick(Infinity), 60_000)
    return () => {
      gone = true
      document.removeEventListener('visibilitychange', onBack)
      window.removeEventListener('focus', onBack)
      window.clearInterval(timer)
    }
  }, [])

  return { cache, fetchState, now }
}
