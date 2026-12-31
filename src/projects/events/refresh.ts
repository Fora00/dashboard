import { db } from '../../lib/db'
import { fetchEventsFile } from './model'
import { carryPast } from './recent'

// Keeps the offline copy of events.json fresh: asked by the Events pages, and
// by the whole app when it opens or comes back to the foreground, so a phone
// that found a connection on another page has the new events too. The question
// carries the copy's ETag: an unchanged file is a 304 with no body, and nothing
// is written. The service worker does not touch events.json (vite.config.ts).

export type FetchState = 'loading' | 'ok' | 'offline' | 'missing'

interface Refreshed {
  state: FetchState
  /** A new file is in Dexie. */
  changed: boolean
}

/** A good answer is not asked for again within this time. */
const MIN_GAP_MS = 10 * 60_000

let running: Promise<Refreshed> | null = null
let lastOk = 0

async function run(): Promise<Refreshed> {
  const cached = await db.eventsCache.get('latest')
  const out = await fetchEventsFile(cached?.etag)
  if (out.kind === 'unchanged') return { state: 'ok', changed: false }
  if (out.kind !== 'ok') return { state: out.kind, changed: false }
  // An empty (or all-malformed) file never replaces the offline copy.
  if (out.file.events.length === 0) return { state: 'offline', changed: false }
  // Published again with no new crawl: only the ETag is new.
  if (cached && cached.file.generatedAt === out.file.generatedAt) {
    await db.eventsCache.update('latest', { etag: out.etag })
    return { state: 'ok', changed: false }
  }
  const now = Date.now()
  await db.eventsCache.put({
    id: 'latest',
    file: out.file,
    fetchedAt: now,
    etag: out.etag,
    past: carryPast(cached, out.file, now),
  })
  return { state: 'ok', changed: true }
}

/** Never throws; calls made while one is running share it. */
export function refreshEvents(): Promise<Refreshed> {
  if (!running && Date.now() - lastOk < MIN_GAP_MS) return Promise.resolve({ state: 'ok', changed: false })
  running ??= run()
    .catch((): Refreshed => ({ state: 'offline', changed: false }))
    .then((r) => {
      if (r.state === 'ok') lastOk = Date.now()
      running = null
      return r
    })
  return running
}

/** App-wide (App.tsx). Only on a device that already has a copy: a guest of another project never downloads the file. */
export function startEventsRefresh(): () => void {
  const check = async () => {
    if (document.visibilityState !== 'visible') return
    if ((await db.eventsCache.count()) > 0) await refreshEvents()
  }
  const onVisible = () => void check().catch(() => {})
  onVisible()
  document.addEventListener('visibilitychange', onVisible)
  window.addEventListener('online', onVisible)
  return () => {
    document.removeEventListener('visibilitychange', onVisible)
    window.removeEventListener('online', onVisible)
  }
}
