import { useCallback, useSyncExternalStore } from 'react'
import type { SyncStatus } from './cloudSync'
import { healthSources, type HealthSource, type SyncEngine } from './engines'

// One place that watches every project's sync engine (and the extra syncs in
// engines.ts healthSources, e.g. Local Transfer), so a failure shows up
// wherever the user is, not only on the failing project's own page.

/** Confirm text for discarding rejected changes (DataView + SyncCard). */
export function discardDeadConfirm(n: number, label?: string): { title: string; body: string } {
  return {
    title: `Discard ${n === 1 ? 'this rejected change' : `these ${n} rejected changes`}${label ? ` (${label})` : ''}?`,
    body: "This device will take the server's version instead. This can't be undone.",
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

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

/** Pure: what, if anything, is wrong with one engine right now.
 *  `stuckFor` is how long this engine has had unsynced changes, in ms. */
export function issueFor(status: SyncStatus, stuckFor: number): { severity: Severity; message: string } {
  if (status.dead > 0) {
    return {
      severity: 'error',
      message: `${plural(status.dead, 'change')} rejected by the server and kept on this device only`,
    }
  }
  // Sync switched off: pending changes wait on this device by choice.
  if (status.localOnly) return { severity: 'ok', message: '' }
  if (status.pullFailed) {
    return { severity: 'warn', message: "couldn't fetch the latest data; what you see may be out of date" }
  }
  if (status.retrying > 0) {
    return { severity: 'warn', message: `${plural(status.retrying, 'change')} failed to upload and will be retried` }
  }
  if (status.pending > 0 && stuckFor >= STUCK_AFTER_MS) {
    return { severity: 'warn', message: `${plural(status.pending, 'change')} still waiting to upload` }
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
