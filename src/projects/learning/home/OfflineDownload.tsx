// "Scarica per offline" (E4a): course content is not in the PWA precache. A course is cached by the service
// worker (runtime cache 'learning-courses', vite.config.ts) when its chunk is first loaded; this button puts
// every course and every Vocabolario words file there at once, so all of them work offline afterwards.
// The state shown is the cache's real content (offlineCourses.ts), checked again on every visit.
import { useEffect, useState } from 'react'
import { Button } from '../../../components/Button'
import { readString, writeString } from '../../../lib/safeStorage'
import { useOnline } from '../../../lib/useOnline'
import { addAll, contentUrls, missingFrom, openContentCache } from './offlineCourses'

// Set once the button was used on this device: from then on, files missing after an update are worth a warning.
// (It used to hold the build time of the last download: any value counts.)
const WANTED_KEY = 'learning.offlineDownload'

type State =
  | { kind: 'checking' }
  | { kind: 'unavailable' }
  | { kind: 'missing'; n: number; total: number; tried: boolean }
  | { kind: 'running'; done: number; total: number }
  | { kind: 'done' }

/** Files the build needs and the ones not on this device; null when it can't be told. */
async function check(): Promise<{ all: string[]; missing: string[]; cache: Cache } | null> {
  if (typeof caches === 'undefined') return null
  const all = await contentUrls(import.meta.env.BASE_URL)
  if (!all) return null
  const cache = await openContentCache()
  return { all, missing: await missingFrom(cache, all), cache }
}

const stateOf = (c: Awaited<ReturnType<typeof check>>, tried: boolean): State =>
  !c
    ? { kind: 'unavailable' }
    : c.missing.length === 0
      ? { kind: 'done' }
      : { kind: 'missing', n: c.missing.length, total: c.all.length, tried }

/** `settled`: the home has finished loading the courses by itself (online, that alone brings back most files an
 *  update changed). Checked again then, and only then worth a warning. */
export function OfflineDownload({ settled }: { settled: boolean }) {
  const online = useOnline()
  const [state, setState] = useState<State>({ kind: 'checking' })
  const [wanted, setWanted] = useState(() => readString(WANTED_KEY) !== null)

  useEffect(() => {
    let live = true
    void check()
      .catch(() => null)
      .then(
        (c) =>
          live && setState((s) => (s.kind === 'running' || (s.kind === 'missing' && s.tried) ? s : stateOf(c, false))),
      )
    return () => {
      live = false
    }
  }, [settled])

  async function download() {
    setState({ kind: 'running', done: 0, total: 0 })
    try {
      const c = await check()
      if (!c) return setState({ kind: 'unavailable' })
      const total = c.missing.length
      await addAll(c.cache, c.missing, (done) => setState({ kind: 'running', done, total }))
      const after = stateOf({ ...c, missing: await missingFrom(c.cache, c.all) }, true)
      writeString(WANTED_KEY, '1')
      setWanted(true)
      setState(after)
    } catch {
      setState({ kind: 'unavailable' })
    }
  }

  const running = state.kind === 'running'
  const progress = running && state.total > 0 ? `${state.done}/${state.total}` : '…'
  const stale = settled && state.kind === 'missing' && wanted && !state.tried
  const noWorker =
    typeof navigator !== 'undefined' && 'serviceWorker' in navigator && !navigator.serviceWorker.controller

  return (
    <div className="flex flex-col gap-2 border-t border-slate-200 pt-3 text-sm dark:border-slate-800">
      <div className="flex items-center justify-between gap-3">
        <p
          className={`min-w-0 ${stale ? 'text-amber-700 dark:text-amber-400' : 'text-slate-500 dark:text-slate-400'}`}
          aria-live="polite"
        >
          {state.kind === 'running'
            ? `Scarico ${progress}`
            : state.kind === 'done'
              ? 'Tutti i corsi disponibili offline.'
              : state.kind === 'missing' && state.tried
                ? `${state.n} su ${state.total} non scaricati: riprova con una connessione stabile.`
                : stale
                  ? `⚠️ L'app si è aggiornata: ${state.n} su ${state.total} file dei corsi da riscaricare per l'offline.`
                  : 'Offline trovi i corsi già aperti.'}
        </p>
        {state.kind !== 'done' && (
          <Button
            variant="ghost"
            onClick={() => void download()}
            disabled={!online || running || state.kind === 'checking'}
            className="shrink-0"
          >
            {running ? progress : 'Scarica per offline'}
          </Button>
        )}
      </div>
      {!online && !running && state.kind !== 'done' && (
        <p className="text-slate-500 dark:text-slate-400">Sei offline: collegati per scaricare i corsi.</p>
      )}
      {state.kind === 'done' && noWorker && (
        <p className="text-amber-700 dark:text-amber-400">
          L'app non è ancora pronta per l'offline: chiudila e riaprila.
        </p>
      )}
    </div>
  )
}
