import { useRef, useState, type FormEvent } from 'react'
import { INPUT, TEXTAREA } from '../../components/field'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type LinkItem } from '../../lib/db'
import {
  addLink,
  addTag,
  deleteLink,
  normalizeTag,
  normalizeUrl,
  removeTag,
  renameTag,
  sync,
  toggleRead,
  updateLink,
} from '../../lib/linksSync'
import { useFlash } from '../../lib/useFlash'
import { useUndoSnackbar } from '../../lib/useUndoSnackbar'
import { Kbd } from '../../components/Kbd'
import { useListHotkeys } from '../../lib/useListHotkeys'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { MoreMenu } from '../../components/MoreMenu'
import { PageHeader } from '../../components/PageHeader'
import { EmptyState } from '../../components/EmptyState'
import { useGuestViewer } from '../../lib/useGuestViewer'
import { Snackbar } from '../../components/Snackbar'
import { SwipeableRow } from '../../components/SwipeableRow'
import { SkeletonList } from '../../components/Skeleton'
import { ChipFilterBar, TagEditor } from './LinkTagParts'
import { FOCUS_RING_INSET } from '../../components/focus'
import { ManageTagsSheet } from './ManageTagsSheet'
import { displayHost } from '../../lib/idn'
import { useListParams, useSearchText } from '../../lib/listState'
import { searchLinks } from './linkSearch'
import { shareOrCopy } from '../../lib/share'
import { ShareIcon } from '../events/icons'

// Mirrors MAX_TAGS in linksSync.ts / the links_tags_max_count SQL constraint —
// the UI stops at the same wall the mutation and the server enforce.
const MAX_TAGS = 10
const MAX_TAG_LENGTH = 30
// One shared <datalist> for every add-tag input on the page.
const TAG_OPTIONS_ID = 'link-tag-options'
// Tags shown inline on a collapsed row before they collapse into "+N".
const ROW_TAG_LIMIT = 3
const ROW_BUTTON = `flex size-10 shrink-0 items-center justify-center rounded-lg text-lg text-slate-500 hover:bg-slate-100 active:bg-slate-200 dark:text-slate-400 dark:hover:bg-slate-700 ${FOCUS_RING_INSET}`

function hostname(url: string): string {
  try {
    return displayHost(new URL(url).hostname).replace(/^www\./, '')
  } catch {
    return url
  }
}

export function Links() {
  const [text, setText] = useState('')
  const addRef = useRef<HTMLInputElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const [params, setParams] = useListParams()
  const [query, setQuery] = useSearchText(params.get('q') ?? '')
  const searching = query.trim() !== ''
  const search = (q: string) => {
    setQuery(q)
    setParams({ q })
  }
  const focusAdd = () => addRef.current?.focus()
  // With no links there is no search field yet: '/' goes to the add field.
  useListHotkeys({ onSearch: () => (searchRef.current ?? addRef.current)?.focus(), onNew: focusAdd })
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [copiedId, flashCopied] = useFlash<string>(1500)
  const [sharedId, flashShared] = useFlash<string>(1500)
  // Filter selection is deliberately component state — never persisted.
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const raw = useLiveQuery(() => db.links.orderBy('createdAt').reverse().toArray())
  const links = raw
  const { pending, trigger, confirmUndo } = useUndoSnackbar()
  const [manageOpen, setManageOpen] = useState(false)
  const [showRead, setShowRead] = useState(false)
  const guest = useGuestViewer()

  const url = normalizeUrl(text)
  // Already saved: say it instead of adding a second copy.
  const saved = url === null ? undefined : links?.find((l) => l.url === url)
  const canAdd = url !== null && !saved

  // Every distinct tag in use, most-used first then alphabetically. Computed
  // over the same live query result — no second Dexie round-trip.
  const tagCounts = new Map<string, number>()
  for (const link of links ?? []) {
    for (const tag of link.tags ?? []) tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1)
  }
  const allTags = [...tagCounts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([tag]) => tag)
  const tagEntries = allTags.map((tag): [string, number] => [tag, tagCounts.get(tag) ?? 0])

  // AND semantics: a link shows only if it carries EVERY selected tag.
  const filtering = selectedTags.length > 0
  const visible =
    links && searchLinks(links, query).filter((l) => selectedTags.every((t) => (l.tags ?? []).includes(t)))
  // Unread on top; read links sit in a closed section at the bottom. Both keep the query's newest-first order.
  const unread = visible?.filter((l) => l.read !== 1) ?? []
  const done = visible?.filter((l) => l.read === 1) ?? []
  // A search never hides what it found in the closed section.
  const readOpen = showRead || searching

  function toggleTagFilter(tag: string) {
    setSelectedTags((current) => (current.includes(tag) ? current.filter((t) => t !== tag) : [...current, tag]))
  }

  function clearFilters() {
    setSelectedTags([])
  }

  // Snapshot the affected links first; Undo re-upserts them through the engine
  // (fresh updatedAt so the restore wins over the rename on other devices).
  async function handleRename(from: string, to: string) {
    const snapshot = await db.links.where('tags').equals(from).toArray()
    const changed = await renameTag(from, to)
    if (changed === 0) return
    const swapped = selectedTags.includes(from)
    if (swapped) {
      setSelectedTags((cur) => [...new Set(cur.map((t) => (t === from ? to : t)))])
    }
    trigger(`"${from}" → "${to}" su ${changed} link`, async () => {
      await sync.upsertMany(
        'links',
        snapshot.map((l) => ({ ...l, updatedAt: Date.now() })),
      )
      if (swapped) {
        setSelectedTags((cur) => [...new Set(cur.map((t) => (t === to ? from : t)))])
      }
    })
  }

  async function handleAdd(e: FormEvent) {
    e.preventDefault()
    if (!canAdd) return
    await addLink(text)
    setText('')
    // The new link must be in sight, not left out by an old search.
    if (searching) search('')
  }

  function toggleExpand(id: string) {
    setExpandedId((current) => (current === id ? null : id))
  }

  async function toggle(link: LinkItem) {
    await toggleRead(link)
  }

  // A blanked title would leave the row with nothing to tap, so restore the
  // saved one in the field rather than writing an empty string.
  async function saveTitle(link: LinkItem, input: HTMLInputElement) {
    const trimmed = input.value.trim()
    if (!trimmed) {
      input.value = link.title
      return
    }
    if (trimmed === link.title) return
    await updateLink(link, { title: trimmed })
  }

  async function saveNotes(link: LinkItem, notes: string) {
    if (notes === link.notes) return
    await updateLink(link, { notes })
  }

  // Commits the add-tag field. Returns false when the tag was rejected so the
  // field keeps it on screen to be fixed instead of vanishing silently.
  async function commitTag(link: LinkItem, raw: string): Promise<boolean> {
    const tag = normalizeTag(raw)
    if (!tag) return false
    const tags = link.tags ?? []
    if (tags.length >= MAX_TAGS) return false
    if (!tags.includes(tag)) await addTag(link, tag)
    return true
  }

  // Clipboard access is unavailable in insecure contexts and can be denied
  // outright, so a failure must not surface as an unhandled rejection.
  async function copyLink(link: LinkItem) {
    if (!navigator.clipboard) return
    try {
      await navigator.clipboard.writeText(link.url)
    } catch {
      return
    }
    flashCopied(link.id)
  }

  // The share sheet where there is one (phone), the clipboard otherwise. Title and address only: notes and tags are private.
  async function share(link: LinkItem) {
    const named = !link.url.includes(link.title)
    try {
      const outcome = await (named ? shareOrCopy(link.title, { url: link.url }) : shareOrCopy(link.url))
      if (outcome === 'copied') flashShared(link.id)
    } catch {
      // Clipboard denied: nothing to recover.
    }
  }

  // Delete executes immediately (same call as always); the snapshot lets
  // Undo re-insert the exact same row via a normal engine upsert.
  async function remove(link: LinkItem) {
    if (expandedId === link.id) setExpandedId(null)
    await deleteLink(link.id)
    trigger(`"${link.title}" eliminato`, () => sync.upsert('links', link))
  }

  // One link, one row: read circle, the title area opens the link, "⋯" opens the details below.
  const renderLink = (link: LinkItem) => {
    const expanded = expandedId === link.id
    const read = link.read === 1
    const tags = link.tags ?? []
    const rowTags = tags.slice(0, ROW_TAG_LIMIT)
    const hiddenTagCount = tags.length - rowTags.length
    return (
      <li key={link.id}>
        <SwipeableRow
          className="!rounded-none"
          onSwipeRight={() => void toggle(link)}
          onSwipeLeft={() => void remove(link)}
        >
          <div className="flex min-h-14 items-center gap-1 bg-white px-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => void toggle(link)}
              aria-label={read ? 'Segna come da leggere' : 'Segna come letto'}
              className={ROW_BUTTON}
            >
              {read ? '●' : '○'}
            </button>
            {/* draggable={false}: a mouse swipe must not turn into the browser's link drag. */}
            <a
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              draggable={false}
              aria-label={`Apri ${link.title}`}
              className={`flex min-h-14 min-w-0 flex-1 flex-col justify-center gap-0.5 rounded-lg px-1 py-1.5 ${FOCUS_RING_INSET}`}
            >
              <span className={`truncate text-sm font-medium ${read ? 'text-slate-500 dark:text-slate-400' : ''}`}>
                {link.title}
              </span>
              {/* Hostname keeps the whole remaining width and truncates; the
                  chips are shrink-0 but individually capped, so a 30-char tag
                  can't push the line past the row at 320px. */}
              <span className="flex min-w-0 items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                <span className="min-w-0 flex-1 truncate">{hostname(link.url)}</span>
                {rowTags.map((tag) => (
                  <span
                    key={tag}
                    className="max-w-18 shrink-0 truncate rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600 dark:bg-slate-700/60 dark:text-slate-300"
                  >
                    {tag}
                  </span>
                ))}
                {hiddenTagCount > 0 && <span className="shrink-0 text-[10px]">+{hiddenTagCount}</span>}
              </span>
            </a>
            <button
              type="button"
              onClick={() => void share(link)}
              aria-label={`Condividi ${link.title}`}
              title="Condividi"
              className={ROW_BUTTON}
            >
              {sharedId === link.id ? '✓' : <ShareIcon />}
            </button>
            <button
              type="button"
              onClick={() => toggleExpand(link.id)}
              aria-expanded={expanded}
              aria-label={`Dettagli di ${link.title}`}
              className={ROW_BUTTON}
            >
              ⋯
            </button>
          </div>
        </SwipeableRow>
        {expanded && (
          <div className="space-y-2 px-3 pt-1 pb-3">
            <input
              key={`title-${link.id}`}
              defaultValue={link.title}
              onBlur={(e) => void saveTitle(link, e.target)}
              maxLength={300}
              aria-label={`Titolo di ${link.title}`}
              placeholder="Titolo…"
              className={TEXTAREA}
            />
            <textarea
              key={`notes-${link.id}`}
              defaultValue={link.notes}
              onBlur={(e) => void saveNotes(link, e.target.value)}
              aria-label={`Note su ${link.title}`}
              placeholder="Note…"
              rows={3}
              maxLength={2000}
              className={TEXTAREA}
            />
            <TagEditor
              itemLabel={link.title}
              tags={tags}
              max={MAX_TAGS}
              maxLength={MAX_TAG_LENGTH}
              optionsId={TAG_OPTIONS_ID}
              onAdd={(raw) => commitTag(link, raw)}
              onRemove={(tag) => void removeTag(link, tag)}
            />
            {/* Swipe-left deletes too, but that's invisible on a desktop and
                unreachable by keyboard — so the row's delete lives here. */}
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => void copyLink(link)}>
                {copiedId === link.id ? 'Copiato ✓' : '🔗 Copia'}
              </Button>
              <Button
                variant="danger"
                className="ml-auto"
                onClick={() => void remove(link)}
                aria-label={`Elimina ${link.title}`}
              >
                Elimina
              </Button>
            </div>
          </div>
        )}
      </li>
    )
  }

  const renderList = (items: LinkItem[]) => (
    <Card className="overflow-hidden !p-0">
      <ul className="divide-y divide-slate-100 dark:divide-slate-700">{items.map(renderLink)}</ul>
    </Card>
  )

  return (
    <div className="mx-auto max-w-2xl">
      <span role="status" className="sr-only">
        {sharedId && 'Link copiato'}
      </span>
      <PageHeader sync={sync} emoji="🔗" title="Links">
        {allTags.length > 0 && <MoreMenu items={[{ label: 'Gestisci tag', onSelect: () => setManageOpen(true) }]} />}
      </PageHeader>

      <form onSubmit={handleAdd} className="mb-4 flex gap-2">
        <div className="relative min-w-0 flex-1">
          <input
            ref={addRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            type="text"
            inputMode="url"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="done"
            maxLength={2000}
            aria-label="Indirizzo del link"
            placeholder="Incolla un indirizzo…"
            className={INPUT}
          />
          {!text && <Kbd>n</Kbd>}
        </div>
        <Button type="submit" disabled={!canAdd}>
          Aggiungi
        </Button>
      </form>

      <div role="status">
        {saved && (
          <p className="mb-4 flex flex-wrap items-center gap-x-3 text-sm text-slate-600 dark:text-slate-300">
            <span className="min-w-0 break-words">
              Già salvato{saved.read === 1 ? ', tra i letti' : ''}: {saved.title}
            </span>
            {saved.read === 1 && (
              <Button
                variant="ghost"
                onClick={() => {
                  void toggle(saved)
                  setText('')
                }}
              >
                Rimetti da leggere
              </Button>
            )}
          </p>
        )}
      </div>

      {/* Autocomplete source for every add-tag field, so a repeat tag is
          picked rather than retyped into a near-duplicate. */}
      <datalist id={TAG_OPTIONS_ID}>
        {allTags.map((tag) => (
          <option key={tag} value={tag} />
        ))}
      </datalist>

      {links !== undefined && links.length > 0 && (
        <div className="relative mb-4">
          <input
            ref={searchRef}
            type="search"
            value={query}
            onChange={(e) => search(e.target.value)}
            enterKeyHint="search"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            aria-label="Cerca nei link"
            placeholder="Cerca titolo, indirizzo, note…"
            className={INPUT}
          />
          {!query && <Kbd>/</Kbd>}
        </div>
      )}

      <ChipFilterBar
        chips={allTags.map((tag) => ({
          key: tag,
          label: tag,
          active: selectedTags.includes(tag),
          onToggle: () => toggleTagFilter(tag),
        }))}
        filtering={filtering}
        onClear={clearFilters}
      />

      <ManageTagsSheet
        open={manageOpen}
        onClose={() => setManageOpen(false)}
        tags={tagEntries}
        optionsId={TAG_OPTIONS_ID}
        onRename={handleRename}
      />

      {links === undefined || visible === undefined ? (
        <SkeletonList rows={4} rowClassName="h-14" />
      ) : links.length === 0 ? (
        <EmptyState
          emoji="🔗"
          title="Ancora nessun link"
          hint={
            guest
              ? 'Non c’è ancora niente di condiviso con te: chiedi a Francesco di invitarti dalla pagina Sharing.'
              : 'I link che salvi restano su questo dispositivo e funzionano offline.'
          }
        />
      ) : visible.length === 0 ? (
        <div className="space-y-3">
          <EmptyState
            emoji={searching ? '🔍' : '🏷️'}
            title={searching ? 'Nessun link trovato' : 'Nessun link con questi tag'}
            hint={
              searching
                ? `Niente contiene "${query.trim()}"${filtering ? ' con i tag scelti' : ''}.`
                : `Niente ha ${selectedTags.map((t) => `"${t}"`).join(' + ')}.`
            }
          />
          <div className="flex justify-center">
            <Button
              variant="ghost"
              onClick={() => {
                clearFilters()
                if (searching) search('')
              }}
            >
              {searching ? '✕ Mostra tutti' : '✕ Togli filtri'}
            </Button>
          </div>
        </div>
      ) : (
        <>
          {unread.length > 0
            ? renderList(unread)
            : !searching && <p className="text-sm text-slate-500 dark:text-slate-400">Niente da leggere.</p>}
          {done.length > 0 && (
            <section className="mt-4">
              <h2 className="text-sm font-medium text-slate-600 dark:text-slate-300">
                <button
                  type="button"
                  onClick={() => setShowRead((v) => !v)}
                  aria-expanded={readOpen}
                  disabled={searching}
                  className="flex min-h-10 items-center gap-1.5"
                >
                  <span aria-hidden="true" className="text-xs">
                    {readOpen ? '▾' : '▸'}
                  </span>
                  Letti ({done.length})
                </button>
              </h2>
              {readOpen && renderList(done)}
            </section>
          )}
        </>
      )}

      {pending && <Snackbar label={pending.label} onUndo={confirmUndo} />}
    </div>
  )
}
