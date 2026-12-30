import { useEffect, useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../lib/db'
import { fetchEventsFile, romeDate, withCurrentTags } from './model'

export type FetchState = 'loading' | 'ok' | 'offline' | 'missing'

/**
 * events.json through the offline cache (Dexie): the cached copy is live, the
 * network refresh replaces it. `cache` is null until Dexie answered, undefined
 * when nothing is cached yet. `now` is read once per mount / refresh, and
 * again when the Rome day has changed (see below).
 */
export function useEventsFile() {
  const stored = useLiveQuery(() => db.eventsCache.get('latest'), [], null)
  const cache = useMemo(() => (stored ? { ...stored, file: withCurrentTags(stored.file) } : stored), [stored])
  const [fetchState, setFetchState] = useState<FetchState>('loading')
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    let cancelled = false
    void (async () => {
      const out = await fetchEventsFile()
      if (cancelled) return
      if (out.kind === 'ok' && out.file.events.length === 0) {
        // An empty (or all-malformed) file never replaces the offline cache.
        setFetchState('offline')
      } else if (out.kind === 'ok') {
        await db.eventsCache.put({ id: 'latest', file: out.file, fetchedAt: Date.now() })
        setNow(Date.now())
        setFetchState('ok')
      } else {
        setFetchState(out.kind)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  // An app left open past midnight (an iPhone PWA resumed the next morning)
  // must not keep yesterday's clock: on coming back to the foreground, and
  // once a minute while open, `now` moves on when the Rome day changed. That
  // also drops a date chip picked yesterday (filters.ts activeChip, EV2).
  useEffect(() => {
    const check = () => {
      if (document.visibilityState !== 'visible') return
      const t = Date.now()
      setNow((cur) => (romeDate(cur) === romeDate(t) ? cur : t))
    }
    document.addEventListener('visibilitychange', check)
    window.addEventListener('focus', check)
    const timer = window.setInterval(check, 60_000)
    return () => {
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('focus', check)
      window.clearInterval(timer)
    }
  }, [])

  return { cache, fetchState, now }
}
