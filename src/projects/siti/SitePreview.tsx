import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../lib/db'
import { useOnline } from '../../lib/useOnline'
import { useUndoSnackbar } from '../../lib/useUndoSnackbar'
import { EmptyState } from '../../components/EmptyState'
import { FOCUS_RING } from '../../components/focus'
import { SkeletonList } from '../../components/Skeleton'
import { Snackbar } from '../../components/Snackbar'
import { AddNoteSheet } from './AddNoteSheet'
import { SiteNotesPanel } from './SiteNotesPanel'
import { isSameOrigin, sitePagePath } from './previewPath'
import { siteName, sortSites } from './sitesView'

// Site preview (/siti/:id/anteprima, SI4): the live site in a full-screen
// iframe, a floating "+" that opens the SI3 note sheet prefilled with this site
// and the page being looked at, and the site's changes and ideas in a panel.
// The website is never touched: nothing is injected into it. The page only
// READS the iframe's address, which the browser allows when the site is on the
// dashboard's own origin (fora00.github.io); on another origin the read
// throws and the path stays empty. The address is read on every load event
// and polled once a second (client-side routes change it without a load).
// Offline: the iframe is replaced by a notice; the + and the notes, all Dexie,
// keep working.

const POLL_MS = 1000
/** No load event by then: say the site may not allow being previewed. */
const SLOW_MS = 15_000

const BAR_BUTTON = `flex size-11 shrink-0 items-center justify-center rounded-lg text-lg text-slate-600 hover:bg-slate-100 active:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-800 dark:active:bg-slate-700 ${FOCUS_RING}`

/** The iframe's address, or undefined when the browser does not let us read it. */
function readHref(frame: HTMLIFrameElement | null): string | null | undefined {
  try {
    return frame?.contentWindow?.location.href ?? null
  } catch {
    return undefined
  }
}

export function SitePreview() {
  const { id = '' } = useParams()
  const site = useLiveQuery(async () => (await db.sites.get(id)) ?? null, [id])
  const allSites = useLiveQuery(() => db.sites.toArray())
  const notes = useLiveQuery(() => db.siteNotes.where('siteId').equals(id).toArray(), [id])
  const online = useOnline()
  const { pending, trigger, confirmUndo } = useUndoSnackbar()

  const frameRef = useRef<HTMLIFrameElement>(null)
  const [frameKey, setFrameKey] = useState(0)
  // Which iframe (by frameId) fired its load / outlived SLOW_MS: derived per
  // iframe, so a fresh one (reload, another url) starts unloaded.
  const [loadedId, setLoadedId] = useState<string | null>(null)
  const [slowId, setSlowId] = useState<string | null>(null)
  // Last address read; undefined = not readable (another origin or an error page).
  const [href, setHref] = useState<string | null | undefined>(null)
  const [noteOpen, setNoteOpen] = useState(false)
  const [notesOpen, setNotesOpen] = useState(false)

  const siteUrl = site?.url ?? ''
  const frameId = `${frameKey}|${siteUrl}`
  const loaded = loadedId === frameId
  const slow = slowId === frameId
  const sameOrigin = siteUrl !== '' && isSameOrigin(siteUrl, window.location.origin)

  const read = useCallback(() => {
    if (!frameRef.current) return
    setHref(readHref(frameRef.current))
  }, [])

  // Light polling for in-page navigation (pushState / hash routes).
  useEffect(() => {
    if (!sameOrigin || !online) return
    const t = window.setInterval(() => {
      if (!document.hidden) read()
    }, POLL_MS)
    return () => window.clearInterval(t)
  }, [sameOrigin, online, read, frameKey])

  // A fresh iframe that never loads: say so after SLOW_MS.
  useEffect(() => {
    if (!online || !siteUrl) return
    const t = window.setTimeout(() => setSlowId(frameId), SLOW_MS)
    return () => window.clearTimeout(t)
  }, [online, siteUrl, frameId])

  function onLoad() {
    setLoadedId(frameId)
    read()
  }

  function reload() {
    setLoadedId(null)
    try {
      // Same origin: reloads the page being looked at.
      frameRef.current?.contentWindow?.location.reload()
    } catch {
      // Another origin: start again from the site's address.
      setFrameKey((k) => k + 1)
    }
  }

  if (site === undefined) return <SkeletonList rows={3} rowClassName="h-14" />
  if (site === null) {
    return (
      <div className="space-y-4">
        <EmptyState emoji="🔎" title="Sito non trovato" hint="Forse è stato eliminato." />
        <Link to="/siti" className={`inline-flex min-h-11 items-center font-medium underline ${FOCUS_RING}`}>
          ← Torna a Siti
        </Link>
      </div>
    )
  }

  const name = siteName(site)
  const path = sitePagePath(site.url, href ?? null)
  // Same-origin site, loaded, yet unreadable: the browser shows its own error
  // page (site down or refusing to be framed), or a link led to another origin.
  const blocked = sameOrigin && loaded && href === undefined
  const openHref = href && path !== null ? href : site.url
  const openNotes = (notes ?? []).filter((n) => !n.done).length

  const pathLabel = !sameOrigin
    ? 'altro dominio: pagina non leggibile'
    : path === null
      ? loaded
        ? 'fuori dal sito'
        : 'caricamento…'
      : path

  return (
    <div
      className="fixed inset-0 z-30 flex flex-col bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
      style={{
        paddingTop: 'env(safe-area-inset-top)',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
      }}
      data-testid="site-preview"
    >
      <header className="flex shrink-0 items-center gap-1 border-b border-slate-200 px-1 py-1 dark:border-slate-700">
        <Link to="/siti" aria-label="Torna a Siti" className={BAR_BUTTON}>
          ←
        </Link>
        <div className="min-w-0 flex-1 px-1">
          <h1 className="truncate text-sm font-semibold">{name}</h1>
          <p
            className="truncate text-xs text-slate-500 dark:text-slate-400"
            data-testid="preview-path"
            title={pathLabel}
          >
            {pathLabel}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setNotesOpen(!notesOpen)}
          aria-expanded={notesOpen}
          aria-label={`Modifiche e idee (${openNotes} ${openNotes === 1 ? 'aperta' : 'aperte'})`}
          className={`${BAR_BUTTON} w-auto! min-w-11 gap-1 px-2 text-sm font-semibold`}
        >
          <span aria-hidden="true">📝</span>
          <span>{openNotes}</span>
        </button>
        <button type="button" onClick={reload} disabled={!online} aria-label="Ricarica" className={BAR_BUTTON}>
          ↻
        </button>
        <a
          href={openHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Apri in una nuova scheda"
          className={BAR_BUTTON}
        >
          ↗
        </a>
      </header>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <div className="relative min-h-0 flex-1">
          {online ? (
            <iframe
              key={frameId}
              ref={frameRef}
              src={site.url}
              title={`Anteprima di ${name}`}
              onLoad={onLoad}
              className="block size-full border-0 bg-white"
            />
          ) : (
            <div className="flex size-full items-center justify-center p-6 text-center" data-testid="preview-offline">
              <p className="max-w-sm text-sm text-slate-600 dark:text-slate-300">
                Sei offline: il sito non si può caricare. Il + e le modifiche e idee funzionano lo stesso, si
                sincronizzano quando torni online.
              </p>
            </div>
          )}
          {online && (blocked || (slow && !loaded)) && (
            <div
              role="status"
              className="absolute inset-x-3 top-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 shadow ring-1 ring-amber-200 dark:bg-amber-900/60 dark:text-amber-100 dark:ring-amber-800"
              data-testid="preview-blocked"
            >
              {blocked
                ? 'Pagina non leggibile: il sito non si carica qui (non raggiungibile o non permette l’anteprima) oppure sei passato a un altro sito. Prova ↻ o aprilo con ↗.'
                : 'Il sito non risponde, o non permette l’anteprima. Prova ↻ o aprilo con ↗.'}
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              read()
              setNoteOpen(true)
            }}
            aria-label="Nuova modifica o idea"
            className={`absolute z-10 flex size-11 items-center justify-center rounded-full bg-slate-900 text-2xl text-white shadow-lg hover:bg-slate-700 active:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white ${FOCUS_RING}`}
            style={{
              right: '1rem',
              bottom: notesOpen
                ? `${pending ? '4.5rem' : '1rem'}`
                : `calc(env(safe-area-inset-bottom) + ${pending ? '4.5rem' : '1rem'})`,
            }}
          >
            +
          </button>
        </div>
        {notesOpen && (
          <aside
            className="max-h-[45dvh] shrink-0 overflow-y-auto overscroll-contain border-t border-slate-200 px-4 pt-3 lg:max-h-none lg:w-96 lg:border-t-0 lg:border-l dark:border-slate-700"
            style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 1rem)' }}
          >
            <SiteNotesPanel
              siteId={site.id}
              siteLabel={name}
              siteUrl={site.url}
              notes={notes ?? []}
              onUndoable={trigger}
            />
          </aside>
        )}
      </div>

      <AddNoteSheet
        open={noteOpen}
        onClose={() => setNoteOpen(false)}
        sites={allSites ? sortSites(allSites) : [site]}
        currentSiteId={site.id}
        initialPath={sameOrigin ? (path ?? '') : ''}
      />
      {pending && <Snackbar label={pending.label} onUndo={confirmUndo} />}
    </div>
  )
}
