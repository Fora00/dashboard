import { confirm } from '../../lib/confirm'
import { downloadBlob } from '../../lib/downloadBlob'
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, requestPersistentStorage, type TransferFile } from '../../lib/db'
import { formatBytes, formatDateTime } from '../../lib/format'
import { shareFile, shareOrCopy } from '../../lib/share'
import { useOnline } from '../../lib/useOnline'
import { useAuth } from '../../lib/useAuth'
import { useUndoSnackbar } from '../../lib/useUndoSnackbar'
import {
  deleteFile,
  downloadRemote,
  listRemote,
  removeRemote,
  signedLink,
  syncTransfer,
  transferStatus,
  type RemoteFile,
} from '../../lib/transferSync'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { PageHeader } from '../../components/PageHeader'
import { EmptyState } from '../../components/EmptyState'
import { SyncCard } from '../../components/SyncCard'
import { Snackbar } from '../../components/Snackbar'
import { SkeletonList } from '../../components/Skeleton'
import { runSafe } from '../../lib/runSafe'
import { filesFromTransfer, hasFiles } from './drop'

export function LocalTransfer() {
  const online = useOnline()
  const session = useAuth()
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragActive, setDragActive] = useState(false)
  const [remote, setRemote] = useState<RemoteFile[] | null>(null)
  const [busy, setBusy] = useState(false)
  const { pending, trigger, confirmUndo } = useUndoSnackbar()
  const cloud = useSyncExternalStore(transferStatus.subscribe, transferStatus.getStatus, transferStatus.getStatus)
  const cloudProblem = session && online && (cloud.retrying > 0 || cloud.pullFailed) ? cloud.lastError : null

  const files = useLiveQuery(() => db.files.orderBy('createdAt').reverse().toArray())
  const totalBytes = files?.reduce((sum, f) => sum + f.size, 0) ?? 0
  const localIds = new Set(files?.map((f) => f.id) ?? [])
  // Cloud files not present on this device.
  const cloudOnly = remote?.filter((r) => !localIds.has(r.id)) ?? []

  const refreshRemote = useCallback(async () => {
    if (!session || !online) return
    setRemote(await listRemote())
  }, [session, online])

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- fetch: syncs the cloud file list when session/online changes
    void refreshRemote()
  }, [refreshRemote])

  async function addFiles(list: FileList | File[]) {
    const picked = Array.from(list)
    if (picked.length === 0) return
    await requestPersistentStorage()
    await db.files.bulkAdd(
      picked.map((file) => ({
        id: crypto.randomUUID(),
        name: file.name,
        type: file.type || 'application/octet-stream',
        size: file.size,
        blob: file,
        createdAt: Date.now(),
        synced: 0 as const,
      })),
    )
    await syncTransfer()
    await refreshRemote()
  }

  async function retryCloud() {
    await syncTransfer()
    await refreshRemote()
  }

  // Drop files anywhere on the page (Finder -> browser). A depth counter, not
  // a boolean: dragenter/dragleave fire for every child the pointer crosses,
  // which would make the overlay flicker. Same add path as the file picker.
  const dropRef = useRef<(files: File[]) => void>(() => {})
  useEffect(() => {
    dropRef.current = (files) => void runSafe(addFiles, 'Could not add files')(files)
  })
  useEffect(() => {
    let depth = 0
    const carriesFiles = (e: globalThis.DragEvent) => hasFiles(e.dataTransfer?.types)
    function onEnter(e: globalThis.DragEvent) {
      if (!carriesFiles(e)) return
      e.preventDefault()
      depth++
      setDragActive(true)
    }
    function onOver(e: globalThis.DragEvent) {
      if (!carriesFiles(e)) return
      // Required, or the browser refuses the drop (and opens the file).
      e.preventDefault()
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy'
    }
    function onLeave(e: globalThis.DragEvent) {
      if (!carriesFiles(e)) return
      depth = Math.max(0, depth - 1)
      if (depth === 0) setDragActive(false)
    }
    function onDropEvt(e: globalThis.DragEvent) {
      if (!carriesFiles(e)) return
      e.preventDefault()
      depth = 0
      setDragActive(false)
      if (e.dataTransfer) dropRef.current(filesFromTransfer(e.dataTransfer))
    }
    window.addEventListener('dragenter', onEnter)
    window.addEventListener('dragover', onOver)
    window.addEventListener('dragleave', onLeave)
    window.addEventListener('drop', onDropEvt)
    return () => {
      window.removeEventListener('dragenter', onEnter)
      window.removeEventListener('dragover', onOver)
      window.removeEventListener('dragleave', onLeave)
      window.removeEventListener('drop', onDropEvt)
    }
  }, [])

  function download(f: TransferFile) {
    downloadBlob(f.blob, f.name)
  }

  async function share(f: TransferFile) {
    const file = new File([f.blob], f.name, { type: f.type })
    if ((await shareFile(file, f.name)) === 'unsupported') download(f)
  }

  // Errors (offline, link refused) flash through runSafe at the call site.
  async function copyLink(f: TransferFile) {
    setBusy(true)
    try {
      const url = await signedLink(f)
      await shareOrCopy(url)
    } finally {
      setBusy(false)
    }
  }

  async function remove(f: TransferFile) {
    // Snapshot (including the Blob) before the delete, so Undo can re-put the
    // local row as "pending upload". deleteFile queues the cloud object's
    // removal (run now when online, else on reconnect); the re-upload on Undo
    // cancels it if it has not run yet, or puts the object back if it has.
    const snapshot: TransferFile = { ...f }
    await deleteFile(f)
    await refreshRemote()
    trigger(`Deleted "${f.name}" · Undo`, async () => {
      await db.files.put({ ...snapshot, synced: 0, remoteUrl: undefined })
      await syncTransfer()
      await refreshRemote()
    })
  }

  async function fetchRemote(r: RemoteFile) {
    setBusy(true)
    try {
      await downloadRemote(r)
    } finally {
      setBusy(false)
    }
  }

  async function deleteRemote(r: RemoteFile) {
    const ok = await confirm({
      title: `Delete "${r.name}" from the cloud?`,
      confirmLabel: 'Delete',
      danger: true,
    })
    if (!ok) return
    // Queued: it disappears from the list now and is removed when possible.
    await removeRemote(r)
    await refreshRemote()
  }

  return (
    <div>
      <PageHeader emoji="📁" title="Local Transfer" subtitle="Files are stored on this device and available offline." />

      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            inputRef.current?.click()
          }
        }}
        className={`mb-6 flex cursor-pointer flex-col items-center gap-1 rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
          dragActive
            ? 'border-(color:--accent-ring) bg-(color:--accent-soft)'
            : 'border-slate-300 hover:border-slate-400 dark:border-slate-700 dark:hover:border-slate-500'
        }`}
      >
        <span className="text-3xl">⬆️</span>
        <p className="font-medium">Tap to add files</p>
        <p className="text-sm text-slate-500">or drag &amp; drop files anywhere on this page</p>
        <input
          ref={inputRef}
          type="file"
          multiple
          hidden
          onChange={(e) => {
            if (e.target.files) void runSafe(addFiles, 'Could not add files')(e.target.files)
            e.target.value = ''
          }}
        />
      </div>

      {dragActive && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-3 z-40 flex items-center justify-center rounded-2xl border-4 border-dashed border-(color:--accent-ring) bg-(color:--accent-soft)/90 text-xl font-semibold text-slate-900 dark:text-slate-100"
        >
          Drop files to add
        </div>
      )}

      <SyncCard />

      {cloudProblem && (
        <div
          role="status"
          className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300"
        >
          <p className="min-w-0 break-words">⚠️ Cloud: {cloudProblem}</p>
          <Button variant="ghost" disabled={cloud.syncing} onClick={() => void runSafe(retryCloud, 'Retry failed')()}>
            Retry
          </Button>
        </div>
      )}

      {files === undefined ? (
        <SkeletonList rows={3} rowClassName="h-20" />
      ) : files.length === 0 && cloudOnly.length === 0 ? (
        <EmptyState
          emoji="🗂️"
          title="Nothing stored yet"
          hint="Files you add are kept in the browser and survive restarts, even offline."
        />
      ) : (
        <div className="space-y-6">
          {files.length > 0 && (
            <section>
              <p className="mb-3 text-sm text-slate-500 dark:text-slate-400">
                On this device: {files.length} file{files.length === 1 ? '' : 's'} · {formatBytes(totalBytes)}
              </p>
              <ul className="space-y-3">
                {files.map((f) => (
                  <li key={f.id}>
                    <Card>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate font-medium">{f.name}</p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {formatBytes(f.size)} · {formatDateTime(f.createdAt)}
                            {f.synced === 1 ? ' · ☁️ in cloud' : session ? ' · ⏳ upload pending' : ''}
                          </p>
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Button variant="ghost" onClick={() => download(f)}>
                          Download
                        </Button>
                        <Button variant="ghost" onClick={() => void share(f)}>
                          Share
                        </Button>
                        {f.synced === 1 && (
                          <Button
                            variant="ghost"
                            disabled={busy}
                            onClick={() => void runSafe(copyLink, 'Could not create a link')(f)}
                          >
                            🔗 Link
                          </Button>
                        )}
                        <Button variant="danger" onClick={() => void runSafe(remove, 'Could not delete the file')(f)}>
                          Delete
                        </Button>
                      </div>
                    </Card>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {cloudOnly.length > 0 && (
            <section>
              <p className="mb-3 text-sm text-slate-500 dark:text-slate-400">
                ☁️ In the cloud (not on this device): {cloudOnly.length}
              </p>
              <ul className="space-y-3">
                {cloudOnly.map((r) => (
                  <li key={r.path}>
                    <Card>
                      <p className="truncate font-medium">{r.name}</p>
                      {r.size !== null && <p className="mt-0.5 text-xs text-slate-500">{formatBytes(r.size)}</p>}
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Button
                          variant="ghost"
                          disabled={busy || !online}
                          onClick={() => void runSafe(fetchRemote, 'Could not download the file')(r)}
                        >
                          ⬇️ Get on this device
                        </Button>
                        <Button
                          variant="danger"
                          disabled={busy}
                          onClick={() => void runSafe(deleteRemote, 'Could not delete the file')(r)}
                        >
                          Delete
                        </Button>
                      </div>
                    </Card>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      {pending && <Snackbar label={pending.label} onUndo={confirmUndo} />}
    </div>
  )
}
