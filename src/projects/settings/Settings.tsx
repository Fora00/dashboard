import { confirm } from '../../lib/confirm'
import { SectionTitle } from '../../components/SectionTitle'
import { SwitchTrack } from '../../components/Switch'
import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, requestPersistentStorage, type ProjectPref } from '../../lib/db'
import { formatBytes } from '../../lib/format'
import { areas } from '../../lib/areas'
import { moveArea } from '../../lib/groupByArea'
import { useAreaOrder } from '../../lib/useAreaOrder'
import { isPermitted, projects } from '../../lib/projects'
import { NEVER_HIDDEN, isHidden, setHidden, toggleStar, useApplyHiddenDefaults } from '../../lib/projectStats'
import { sync as projectPrefsSync } from '../../lib/projectPrefsSync'
import { syncEnabled } from '../../lib/sync'
import { useAuth } from '../../lib/useAuth'
import { useOwner } from '../../lib/useOwner'
import { useHasLearningGrants } from '../../lib/learningAccess'
import { Button, ICON_BUTTON } from '../../components/Button'
import { ProjectIcon } from '../../components/ProjectIcon'
import { Card } from '../../components/Card'
import { PageHeader } from '../../components/PageHeader'
import { SyncCard } from '../../components/SyncCard'
import { SyncSwitchRow } from '../../components/SyncSwitchRow'
import { switchableProjectIds } from '../../lib/engines'
import { downloadBlob } from '../../lib/downloadBlob'
import { shareFile } from '../../lib/share'
import { clearKeysExcept } from '../../lib/safeStorage'
import { runSafe } from '../../lib/runSafe'
import { buildBackup, parseBackup, restoreBackup, type RestoreResult } from '../../lib/backup'
import { DataView } from './DataView'
import { FOLD_CARD, Fold } from '../../components/Fold'
import {
  PRIVATE_DATA_LABEL,
  clearPrivateData,
  privateDataSummary,
  removePrivateDataConfirm,
} from '../../lib/privateData'

// Settings, most used first: sync, backup, the project menu (per user, synced when signed in). The rare or
// technical ones (area order, per-project sync, storage, local data, removing data) are closed rows.

// The menu (sidebar, ☰, guests' landing): star and show/hide per project. Same ownerOnly rule as the menu, minus the never-hideable projects (this page and Sharing).
function ProjectVisibility() {
  const owner = useOwner()
  const learningGrants = useHasLearningGrants()
  const applyDefaults = useApplyHiddenDefaults()
  const prefs = useLiveQuery(() => db.projectPrefs.toArray())
  if (prefs === undefined) return null
  const prefsById = new Map<string, ProjectPref>(prefs.map((p) => [p.id, p]))
  const hideable = projects.filter((p) => isPermitted(p, { owner, learningGrants }) && !NEVER_HIDDEN.has(p.id))

  return (
    <section>
      <SectionTitle>Menu dei progetti</SectionTitle>
      <Card className="!py-1 text-sm">
        <ul className="divide-y divide-slate-200 dark:divide-slate-700/60">
          {hideable.map((p) => {
            const starred = prefsById.get(p.id)?.starred === 1
            const shown = !isHidden(p.id, prefsById.get(p.id), applyDefaults)
            return (
              <li key={p.id} className="flex items-center gap-1">
                <button
                  type="button"
                  aria-pressed={starred}
                  aria-label={`Preferito: ${p.name}`}
                  onClick={() => void runSafe(toggleStar, 'Salvataggio non riuscito')(p.id)}
                  className={ICON_BUTTON}
                >
                  {starred ? <span className="text-amber-500 dark:text-amber-400">★</span> : '☆'}
                </button>
                <button
                  type="button"
                  role="switch"
                  aria-checked={shown}
                  aria-label={`Mostra ${p.name} nel menu`}
                  onClick={() => void runSafe(setHidden, 'Salvataggio non riuscito')(p.id, shown)}
                  className="flex min-h-11 min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <ProjectIcon project={p} size="sm" />
                  <span className="flex-1 text-slate-800 dark:text-slate-200">{p.name}</span>
                  <SwitchTrack checked={shown} />
                </button>
              </li>
            )
          })}
        </ul>
      </Card>
      <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
        ★ mette in cima al menu. Un progetto nascosto si apre ancora dal link, senza perdere dati.
      </p>
    </section>
  )
}

// The order of the areas in the menu (per device).
function AreaOrder() {
  const [areaOrder, setAreaOrder] = useAreaOrder()
  return (
    <ul className="divide-y divide-slate-200 dark:divide-slate-700/60">
      {areaOrder.map((id, i) => (
        <li key={id} className="flex min-h-11 items-center gap-2">
          <span
            aria-hidden="true"
            className="h-2.5 w-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: areas[id].color }}
          />
          <span className="min-w-0 flex-1 text-slate-800 dark:text-slate-200">{areas[id].name}</span>
          {([-1, 1] as const).map((dir) => (
            <button
              key={dir}
              type="button"
              disabled={dir === -1 ? i === 0 : i === areaOrder.length - 1}
              onClick={() => setAreaOrder(moveArea(areaOrder, id, dir))}
              aria-label={`${dir === -1 ? 'Sposta su' : 'Sposta giù'}: ${areas[id].name}`}
              className={ICON_BUTTON}
            >
              {dir === -1 ? '▲' : '▼'}
            </button>
          ))}
        </li>
      ))}
    </ul>
  )
}

// Per-project cloud sync on this account (SY1): one switch per project the
// user can see that has a sync engine. Signed in only (signed out, everything
// is on this device anyway).
function ProjectSync() {
  const owner = useOwner()
  const learningGrants = useHasLearningGrants()
  const ids = new Set(switchableProjectIds({ owner }))
  const list = projects.filter((p) => ids.has(p.id) && isPermitted(p, { owner, learningGrants }))
  if (list.length === 0) return null
  return (
    <Fold title="Sincronizzazione per progetto">
      <p className="mb-2 text-slate-500 dark:text-slate-400">
        Spenta, i dati restano solo su questo dispositivo: qui non si cancella nulla.
      </p>
      <ul className="divide-y divide-slate-200 dark:divide-slate-700/60">
        {list.map((p) => (
          <li key={p.id}>
            <SyncSwitchRow projectId={p.id} label={p.name} icon={<ProjectIcon project={p} size="sm" />} />
          </li>
        ))}
      </ul>
    </Fold>
  )
}

// Always available, enabled only while owner-only rows are on the device
// (they stay after a sign-out). Warns about changes that never synced.
function PrivateDataCard() {
  const summary = useLiveQuery(() => privateDataSummary())
  const has = (summary?.rows ?? 0) + (summary?.unsynced ?? 0) > 0

  async function remove() {
    const s = await privateDataSummary()
    const ok = await confirm({ ...removePrivateDataConfirm(s.unsynced), confirmLabel: 'Rimuovi', danger: true })
    if (!ok) return
    await clearPrivateData()
  }

  return (
    <div className="space-y-2">
      <h3 className="font-medium text-slate-700 dark:text-slate-300">Dati privati</h3>
      <p className="text-slate-500 dark:text-slate-400">
        {has
          ? `Su questo dispositivo: ${PRIVATE_DATA_LABEL}. La copia nel cloud resta.`
          : 'Nessun dato privato su questo dispositivo.'}
      </p>
      {summary && summary.unsynced > 0 && (
        <p className="text-rose-600 dark:text-rose-400">
          ⚠️{' '}
          {summary.unsynced === 1
            ? '1 modifica non è ancora arrivata nel cloud. Rimuovendo la perdi per sempre.'
            : `${summary.unsynced} modifiche non sono ancora arrivate nel cloud. Rimuovendo le perdi per sempre.`}
        </p>
      )}
      <Button variant="danger" disabled={!has} onClick={() => void runSafe(remove, 'Rimozione non riuscita')()}>
        Rimuovi i dati privati
      </Button>
    </div>
  )
}

// Supabase's persisted session (default key `sb-<project ref>-auth-token`).
const isAuthKey = (key: string) => key.startsWith('sb-') && key.includes('-auth-token')

export function Settings() {
  const session = useAuth()
  const unsyncedAll = useLiveQuery(() => db.outbox.count())
  const [estimate, setEstimate] = useState<StorageEstimate | null>(null)
  const [persisted, setPersisted] = useState<boolean | null>(null)
  const [imported, setImported] = useState<RestoreResult | null>(null)
  const canShareFiles =
    typeof navigator !== 'undefined' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [new File(['{}'], 'x.json', { type: 'application/json' })] })

  useEffect(() => {
    void navigator.storage?.estimate?.().then(setEstimate)
    void navigator.storage?.persisted?.().then(setPersisted)
  }, [])

  async function requestPersist() {
    setPersisted(await requestPersistentStorage())
  }

  async function backupFile(): Promise<File> {
    const name = `dashboard-backup-${new Date().toISOString().slice(0, 10)}.json`
    return new File([JSON.stringify(await buildBackup())], name, { type: 'application/json' })
  }

  async function exportData() {
    const file = await backupFile()
    downloadBlob(file, file.name)
  }

  // Share sheet (AirDrop to the Mac, Save to Files, Mail…): no server involved.
  // Where files can't be shared (most desktop browsers) it downloads instead.
  async function sendData() {
    const file = await backupFile()
    if ((await shareFile(file, file.name)) === 'unsupported') downloadBlob(file, file.name)
  }

  async function importData(file: File) {
    setImported(await restoreBackup(parseBackup(await file.text())))
  }

  async function wipeLocal() {
    const ok = await confirm({
      title: 'Cancellare tutti i dati su questo dispositivo?',
      body:
        'Tutto quello che è salvato su questo dispositivo viene eliminato.' +
        (session ? ' I dati sincronizzati nel cloud restano e rimani connesso.' : '') +
        (unsyncedAll
          ? `\n\n${unsyncedAll === 1 ? '1 modifica non è arrivata nel cloud e andrà persa' : `${unsyncedAll} modifiche non sono arrivate nel cloud e andranno perse`} per sempre.`
          : ''),
      confirmLabel: 'Cancella tutto',
      danger: true,
    })
    if (!ok) return
    // Dexie first, in ONE transaction (all or nothing): it holds the real data.
    // Then the per-device prefs in localStorage, best effort: if storage is
    // blocked that only leaves harmless prefs behind instead of failing a
    // half-finished wipe. The Supabase session key stays, so wiping the device
    // does not sign you out (use Sign out for that).
    await db.transaction('rw', db.tables, async () => {
      for (const t of db.tables) await t.clear()
    })
    clearKeysExcept(isAuthKey)
  }

  const usage = estimate?.usage !== undefined ? formatBytes(estimate.usage) : '…'

  return (
    <div>
      <PageHeader emoji="⚙️" title="Settings" />

      {/* Phone: sync, backup, menu, closed rows. Wide screens: the menu on the left, the rest beside it. */}
      <div className="grid gap-6 lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:items-start">
        <div className="min-w-0 lg:col-start-2 lg:row-start-1">
          {/* The engine shown here is the home layout's (starred/hidden), the one sync this page owns: its
              Riprova/Scarta live here. The card brings its own bottom margin. */}
          <SyncCard sync={projectPrefsSync} />

          <section>
            <SectionTitle>Backup</SectionTitle>
            <Card className="space-y-3 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="ghost" onClick={() => void runSafe(exportData, 'Esportazione non riuscita')()}>
                  Esporta backup
                </Button>
                {canShareFiles && (
                  <Button variant="ghost" onClick={() => void runSafe(sendData, 'Invio del backup non riuscito')()}>
                    Invia backup…
                  </Button>
                )}
                <label className="inline-flex min-h-10 cursor-pointer items-center rounded-lg bg-slate-100 px-3.5 text-sm font-medium text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700">
                  Importa backup
                  <input
                    type="file"
                    accept="application/json,.json"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      e.target.value = ''
                      if (file) void runSafe(() => importData(file), 'Importazione non riuscita')()
                    }}
                  />
                </label>
              </div>
              {imported !== null && (
                <p className="text-emerald-700 dark:text-emerald-300">
                  Righe ripristinate: {imported.restored}
                  {imported.kept > 0 && <> (già aggiornate qui: {imported.kept})</>} ✅
                </p>
              )}
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Un solo file con tutto quello che è su questo dispositivo. Importare non cancella nulla: vince la copia
                più recente.
                {syncEnabled &&
                  (session
                    ? ' Le righe importate dei progetti sincronizzati vanno anche nel cloud; quelle che il server rifiuta restano qui tra le modifiche rifiutate.'
                    : ' Le righe importate restano qui e vanno nel cloud al prossimo accesso.')}
              </p>
            </Card>
          </section>
        </div>

        <div className="min-w-0 lg:col-start-1 lg:row-span-2 lg:row-start-1">
          <ProjectVisibility />
        </div>

        <div className={`min-w-0 lg:col-start-2 lg:row-start-2 ${FOLD_CARD}`}>
          <Fold title="Ordine delle aree">
            <AreaOrder />
          </Fold>
          {syncEnabled && session && <ProjectSync />}
          <Fold title="Spazio sul dispositivo" summary={persisted === false ? `${usage} · non protetto` : usage}>
            <div className="space-y-2">
              <p className="text-slate-500 dark:text-slate-400">
                Usati: <span className="text-slate-800 dark:text-slate-200">{usage}</span>
                {estimate?.quota !== undefined && <> su {formatBytes(estimate.quota)} disponibili</>}
              </p>
              <p className="text-slate-500 dark:text-slate-400">
                Protetto dalla pulizia automatica:{' '}
                <span className="text-slate-800 dark:text-slate-200">
                  {persisted === null ? '…' : persisted ? 'sì ✅' : 'no'}
                </span>
              </p>
              {persisted === false && (
                <Button
                  variant="ghost"
                  onClick={() => void runSafe(requestPersist, 'Richiesta di protezione non riuscita')()}
                >
                  Chiedi protezione
                </Button>
              )}
            </div>
          </Fold>
          <DataView />
          <Fold title="Cancella dati">
            <div className="space-y-4">
              <PrivateDataCard />
              <div className="space-y-2 border-t border-slate-200 pt-3 dark:border-slate-700/60">
                <h3 className="font-medium text-slate-700 dark:text-slate-300">Tutto il dispositivo</h3>
                <p className="text-slate-500 dark:text-slate-400">
                  Elimina ogni dato salvato qui.
                  {session && ' I dati sincronizzati nel cloud restano e rimani connesso.'}
                </p>
                {unsyncedAll !== undefined && unsyncedAll > 0 && (
                  <p className="text-rose-600 dark:text-rose-400">
                    ⚠️{' '}
                    {unsyncedAll === 1
                      ? '1 modifica non è ancora arrivata nel cloud. Cancellando la perdi per sempre.'
                      : `${unsyncedAll} modifiche non sono ancora arrivate nel cloud. Cancellando le perdi per sempre.`}
                  </p>
                )}
                <Button variant="danger" onClick={() => void runSafe(wipeLocal, 'Cancellazione non riuscita')()}>
                  Cancella i dati del dispositivo
                </Button>
              </div>
            </div>
          </Fold>
        </div>
      </div>
    </div>
  )
}
