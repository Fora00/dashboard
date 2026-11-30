import { useState, type ReactNode } from 'react'
import { confirm } from '../lib/confirm'
import { enginesFor } from '../lib/syncHealth'
import { cloudDeleteAllowed, turnSyncOff, turnSyncOn, useSyncChoice } from '../lib/syncSwitch'
import { useOwner } from '../lib/useOwner'
import { Button } from './Button'
import { Sheet } from './Sheet'
import { SwitchTrack } from './Switch'

// The per-project cloud-sync switch (SY1), used by SyncCard (one project) and
// /settings (every project the user can see). Turning it on is immediate;
// turning it off asks what to do with the cloud copy: keep it (frozen) or
// delete it, the latter only where it belongs to this user alone
// (cloudDeleteAllowed). Local data always stays.

// supabase-js reports fetch failures as a plain "Failed to fetch" (or "Load
// failed" on Safari): make that readable.
function friendly(message: string): string {
  if (/failed to fetch|load failed|network/i.test(message)) {
    return 'Server non raggiungibile: controlla la connessione e riprova. La sincronizzazione resta spenta.'
  }
  return message
}

interface Props {
  projectId: string
  /** Row label (default "Sincronizza tra dispositivi"). */
  label?: string
  /** Shown before the label (e.g. the project icon on /settings). */
  icon?: ReactNode
}

export function SyncSwitchRow({ projectId, label = 'Sincronizza tra dispositivi', icon }: Props) {
  const choice = useSyncChoice(projectId)
  const owner = useOwner() === true
  const [sheet, setSheet] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const deletable = cloudDeleteAllowed(projectId, owner)
  // Learning keeps one copy per person: deleting removes only this user's progress.
  const ownRowsOnly = projectId === 'learning'

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError(null)
    try {
      await action()
    } catch (err) {
      setError(friendly(err instanceof Error ? err.message : String(err)))
    } finally {
      setBusy(false)
    }
  }

  function toggle() {
    if (busy || choice.loading) return
    if (!choice.on) void run(() => turnSyncOn(projectId))
    else setSheet(true)
  }

  function keep() {
    setSheet(false)
    void run(() => turnSyncOff(projectId, enginesFor(projectId), { deleteCloud: false }))
  }

  async function remove() {
    setSheet(false)
    const ok = await confirm({
      title: ownRowsOnly ? 'Eliminare i tuoi progressi dal cloud?' : 'Eliminare la copia nel cloud?',
      body:
        'I dati restano su questo dispositivo. Gli altri tuoi dispositivi smettono di sincronizzare e tengono la loro copia. ' +
        'Se riattivi la sincronizzazione, questo dispositivo la ricarica nel cloud.',
      confirmLabel: 'Elimina dal cloud',
      danger: true,
    })
    if (!ok) return
    await run(() => turnSyncOff(projectId, enginesFor(projectId), { deleteCloud: true }))
  }

  return (
    <div>
      <button
        type="button"
        role="switch"
        aria-checked={choice.on}
        aria-label={icon ? undefined : label}
        disabled={busy || choice.loading}
        onClick={toggle}
        className="flex min-h-11 w-full items-center gap-3 text-left disabled:opacity-60"
      >
        {icon}
        <span className="min-w-0 flex-1">
          <span className="block text-slate-800 dark:text-slate-200">{label}</span>
          <span className="block text-xs text-slate-500 dark:text-slate-400">
            {choice.on ? 'Sincronizzato tra i tuoi dispositivi' : 'Solo su questo dispositivo'}
            {choice.isDefault && ' (predefinito)'}
          </span>
        </span>
        <SwitchTrack checked={choice.on} />
      </button>
      {error && <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{error}</p>}

      <Sheet open={sheet} onClose={() => setSheet(false)} title="Disattivare la sincronizzazione?">
        <div className="space-y-3 text-sm">
          <p className="text-slate-600 dark:text-slate-300">
            I dati restano su questo dispositivo e continuano a funzionare. Le modifiche non arrivano più agli altri
            tuoi dispositivi.
          </p>
          {deletable ? (
            <>
              <p className="text-slate-600 dark:text-slate-300">
                {ownRowsOnly
                  ? 'Cosa fare dei tuoi progressi nel cloud? Quelli degli altri non vengono toccati.'
                  : 'Cosa fare della copia nel cloud?'}
              </p>
              <div className="flex flex-col gap-2 pb-3">
                <Button variant="ghost" onClick={keep}>
                  Mantieni copia nel cloud
                </Button>
                <Button variant="danger" onClick={() => void remove()}>
                  Elimina dal cloud
                </Button>
              </div>
            </>
          ) : (
            <>
              <p className="text-slate-600 dark:text-slate-300">
                È un progetto condiviso: spegnere la sincronizzazione ferma solo la tua. I dati nel cloud restano per
                chi lo condivide e non vengono eliminati.
              </p>
              <div className="flex flex-col gap-2 pb-3">
                <Button variant="ghost" onClick={keep}>
                  Disattiva
                </Button>
                <Button variant="ghost" onClick={() => setSheet(false)}>
                  Annulla
                </Button>
              </div>
            </>
          )}
        </div>
      </Sheet>
    </div>
  )
}
