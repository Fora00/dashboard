import { useState } from 'react'
import type { CloudSync } from '../lib/cloudSync'
import { syncEnabled } from '../lib/sync'
import { useAuth } from '../lib/useAuth'
import { useOnline } from '../lib/useOnline'
import { useSyncStatus } from '../lib/useSyncStatus'
import { ICON_BUTTON } from './Button'
import { Sheet } from './Sheet'
import { SyncCard } from './SyncCard'

// The ☁️ beside a page title (owner, 2026-12-22: sync settings in a sheet, not a card on every page). A tap opens
// the SyncCard. Closed, it still says what needs attention: a red dot for rejected changes or an error, an amber
// one for changes that are not getting through, a crossed-out cloud when this project stays on the device, and
// "Accedi" when signed out. Changes on their way for a second show nothing: the dot would blink at every tap.

/** Drawn, not the emoji: pale grey on white hardly shows. `off` = crossed out, nothing leaves this device. */
function CloudIcon({ off }: { off: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-5.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M7 18.5a4.5 4.5 0 0 1-.6-8.96 6 6 0 0 1 11.5 1.5A3.8 3.8 0 0 1 17.5 18.5Z" />
      {off && <path d="M4 4l16 16.5" />}
    </svg>
  )
}

interface Props {
  /** The project's engine, or 'account' for a page that only needs the sign-in. */
  sync: CloudSync | 'account'
}

export function SyncCloud({ sync }: Props) {
  const engine = sync === 'account' ? undefined : sync
  const [open, setOpen] = useState(false)
  const session = useAuth()
  const status = useSyncStatus(engine)
  const online = useOnline()

  const signedOut = syncEnabled && session === null
  const signedIn = syncEnabled && !!session
  const failed = signedIn && (status.lastError !== null || status.dead > 0)
  const localOnly = !syncEnabled || (signedIn && status.localOnly)
  const stuck = signedIn && !localOnly && status.pending > 0 && (!online || status.retrying > 0)

  const state = signedOut
    ? 'accedi per sincronizzare'
    : failed
      ? 'c’è un errore'
      : localOnly
        ? 'solo su questo dispositivo'
        : stuck
          ? `${status.pending} in attesa`
          : undefined
  const label = state ? `Sincronizzazione: ${state}` : 'Sincronizzazione'

  return (
    <>
      <button
        type="button"
        aria-label={label}
        aria-haspopup="dialog"
        title={label}
        onClick={() => setOpen(true)}
        className={`${ICON_BUTTON} relative ${signedOut ? 'w-auto gap-1.5 px-2' : ''}`}
      >
        <CloudIcon off={signedOut || localOnly} />
        {signedOut && <span className="text-sm font-medium">Accedi</span>}
        {(failed || stuck) && (
          <span
            aria-hidden="true"
            className={`absolute top-1.5 right-1.5 size-2.5 rounded-full ring-2 ring-white dark:ring-slate-900 ${failed ? 'bg-rose-500' : 'bg-amber-400'}`}
          />
        )}
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Sincronizzazione">
        <SyncCard sync={engine} plain />
      </Sheet>
    </>
  )
}
