import { useState } from 'react'
import type { CloudSync } from '../lib/cloudSync'
import { confirm } from '../lib/confirm'
import { runSafe } from '../lib/runSafe'
import { acceptEmptyConfirm, emptyCloudText } from '../lib/syncHealth'
import { useSyncStatus } from '../lib/useSyncStatus'
import { Button } from './Button'

// The question an engine asks when the cloud suddenly has next to nothing of what this device holds
// (cloudSync.ts, emptyCloud): keep these rows and send them back, or accept and drop them here too.
// Nothing shows while all is well. In the ☁️ sheet (SyncCard) and in Settings (DataView).

export function EmptyCloudChoice({ sync, label }: { sync: CloudSync; label?: string }) {
  const status = useSyncStatus(sync)
  const [busy, setBusy] = useState(false)
  const n = status.emptyCloud
  if (n === 0 || status.localOnly) return null

  async function run(fn: () => Promise<void>) {
    setBusy(true)
    try {
      await fn()
    } finally {
      setBusy(false)
    }
  }
  async function accept() {
    const ok = await confirm({ ...acceptEmptyConfirm(n, label), confirmLabel: 'Cancella qui', danger: true })
    if (ok) await run(sync.acceptEmpty)
  }

  return (
    <div className="space-y-2">
      <p className="text-rose-600 dark:text-rose-400">
        ⚠️ {label ? `${label}: ` : ''}
        {emptyCloudText(n)}.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button disabled={busy} onClick={() => void runSafe(() => run(sync.keepLocal), 'Invio non riuscito')()}>
          Tieni e rimanda nel cloud
        </Button>
        <Button
          variant="danger"
          disabled={busy}
          onClick={() => void runSafe(accept, 'Non sono riuscito a cancellarle')()}
        >
          Accetta il cloud
        </Button>
      </div>
    </div>
  )
}
