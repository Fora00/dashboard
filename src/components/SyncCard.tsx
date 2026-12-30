import { confirm } from '../lib/confirm'
import { useState } from 'react'
import { syncEnabled, signOut } from '../lib/sync'
import type { CloudSync } from '../lib/cloudSync'
import { useSyncStatus } from '../lib/useSyncStatus'
import {
  PRIVATE_DATA_LABEL,
  clearPrivateData,
  privateDataSummary,
  removePrivateDataConfirm,
  type PrivateDataSummary,
} from '../lib/privateData'
import { discardDeadConfirm } from '../lib/syncHealth'
import { useAuth } from '../lib/useAuth'
import { friendlyError } from '../lib/friendlyError'
import { relativeTimeIt } from '../lib/format'
import { Button } from './Button'
import { Card } from './Card'
import { OtpLoginForm } from './OtpLoginForm'
import { EmptyCloudChoice } from './EmptyCloudChoice'
import { SyncSwitchRow } from './SyncSwitchRow'

// Sign-in / sync status card. Pages show it in the sheet behind the ☁️ of their title (SyncCloud, PageHeader's
// `sync`); only /settings and /sharing mount it in the page. Signed out it shows the shared email -> code form
// (OtpLoginForm, C7). Only whitelisted emails can sign in (enforced server-side).
// Copy is Italian, like the sync switch.
//
// Pass the project's sync engine (e.g. `import { sync } from '../../lib/linksSync'`)
// as `sync` to show live sync state on the signed-in card: pending-changes
// badge, last-synced time, and a visible error line when a push was rejected,
// with Retry (requeue the rejected changes) and Discard (drop them, take the
// server's version — confirmed first). Without the prop the card behaves
// exactly as before.
//
// Right after a sign-out from this card, if owner-only data (Life, Learning, Meal Diary,
// the owner's events) is still on the device, the signed-out card offers to
// remove it, warning first about changes that never reached the server. It is
// only ever an offer: nothing is removed without the user's explicit tap.
//
// Signed in with a switchable engine (every one but the home layout's), the
// card also carries the project's sync switch (SY1, SyncSwitchRow): off, the
// status reads "Solo su questo dispositivo" and changes wait on this device.

interface SyncCardProps {
  sync?: CloudSync | undefined
  /** Without the card frame: inside the ☁️ sheet (SyncCloud). */
  plain?: boolean
}

export function SyncCard({ sync, plain = false }: SyncCardProps) {
  const Frame = plain ? 'div' : Card
  const gap = plain ? 'pb-3' : 'mb-6'
  const session = useAuth()
  const status = useSyncStatus(sync)
  const [error, setError] = useState<string | null>(null)
  const [deadBusy, setDeadBusy] = useState(false)
  // Set right after a sign-out that left private data on this device.
  const [privateOffer, setPrivateOffer] = useState<PrivateDataSummary | null>(null)
  const [privateBusy, setPrivateBusy] = useState(false)
  const [privateRemoved, setPrivateRemoved] = useState(false)

  if (!syncEnabled) {
    return (
      <Frame className={`${gap} text-sm text-slate-500 dark:text-slate-400`}>
        ☁️ La sincronizzazione cloud non è configurata in questa versione: i dati restano solo su questo dispositivo.
      </Frame>
    )
  }

  if (session === undefined) return null

  if (session) {
    // Without a sync engine: original single-row card, unchanged.
    if (!sync) {
      return (
        <Frame className={`${gap} flex items-center justify-between gap-3 text-sm`}>
          <span className="min-w-0 truncate text-slate-500 dark:text-slate-400">
            ☁️ Sincronizzato come <span className="text-slate-800 dark:text-slate-200">{session.user.email}</span>
          </span>
          <Button variant="ghost" onClick={() => void handleSignOut()}>
            Esci
          </Button>
        </Frame>
      )
    }

    const switchable = !sync.alwaysOn
    const localOnly = switchable && status.localOnly
    return (
      <Frame className={`${gap} space-y-2 text-sm`}>
        <div className="flex items-center justify-between gap-3">
          <span className="min-w-0 truncate text-slate-500 dark:text-slate-400">
            ☁️ {localOnly ? 'Accesso come' : 'Sincronizzato come'}{' '}
            <span className="text-slate-800 dark:text-slate-200">{session.user.email}</span>
          </span>
          <Button variant="ghost" onClick={() => void handleSignOut()}>
            Esci
          </Button>
        </div>
        {switchable && <SyncSwitchRow projectId={sync.projectId} />}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
          {status.pending > 0 && (
            <span className="rounded-full bg-amber-500/15 px-2 py-0.5 font-medium text-amber-700 dark:text-amber-300">
              {status.pending} in attesa
            </span>
          )}
          {localOnly && <span>Solo su questo dispositivo</span>}
          {!localOnly && status.syncing && <span>Sincronizzazione…</span>}
          {!localOnly && !status.syncing && status.lastSyncedAt && (
            <span>Sincronizzato {relativeTimeIt(status.lastSyncedAt)}</span>
          )}
        </div>
        {status.lastError && (
          <div className="space-y-2">
            <p className="text-rose-600 dark:text-rose-400">⚠️ {status.lastError}</p>
            {status.dead > 0 && (
              <div className="flex flex-wrap gap-2">
                <Button variant="ghost" disabled={deadBusy} onClick={() => void retryDead(sync)}>
                  Riprova
                </Button>
                <Button variant="danger" disabled={deadBusy} onClick={() => void discardDead(sync)}>
                  Scarta
                </Button>
              </div>
            )}
          </div>
        )}
        <EmptyCloudChoice sync={sync} />
        {status.skipped > 0 && (
          <p className="text-xs text-slate-500">
            {status.skipped === 1
              ? '1 riga illeggibile dal server ignorata'
              : `${status.skipped} righe illeggibili dal server ignorate`}
          </p>
        )}
      </Frame>
    )
  }

  async function handleSignOut() {
    setPrivateRemoved(false)
    try {
      await signOut()
    } catch (err) {
      setError(friendlyError(err))
      return
    }
    // Best effort: if the count fails, simply don't offer.
    const summary = await privateDataSummary().catch(() => null)
    if (summary && summary.rows + summary.unsynced > 0) setPrivateOffer(summary)
  }

  async function removePrivateData(summary: PrivateDataSummary) {
    const ok = await confirm({ ...removePrivateDataConfirm(summary.unsynced), confirmLabel: 'Rimuovi', danger: true })
    if (!ok) return
    setPrivateBusy(true)
    setError(null)
    try {
      await clearPrivateData()
      setPrivateOffer(null)
      setPrivateRemoved(true)
    } catch (err) {
      setError(friendlyError(err))
    } finally {
      setPrivateBusy(false)
    }
  }

  async function retryDead(engine: CloudSync) {
    setDeadBusy(true)
    try {
      await engine.retryDead()
    } finally {
      setDeadBusy(false)
    }
  }

  async function discardDead(engine: CloudSync) {
    const n = status.dead
    const ok = await confirm({ ...discardDeadConfirm(n), confirmLabel: 'Scarta', danger: true })
    if (!ok) return
    setDeadBusy(true)
    try {
      await engine.discardDead()
    } finally {
      setDeadBusy(false)
    }
  }

  return (
    <Frame className={`${gap} space-y-3 text-sm`}>
      {privateOffer && (
        <div className="space-y-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3">
          <p className="text-slate-700 dark:text-slate-200">
            I tuoi dati privati ({PRIVATE_DATA_LABEL}) sono ancora su questo dispositivo. Chi lo usa può leggerli.
          </p>
          {privateOffer.unsynced > 0 && (
            <p className="text-rose-600 dark:text-rose-400">
              ⚠️{' '}
              {privateOffer.unsynced === 1
                ? '1 modifica non è ancora arrivata nel cloud. Rimuovendo la perdi per sempre: per tenerla, accedi di nuovo prima.'
                : `${privateOffer.unsynced} modifiche non sono ancora arrivate nel cloud. Rimuovendo le perdi per sempre: per tenerle, accedi di nuovo prima.`}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button variant="danger" disabled={privateBusy} onClick={() => void removePrivateData(privateOffer)}>
              Rimuovi i dati privati da questo dispositivo
            </Button>
            <Button variant="ghost" disabled={privateBusy} onClick={() => setPrivateOffer(null)}>
              Tienili
            </Button>
          </div>
        </div>
      )}
      {privateRemoved && (
        <p className="text-slate-600 dark:text-slate-300">
          Dati privati rimossi da questo dispositivo. La copia nel cloud resta.
        </p>
      )}
      <OtpLoginForm
        intro="☁️ Accedi per sincronizzare i dati tra i tuoi dispositivi e condividerli."
        onSignedIn={() => {
          setPrivateOffer(null)
          setPrivateRemoved(false)
          setError(null)
        }}
      />
      {error && <p className="text-rose-600 dark:text-rose-400">{error}</p>}
    </Frame>
  )
}
