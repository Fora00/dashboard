import { useState, type FormEvent } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import { db, type Site, type SiteStatus } from '../../lib/db'
import { normalizeUrl } from '../../lib/normalizeUrl'
import {
  MAX_NAME_LENGTH,
  MAX_NOTES_LENGTH,
  MAX_URL_LENGTH,
  addManualSite,
  deleteSite,
  restoreSite,
  sync,
  updateSite,
} from '../../lib/sitiSync'
import { useFlash } from '../../lib/useFlash'
import { useUndoSnackbar } from '../../lib/useUndoSnackbar'
import { Button, ICON_BUTTON, buttonClass } from '../../components/Button'
import { Card } from '../../components/Card'
import { Chip } from '../../components/Chip'
import { EmptyState } from '../../components/EmptyState'
import { INPUT, TEXTAREA } from '../../components/field'
import { FOCUS_RING, FOCUS_RING_INSET } from '../../components/focus'
import { MoreMenu } from '../../components/MoreMenu'
import { PageHeader } from '../../components/PageHeader'
import { SegmentedTabs } from '../../components/SegmentedTabs'
import { SkeletonList } from '../../components/Skeleton'
import { Snackbar } from '../../components/Snackbar'
import { Switch } from '../../components/Switch'
import {
  FILTERS,
  STATUS_LABEL,
  agoIt,
  filterSites,
  hostOf,
  lastDeployAt,
  openNoteCounts,
  siteName,
  sortSites,
} from './sitesView'
import { SiteNotesPanel } from './SiteNotesPanel'
import { AddNoteSheet } from './AddNoteSheet'
import type { SiteFilter } from './sitesView'

// Siti (/siti, SI1): every website the owner publishes. GitHub Pages repos
// arrive through the import link (npm run sync:sites:link -- --open →
// /siti/import); a site hosted elsewhere is added by hand (⋯). Tap a row to open
// it: preview, copy link, name, notes, status, pin; delete has an Undo. Local-first: the whole
// page works signed out and offline against Dexie.

const STATUSES: SiteStatus[] = ['live', 'preview', 'archived']

const BADGE = 'inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-semibold'

export function Siti() {
  const raw = useLiveQuery(() => db.sites.toArray())
  const allNotes = useLiveQuery(() => db.siteNotes.toArray())
  const openCounts = openNoteCounts(allNotes ?? [])
  const [filter, setFilter] = useState<SiteFilter>('all')
  const [adding, setAdding] = useState(false)
  const [newUrl, setNewUrl] = useState('')
  const [newName, setNewName] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [noteOpen, setNoteOpen] = useState(false)
  const [copiedId, flashCopied] = useFlash<string>(1500)
  const { pending, trigger, confirmUndo } = useUndoSnackbar()

  const all = raw ? sortSites(raw) : undefined
  const visible = all ? filterSites(all, filter) : undefined
  const count = (f: SiteFilter) => (all ? filterSites(all, f).length : 0)
  const lastFetch = raw?.reduce<number | null>(
    (m, s) => (s.fetchedAt !== null && s.fetchedAt > (m ?? -1) ? s.fetchedAt : m),
    null,
  )
  const canAdd = normalizeUrl(newUrl) !== null

  async function handleAdd(e: FormEvent) {
    e.preventDefault()
    if (!(await addManualSite(newUrl, newName))) return
    setNewUrl('')
    setNewName('')
    setAdding(false)
  }

  async function copyLink(site: Site) {
    if (!navigator.clipboard) return
    try {
      await navigator.clipboard.writeText(site.url)
    } catch {
      return
    }
    flashCopied(site.id)
  }

  async function remove(site: Site) {
    if (editingId === site.id) setEditingId(null)
    const notes = await deleteSite(site.id)
    trigger(`Eliminato “${siteName(site)}”`, () => restoreSite(site, notes))
  }

  async function saveName(site: Site, input: HTMLInputElement) {
    const name = input.value.trim()
    if (name === site.name) return
    await updateSite(site, { name })
  }

  async function saveNotes(site: Site, notes: string) {
    if (notes === site.notes) return
    await updateSite(site, { notes })
  }

  async function saveUrl(site: Site, input: HTMLInputElement) {
    const url = normalizeUrl(input.value)
    if (!url) {
      input.value = site.url
      return
    }
    if (url === site.url) return
    await updateSite(site, { url })
  }

  const renderSite = (site: Site) => {
    const name = siteName(site)
    const editing = editingId === site.id
    const deployAt = lastDeployAt(site)
    const openNotes = openCounts.get(site.id) ?? 0
    return (
      <li key={site.id} data-testid="site-card" className={site.status === 'archived' ? 'opacity-70' : ''}>
        <div className="flex items-center gap-1 pr-2">
          <button
            type="button"
            onClick={() => setEditingId(editing ? null : site.id)}
            aria-expanded={editing}
            aria-label={`Modifica ${name}`}
            className={`flex min-h-16 min-w-0 flex-1 flex-col items-start justify-center gap-0.5 px-4 py-2 text-left hover:bg-slate-50 active:bg-slate-100 dark:hover:bg-slate-800 dark:active:bg-slate-700 ${FOCUS_RING_INSET}`}
          >
            <span className="flex w-full min-w-0 items-center gap-1.5">
              {site.pinned && (
                <span aria-label="fissato" title="fissato">
                  📌
                </span>
              )}
              <span className="line-clamp-2 min-w-0 font-semibold break-words" data-testid="site-name">
                {name}
              </span>
              {site.private && (
                <span aria-label="repo privato" title="repo privato">
                  🔒
                </span>
              )}
              {openNotes > 0 && (
                <span
                  className={`${BADGE} bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300`}
                  data-testid="site-open-notes"
                >
                  📝 {openNotes} {openNotes === 1 ? 'aperta' : 'aperte'}
                </span>
              )}
            </span>
            <span className="flex w-full min-w-0 items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              {site.status !== 'live' && (
                <span className={`${BADGE} bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200`}>
                  {STATUS_LABEL[site.status]}
                </span>
              )}
              {site.pagesStatus === 'errored' && (
                <span className={`${BADGE} bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300`}>
                  deploy fallito
                </span>
              )}
              {site.pagesStatus === 'building' && (
                <span className={`${BADGE} bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300`}>
                  deploy in corso
                </span>
              )}
              {site.goneFromGithub && (
                <span className={`${BADGE} bg-rose-50 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300`}>
                  sparito da GitHub
                </span>
              )}
              <span className="min-w-0 truncate">
                {deployAt !== null && `${agoIt(deployAt)} · `}
                {!site.repo && 'a mano · '}
                {hostOf(site.url)}
              </span>
            </span>
          </button>
          <a
            href={site.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Apri ${name}`}
            title="Apri il sito"
            className={`${ICON_BUTTON} text-slate-600 dark:text-slate-300`}
          >
            ↗
          </a>
        </div>
        {editing && (
          <div className="space-y-3 border-t border-slate-100 p-4 dark:border-slate-800">
            <div className="flex flex-wrap gap-2">
              <Link
                to={`/siti/${site.id}/anteprima`}
                aria-label={`Anteprima di ${name}`}
                className={buttonClass('ghost')}
              >
                👁 Anteprima
              </Link>
              <Button variant="ghost" onClick={() => void copyLink(site)} aria-label={`Copia il link di ${name}`}>
                {copiedId === site.id ? '✓ Copiato' : '🔗 Copia link'}
              </Button>
            </div>
            <div className="text-sm text-slate-600 dark:text-slate-300">
              {site.description && <p>{site.description}</p>}
              {site.repo && <p className="text-xs break-all text-slate-500 dark:text-slate-400">Repo: {site.repo}</p>}
              {site.goneFromGithub && (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  GitHub non lo elenca più (repo cancellato, rinominato o senza Pages). Resta qui finché non lo elimini.
                </p>
              )}
            </div>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start lg:gap-8">
              <div className="min-w-0 space-y-3">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Nome
                  <input
                    key={`name-${site.id}`}
                    defaultValue={site.name}
                    onBlur={(e) => void saveName(site, e.target)}
                    maxLength={MAX_NAME_LENGTH}
                    placeholder={site.repo ? siteName({ ...site, name: '' }) : 'Nome del sito'}
                    className={`mt-1 ${INPUT}`}
                  />
                </label>
                {!site.repo && (
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                    Indirizzo
                    <input
                      key={`url-${site.id}`}
                      defaultValue={site.url}
                      onBlur={(e) => void saveUrl(site, e.target)}
                      maxLength={MAX_URL_LENGTH}
                      inputMode="url"
                      autoCapitalize="off"
                      autoComplete="off"
                      spellCheck={false}
                      className={`mt-1 ${INPUT}`}
                    />
                  </label>
                )}
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Note
                  <textarea
                    key={`notes-${site.id}`}
                    defaultValue={site.notes}
                    onBlur={(e) => void saveNotes(site, e.target.value)}
                    maxLength={MAX_NOTES_LENGTH}
                    rows={3}
                    placeholder="Cliente, cosa manca…"
                    className={`mt-1 ${TEXTAREA}`}
                  />
                </label>
                <div role="group" aria-label="Stato" className="flex flex-wrap gap-2">
                  {STATUSES.map((s) => (
                    <Chip
                      key={s}
                      active={site.status === s}
                      onClick={() => void (site.status !== s && updateSite(site, { status: s }))}
                    >
                      {STATUS_LABEL[s]}
                    </Chip>
                  ))}
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm">Fissato in alto</span>
                  <Switch
                    checked={site.pinned}
                    onChange={(pinned) => void updateSite(site, { pinned })}
                    aria-label="Fissato in alto"
                  />
                </div>
              </div>
              <div className="min-w-0">
                <SiteNotesPanel
                  siteId={site.id}
                  siteLabel={name}
                  siteUrl={site.url}
                  notes={(allNotes ?? []).filter((n) => n.siteId === site.id)}
                  onUndoable={trigger}
                />
              </div>
            </div>
            <div className="flex justify-end">
              <Button variant="danger" onClick={() => void remove(site)}>
                Elimina
              </Button>
            </div>
          </div>
        )}
      </li>
    )
  }

  return (
    <div className="pb-24">
      <PageHeader sync={sync} emoji="🌐" title="Siti">
        <MoreMenu items={[{ label: 'Aggiungi sito', onSelect: () => setAdding(true) }]} />
      </PageHeader>

      <div className="mb-3 lg:max-w-md">
        <SegmentedTabs
          label="Filtra per stato"
          kind="choice"
          options={FILTERS.map((f) => ({ id: f.id, label: `${f.label} ${count(f.id)}` }))}
          value={filter}
          onChange={setFilter}
        />
      </div>

      {adding && (
        <Card className="mb-4">
          <form onSubmit={(e) => void handleAdd(e)} className="space-y-2">
            <input
              value={newUrl}
              onChange={(e) => setNewUrl(e.target.value)}
              type="text"
              inputMode="url"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              maxLength={MAX_URL_LENGTH}
              aria-label="Indirizzo del sito"
              placeholder="https://…"
              className={INPUT}
            />
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              maxLength={MAX_NAME_LENGTH}
              aria-label="Nome del sito"
              placeholder="Nome (facoltativo)"
              className={INPUT}
            />
            <div className="flex gap-2">
              <Button type="submit" disabled={!canAdd}>
                Aggiungi
              </Button>
              <Button variant="ghost" onClick={() => setAdding(false)}>
                Annulla
              </Button>
            </div>
          </form>
        </Card>
      )}

      {all === undefined || visible === undefined ? (
        <SkeletonList rows={3} rowClassName="h-16" />
      ) : all.length === 0 ? (
        <div className="space-y-3">
          <EmptyState
            emoji="🌐"
            title="Ancora nessun sito"
            hint="Sul Mac lancia npm run sync:sites:link -- --open: apre in Chrome il link con i tuoi repo GitHub Pages, controlli l’anteprima e tocchi Importa. Oppure aggiungi un sito a mano dal menu ⋯."
          />
        </div>
      ) : visible.length === 0 ? (
        <EmptyState emoji="🔎" title="Nessun sito in questo stato" />
      ) : (
        <Card className="overflow-hidden p-0!">
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">{visible.map(renderSite)}</ul>
        </Card>
      )}

      {lastFetch != null && (
        <p className="mt-3 text-xs text-slate-500 dark:text-slate-400" data-testid="sites-last-fetch">
          Dati GitHub letti {agoIt(lastFetch)}. Per aggiornarli: <code>npm run sync:sites:link -- --open</code>
        </p>
      )}

      {all && all.length > 0 && (
        <>
          {/* Floating "+": a change or idea for a site. Sits above the Undo
              snackbar while one is showing; the page keeps room for it (pb-24). */}
          <button
            type="button"
            onClick={() => setNoteOpen(true)}
            aria-label="Nuova modifica o idea"
            className={`fixed z-10 flex size-11 items-center justify-center rounded-full bg-slate-900 text-2xl text-white shadow-lg hover:bg-slate-700 active:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white ${FOCUS_RING}`}
            style={{
              right: 'calc(env(safe-area-inset-right) + 1rem)',
              bottom: `calc(env(safe-area-inset-bottom) + ${pending ? '4.5rem' : '1rem'})`,
            }}
          >
            +
          </button>
          <AddNoteSheet open={noteOpen} onClose={() => setNoteOpen(false)} sites={all} currentSiteId={editingId} />
        </>
      )}

      {pending && <Snackbar label={pending.label} onUndo={confirmUndo} />}
    </div>
  )
}
