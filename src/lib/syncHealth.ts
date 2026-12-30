import { useCallback, useSyncExternalStore } from 'react'
import type { SyncStatus } from './cloudSync'
import { healthSources, type HealthSource, type SyncEngine } from './engines'

// One place that watches every project's sync engine (and the extra syncs in
// engines.ts healthSources, e.g. Local Transfer), so a failure shows up
// wherever the user is, not only on the failing project's own page.

/** Confirm text for discarding rejected changes (DataView + SyncCard). */
export function discardDeadConfirm(n: number, label?: string): { title: string; body: string } {
  return {
    title: `Scartare ${n === 1 ? 'questa modifica rifiutata' : `queste ${n} modifiche rifiutate`}${label ? ` (${label})` : ''}?`,
    body: 'Questo dispositivo userà invece la versione del server. L’operazione non si può annullare.',
  }
}

/** Texts for an emptied cloud (status.emptyCloud, cloudSync.ts): the line and the confirm of "accept". */
export function emptyCloudText(n: number): string {
  return `il cloud sembra vuoto: ${n} righe sono solo su questo dispositivo. Sincronizzazione ferma, qui non è stato cancellato niente`
}
export function acceptEmptyConfirm(n: number, label?: string): { title: string; body: string } {
  return {
    title: `Cancellare ${n} righe da questo dispositivo${label ? ` (${label})` : ''}?`,
    body: 'Scegli così solo se le hai cancellate tu da un altro dispositivo. L’operazione non si può annullare.',
  }
}

/** What health needs of an engine (lib/engines.ts is the one list). */
export type WatchedEngine = Pick<SyncEngine, 'label' | 'path' | 'sync'>

export type Severity = 'ok' | 'warn' | 'error'

export interface SyncIssue {
  label: string
  path: string
  severity: Severity
  message: string
}

/** A transient problem becomes visible only after this long, so a quick
 *  offline blip or a single retry doesn't flash a warning. */
export const STUCK_AFTER_MS = 2 * 60_000

const modifiche = (n: number) => (n === 1 ? '1 modifica' : `${n} modifiche`)

/** Pure: what, if anything, is wrong with one engine right now.
 *  `stuckFor` is how long this engine has had unsynced changes, in ms. */
export function issueFor(status: SyncStatus, stuckFor: number): { severity: Severity; message: string } {
  if (status.dead > 0) {
    return {
      severity: 'error',
      message: `${modifiche(status.dead)} ${status.dead === 1 ? 'rifiutata' : 'rifiutate'} dal server e ${status.dead === 1 ? 'tenuta' : 'tenute'} solo su questo dispositivo`,
    }
  }
  // Sync switched off: pending changes wait on this device by choice.
  if (status.localOnly) return { severity: 'ok', message: '' }
  if (status.emptyCloud > 0) return { severity: 'error', message: emptyCloudText(status.emptyCloud) }
  if (status.pullFailed) {
    return {
      severity: 'warn',
      message: 'impossibile scaricare i dati più recenti: quello che vedi potrebbe non essere aggiornato',
    }
  }
  if (status.retrying > 0) {
    return {
      severity: 'warn',
      message: `${modifiche(status.retrying)} non ${status.retrying === 1 ? 'caricata' : 'caricate'}: nuovo tentativo in corso`,
    }
  }
  if (status.pending > 0 && stuckFor >= STUCK_AFTER_MS) {
    return {
      severity: 'warn',
      message: `${modifiche(status.pending)} ancora in attesa di essere ${status.pending === 1 ? 'caricata' : 'caricate'}`,
    }
  }
  return { severity: 'ok', message: '' }
}

/** Pure: the issues across all engines, worst first. `since` maps an engine
 *  to when it first had pending changes (undefined = none). */
export function collectIssues(
  watched: readonly HealthSource[],
  statuses: readonly SyncStatus[],
  since: ReadonlyMap<HealthSource['sync'], number>,
  now: number,
): SyncIssue[] {
  const out: SyncIssue[] = []
  watched.forEach((e, i) => {
    const t = since.get(e.sync)
    const { severity, message } = issueFor(statuses[i]!, t === undefined ? 0 : now - t)
    if (severity !== 'ok') out.push({ label: e.label, path: e.path, severity, message })
  })
  return out.sort((a, b) => (a.severity === b.severity ? 0 : a.severity === 'error' ? -1 : 1))
}

// --- React binding ----------------------------------------------------------

const since = new Map<HealthSource['sync'], number>()
let cache: { key: string; issues: SyncIssue[] } = { key: '', issues: [] }

function snapshot(): SyncIssue[] {
  const now = Date.now()
  const statuses = healthSources.map((e) => e.sync.getStatus())
  statuses.forEach((s, i) => {
    const e = healthSources[i]!.sync
    if (s.pending > 0) {
      if (!since.has(e)) since.set(e, now)
    } else since.delete(e)
  })
  const issues = collectIssues(healthSources, statuses, since, now)
  // useSyncExternalStore needs a stable reference while nothing changed.
  const key = JSON.stringify(issues)
  if (key !== cache.key) cache = { key, issues }
  return cache.issues
}

/** Live list of sync problems across every project; empty when healthy. */
export function useSyncIssues(): SyncIssue[] {
  const subscribe = useCallback((onChange: () => void) => {
    const unsubs = healthSources.map((e) => e.sync.subscribe(onChange))
    // The "stuck for 2 minutes" rule needs a tick even when nothing emits.
    const timer = setInterval(onChange, 30_000)
    return () => {
      unsubs.forEach((u) => u())
      clearInterval(timer)
    }
  }, [])
  return useSyncExternalStore(subscribe, snapshot, snapshot)
}
