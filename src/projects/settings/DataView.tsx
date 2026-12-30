import { confirm } from '../../lib/confirm'
import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../lib/db'
import { runSafe } from '../../lib/runSafe'
import { useSyncStatus } from '../../lib/useSyncStatus'
import { engines } from '../../lib/engines'
import { discardDeadConfirm, type WatchedEngine } from '../../lib/syncHealth'
import { Button } from '../../components/Button'
import { EmptyCloudChoice } from '../../components/EmptyCloudChoice'
import { Fold } from '../../components/Fold'
import { SystemStatus } from './SystemStatus'
import { deadEntries, groupOutbox, tableCounts } from './dataStats'

// Settings → "Dati su questo dispositivo": what is in the local db, for the phone
// where DevTools is awkward. Counts only (never row contents), all from
// Dexie, so it works signed out and offline. Dead-lettered changes can be
// recovered per engine (Retry all / Discard all); the buttons only appear
// for an engine that reports dead > 0.

function EngineRecovery({ engine }: { engine: WatchedEngine }) {
  const status = useSyncStatus(engine.sync)
  const [busy, setBusy] = useState(false)
  if (status.dead === 0) return null

  async function run(fn: () => Promise<void>) {
    setBusy(true)
    try {
      await fn()
    } finally {
      setBusy(false)
    }
  }
  async function discard() {
    const n = status.dead
    const ok = await confirm({ ...discardDeadConfirm(n, engine.label), confirmLabel: 'Scarta', danger: true })
    if (ok) await run(engine.sync.discardDead)
  }

  return (
    <li className="space-y-2 py-2">
      <p className="text-rose-600 dark:text-rose-400">
        ⚠️ {engine.label}: {status.dead === 1 ? '1 modifica rifiutata' : `${status.dead} modifiche rifiutate`}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="ghost"
          disabled={busy}
          onClick={() => void runSafe(() => run(engine.sync.retryDead), 'Nuovo tentativo non riuscito')()}
        >
          Riprova tutte
        </Button>
        <Button
          variant="danger"
          disabled={busy}
          onClick={() => void runSafe(discard, 'Non sono riuscito a scartarle')()}
        >
          Scarta tutte
        </Button>
      </div>
    </li>
  )
}

function Body() {
  const counts = useLiveQuery(() => tableCounts())
  const outbox = useLiveQuery(() => db.outbox.toArray())
  const groups = groupOutbox(outbox ?? [])
  const dead = deadEntries(outbox ?? [])

  return (
    <div className="space-y-4">
      <SystemStatus />

      {engines.map((e, i) => (
        <EmptyCloudChoice key={`${e.label}-${i}`} sync={e.sync} label={e.label} />
      ))}

      <div>
        <h3 className="mb-1 font-medium text-slate-700 dark:text-slate-300">Righe per tabella</h3>
        {counts === undefined ? (
          <p className="text-slate-500 dark:text-slate-400">…</p>
        ) : (
          <ul className="divide-y divide-slate-200 dark:divide-slate-700/60">
            {counts.map((c) => (
              <li key={c.name} className="flex min-h-8 items-center justify-between gap-3">
                <span className="min-w-0 truncate text-slate-600 dark:text-slate-400">{c.name}</span>
                <span className="tabular-nums text-slate-800 dark:text-slate-200">{c.rows}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <h3 className="mb-1 font-medium text-slate-700 dark:text-slate-300">In attesa di sincronizzazione</h3>
        {groups.length === 0 ? (
          <p className="text-slate-500 dark:text-slate-400">Niente in coda.</p>
        ) : (
          <ul className="divide-y divide-slate-200 dark:divide-slate-700/60">
            {groups.map((g) => (
              <li key={g.table} className="flex min-h-8 items-center justify-between gap-3">
                <span className="min-w-0 truncate text-slate-600 dark:text-slate-400">{g.table}</span>
                <span className="shrink-0 tabular-nums text-slate-800 dark:text-slate-200">
                  {g.pending} in attesa
                  {g.dead > 0 && <span className="text-rose-600 dark:text-rose-400"> · rifiutate: {g.dead}</span>}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {dead.length > 0 && (
        <div>
          <h3 className="mb-1 font-medium text-slate-700 dark:text-slate-300">Modifiche rifiutate</h3>
          <ul className="divide-y divide-slate-200 dark:divide-slate-700/60">
            {dead.map((e) => (
              <li key={e.seq} className="flex min-h-8 items-center justify-between gap-3">
                <span className="min-w-0 truncate text-slate-600 dark:text-slate-400">
                  {e.table} · {e.rowId}
                </span>
                <span className="shrink-0 tabular-nums text-slate-500 dark:text-slate-400">
                  {e.op}, tentativi: {e.tries ?? 0}
                </span>
              </li>
            ))}
          </ul>
          <ul className="divide-y divide-slate-200 dark:divide-slate-700/60">
            {engines.map((w, i) => (
              <EngineRecovery key={`${w.label}-${i}`} engine={w} />
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

export function DataView() {
  const dead = useLiveQuery(() => db.outbox.filter((e) => !!e.dead).count())
  return (
    <Fold title="Dati su questo dispositivo" summary={dead ? `⚠️ rifiutate: ${dead}` : ''}>
      <Body />
    </Fold>
  )
}
