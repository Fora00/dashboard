import { confirm } from '../../lib/confirm'
import { downloadBlob } from '../../lib/downloadBlob'
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, requestPersistentStorage, type TransferFile } from '../../lib/db'
import { formatBytes } from '../../lib/format'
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
import { Snackbar } from '../../components/Snackbar'
import { SkeletonList } from '../../components/Skeleton'
import { FileRow } from './FileRow'
import { runSafe } from '../../lib/runSafe'
import { filesFromTransfer, hasFiles } from './drop'

function formatWhen(ms: number): string {
  return new Date(ms).toLocaleString('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

export function LocalTransfer() {
  const online = useOnline()
  const session = useAuth()
  const inputRef = useRef<HTMLInputElement>(null)
  // One row open at a time: its actions show below it.
  const [openId, setOpenId] = useState<string | null>(null)
  const toggleOpen = (id: string) => setOpenId((current) => (current === id ? null : id))
  const [dragActive, setDragActive] = useState(false)
  const [remote, setRemote] = useState<RemoteFile[] | null>(null)
  // Files marked as uploaded that the last cloud list no longer has (deleted from another device).
  const [gone, setGone] = useState<ReadonlySet<string>>(new Set())
  const [busy, setBusy] = useState(false)
  const { pending, trigger, confirmUndo } = useUndoSnackbar()
  const cloud = useSyncExternalStore(transferStatus.subscribe, transferStatus.getStatus, transferStatus.getStatus)
  const cloudProblem = session && online && (cloud.retrying > 0 || cloud.pullFailed) ? cloud.lastError : null

  const files = useLiveQuery(() => db.files.orderBy('createdAt').reverse().toArray())
  const totalBytes = files?.reduce((sum, f) => sum + f.size, 0) ?? 0
  const localIds = new Set(files?.map((f) => f.id) ?? [])
  // Cloud files not present on this device.
  const cloudOnly = remote?.filter((r) => !localIds.has(r.id)) ?? []

  const inCloud = (f: TransferFile) => f.synced === 1 && !gone.has(f.id)
  const cloudState = (f: TransferFile) => {
    if (inCloud(f)) return ' · ☁️ nel cloud'
    if (f.synced === 1) return ' · non più nel cloud'
    return session ? ' · ⏳ da caricare' : ''
  }

  const refreshRemote = useCallback(async () => {
    if (!session || !online) return
    // Read before listing: a file uploaded while the list is on its way is not missing from it.
    const uploaded = await db.files.where('synced').equals(1).primaryKeys()
    const list = await listRemote()
    // A list that failed says nothing: keep what the page shows.
    if (!list) return
    const inCloud = new Set(list.map((r) => r.id))
    setRemote(list)
    setGone(new Set(uploaded.filter((id) => !inCloud.has(id))))
  }, [session, online])

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- fetch: syncs the cloud file list when session/online changes
    void refreshRemote()
    // Back to the page: files added or deleted meanwhile on another device.
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refreshRemote()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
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
    dropRef.current = (files) => void runSafe(addFiles, 'Non riesco ad aggiungere i file')(files)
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
    if (inCloud(f)) {
      const ok = await confirm({
        title: `Eliminare "${f.name}"?`,
        body: 'Sparisce anche dal cloud: chi non l’ha ancora scaricato non lo trova più.',
        confirmLabel: 'Elimina',
        danger: true,
      })
      if (!ok) return
    }
    // Snapshot (including the Blob) before the delete, so Undo can re-put the
    // local row as "pending upload". deleteFile queues the cloud object's
    // removal (run now when online, else on reconnect); the re-upload on Undo
    // cancels it if it has not run yet, or puts the object back if it has.
    const snapshot: TransferFile = { ...f }
    await deleteFile(f)
    await refreshRemote()
    trigger(`"${f.name}" eliminato`, async () => {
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
      title: `Eliminare "${r.name}" dal cloud?`,
      confirmLabel: 'Elimina',
      danger: true,
    })
    if (!ok) return
    // Queued: it disappears from the list now and is removed when possible.
    await removeRemote(r)
    await refreshRemote()
  }

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader sync="account" emoji="📁" title="Local Transfer" />

      <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1">
        <Button className="w-full sm:w-auto" onClick={() => inputRef.current?.click()}>
          Aggiungi file
        </Button>
        <p className="hidden text-sm text-slate-500 sm:block dark:text-slate-400">o trascinali nella pagina</p>
        <input
          ref={inputRef}
          type="file"
          multiple
          hidden
          onChange={(e) => {
            if (e.target.files) void runSafe(addFiles, 'Non riesco ad aggiungere i file')(e.target.files)
            e.target.value = ''
          }}
        />
      </div>

      {session !== undefined && (
        <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">
          {!session
            ? 'I file restano su questo dispositivo: accedi per averli anche sugli altri.'
            : online
              ? 'I file vanno anche nel cloud e ci restano finché non li elimini. Li vedi tu, e chi inviti in questa pagina.'
              : 'Senza internet i file restano qui e partono quando torna. Per passarli subito: Condividi → AirDrop.'}{' '}
          Non sono nel backup.
        </p>
      )}

      {dragActive && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-3 z-40 flex items-center justify-center rounded-2xl border-4 border-dashed border-(color:--accent-ring) bg-(color:--accent-soft)/90 text-xl font-semibold text-slate-900 dark:text-slate-100"
        >
          Lascia qui i file
        </div>
      )}

      {cloudProblem && (
        <div
          role="status"
          className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300"
        >
          <p className="min-w-0 break-words">⚠️ Il cloud non è aggiornato: {cloudProblem}</p>
          <Button
            variant="ghost"
            disabled={cloud.syncing}
            onClick={() => void runSafe(retryCloud, 'Non riesco a riprovare')()}
          >
            Riprova
          </Button>
        </div>
      )}

      {files === undefined ? (
        <SkeletonList rows={3} rowClassName="h-14" />
      ) : files.length === 0 && cloudOnly.length === 0 ? (
        <EmptyState emoji="🗂️" title="Ancora nessun file" hint="I file che aggiungi si aprono da qui, anche offline." />
      ) : (
        <div className="space-y-6">
          {files.length > 0 && (
            <section>
              <h2 className="mb-2 text-sm font-medium text-slate-600 dark:text-slate-300">
                Su questo dispositivo · {files.length} file · {formatBytes(totalBytes)}
              </h2>
              <Card className="!p-0">
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {files.map((f) => (
                    <FileRow
                      key={f.id}
                      name={f.name}
                      detail={`${formatBytes(f.size)} · ${formatWhen(f.createdAt)}${cloudState(f)}`}
                      open={openId === f.id}
                      onToggle={() => toggleOpen(f.id)}
                    >
                      <Button variant="ghost" onClick={() => download(f)}>
                        Scarica
                      </Button>
                      <Button variant="ghost" onClick={() => void share(f)}>
                        Condividi
                      </Button>
                      {inCloud(f) && (
                        <Button
                          variant="ghost"
                          disabled={busy}
                          onClick={() => void runSafe(copyLink, 'Non riesco a creare il link')(f)}
                        >
                          🔗 Link
                        </Button>
                      )}
                      <Button
                        variant="danger"
                        className="ml-auto"
                        onClick={() => void runSafe(remove, 'Non riesco a eliminare il file')(f)}
                      >
                        Elimina
                      </Button>
                    </FileRow>
                  ))}
                </ul>
              </Card>
            </section>
          )}

          {cloudOnly.length > 0 && (
            <section>
              <h2 className="mb-2 text-sm font-medium text-slate-600 dark:text-slate-300">
                ☁️ Solo nel cloud · {cloudOnly.length} file
              </h2>
              <Card className="!p-0">
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {cloudOnly.map((r) => (
                    <FileRow
                      key={r.path}
                      name={r.name}
                      detail={r.size !== null ? formatBytes(r.size) : undefined}
                      open={openId === r.path}
                      onToggle={() => toggleOpen(r.path)}
                    >
                      <Button
                        variant="ghost"
                        disabled={busy || !online}
                        onClick={() => void runSafe(fetchRemote, 'Non riesco a scaricare il file')(r)}
                      >
                        ⬇️ Scarica qui
                      </Button>
                      <Button
                        variant="danger"
                        className="ml-auto"
                        disabled={busy}
                        onClick={() => void runSafe(deleteRemote, 'Non riesco a eliminare il file')(r)}
                      >
                        Elimina
                      </Button>
                    </FileRow>
                  ))}
                </ul>
              </Card>
            </section>
          )}
        </div>
      )}

      {pending && <Snackbar label={pending.label} onUndo={confirmUndo} />}
    </div>
  )
}
