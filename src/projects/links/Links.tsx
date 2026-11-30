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
import { ListRow } from '../../components/ListRow'
import { PageHeader } from '../../components/PageHeader'
import { EmptyState } from '../../components/EmptyState'
import { ListEmptyState } from '../../components/ListPage/ListEmptyState'
import { SyncCard } from '../../components/SyncCard'
import { Snackbar } from '../../components/Snackbar'
import { SwipeableRow } from '../../components/SwipeableRow'
import { SkeletonList } from '../../components/Skeleton'
import { ChipFilterBar, TagEditor } from '../../components/ListPage/ListPageParts'
import { FOCUS_RING_INSET } from '../../components/focus'
import { ManageTagsSheet } from './ManageTagsSheet'
import { displayHost } from '../../lib/idn'

// Mirrors MAX_TAGS in linksSync.ts / the links_tags_max_count SQL constraint —
// the UI stops at the same wall the mutation and the server enforce.
const MAX_TAGS = 10
const MAX_TAG_LENGTH = 30
// One shared <datalist> for every add-tag input on the page.
const TAG_OPTIONS_ID = 'link-tag-options'
// Tags shown inline on a collapsed row before they collapse into "+N".
const ROW_TAG_LIMIT = 3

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
  // No search here: '/' and 'n' both jump to the add field.
  const focusAdd = () => addRef.current?.focus()
  useListHotkeys({ onSearch: focusAdd, onNew: focusAdd })
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [copiedId, flashCopied] = useFlash<string>(1500)
  // Filter selection is deliberately component state — never persisted.
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const raw = useLiveQuery(() => db.links.orderBy('createdAt').reverse().toArray())
  // Unread first, then newest-first within each group — a stable sort keeps
  // the createdAt-desc order the query already produced.
  const links = raw ? [...raw].sort((a, b) => a.read - b.read) : raw
  const { pending, trigger, confirmUndo } = useUndoSnackbar()
  const [manageOpen, setManageOpen] = useState(false)

  const canAdd = normalizeUrl(text) !== null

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
  const visible = links?.filter((l) => selectedTags.every((t) => (l.tags ?? []).includes(t)))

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
    trigger(`"${from}" → "${to}" on ${changed} ${changed === 1 ? 'link' : 'links'} · Undo`, async () => {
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

  // Delete executes immediately (same call as always); the snapshot lets
  // Undo re-insert the exact same row via a normal engine upsert.
  async function remove(link: LinkItem) {
    if (expandedId === link.id) setExpandedId(null)
    await deleteLink(link.id)
    trigger(`Deleted "${link.title}" · Undo`, () => sync.upsert('links', link))
  }

  const renderLink = (link: LinkItem) => {
    const expanded = expandedId === link.id
    const read = link.read === 1
    const tags = link.tags ?? []
    const rowTags = tags.slice(0, ROW_TAG_LIMIT)
    const hiddenTagCount = tags.length - rowTags.length
    return (
      <li key={link.id}>
        <SwipeableRow onSwipeRight={() => void toggle(link)} onSwipeLeft={() => void remove(link)}>
          <div className="flex items-stretch gap-2">
            <ListRow
              onClick={() => void toggle(link)}
              aria-label={read ? 'Mark as unread' : 'Mark as read'}
              className="flex min-h-12 w-10 shrink-0 items-center justify-center text-lg"
            >
              {read ? '●' : '○'}
            </ListRow>
            <ListRow
              onClick={() => toggleExpand(link.id)}
              aria-expanded={expanded}
              className="flex min-h-12 w-full min-w-0 flex-1 flex-col items-start justify-center gap-0.5 px-4 py-2 text-left"
            >
              <span className={`w-full min-w-0 truncate ${read ? 'text-slate-500 line-through' : ''}`}>
                {link.title}
              </span>
              {/* Hostname keeps the whole remaining width and truncates; the
                  chips are shrink-0 but individually capped, so a 30-char tag
                  can't push the line past the row at 320px. */}
              <span className="flex w-full min-w-0 items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                <span className="min-w-0 flex-1 truncate">{hostname(link.url)}</span>
                {rowTags.map((tag) => (
                  <span
                    key={tag}
                    className="max-w-18 shrink-0 truncate rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600 dark:bg-slate-700/60 dark:text-slate-300"
                  >
                    {tag}
                  </span>
                ))}
                {hiddenTagCount > 0 && (
                  <span className="shrink-0 text-[10px] text-slate-500 dark:text-slate-400">+{hiddenTagCount}</span>
                )}
              </span>
            </ListRow>
            <ListRow
              as="a"
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open ${link.title}`}
              className="flex min-h-12 min-w-10 shrink-0 items-center justify-center px-2 text-lg"
            >
              ↗
            </ListRow>
          </div>
        </SwipeableRow>
        {expanded && (
          <div className="mt-2 space-y-2">
            <input
              key={`title-${link.id}`}
              defaultValue={link.title}
              onBlur={(e) => void saveTitle(link, e.target)}
              maxLength={300}
              aria-label={`Title of ${link.title}`}
              placeholder="Title…"
              className={TEXTAREA}
            />
            <textarea
              key={`notes-${link.id}`}
              defaultValue={link.notes}
              onBlur={(e) => void saveNotes(link, e.target.value)}
              aria-label={`Notes for ${link.title}`}
              placeholder="Notes…"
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
                {copiedId === link.id ? 'Copied ✓' : '🔗 Copy'}
              </Button>
              <Button variant="danger" onClick={() => void remove(link)} aria-label={`Delete ${link.title}`}>
                ✕ Delete
              </Button>
            </div>
          </div>
        )}
      </li>
    )
  }

  return (
    <div>
      <PageHeader emoji="🔗" title="Links" subtitle="Save links to read later. Works offline, syncs when signed in." />

      <SyncCard sync={sync} />

      <form onSubmit={handleAdd} className="mb-6 flex gap-2">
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
            aria-label="Link URL"
            placeholder="Paste a URL…"
            className={INPUT}
          />
          {!text && <Kbd>/</Kbd>}
        </div>
        <Button type="submit" disabled={!canAdd}>
          Add
        </Button>
      </form>

      {/* Autocomplete source for every add-tag field, so a repeat tag is
          picked rather than retyped into a near-duplicate. */}
      <datalist id={TAG_OPTIONS_ID}>
        {allTags.map((tag) => (
          <option key={tag} value={tag} />
        ))}
      </datalist>

      <ChipFilterBar
        chips={allTags.map((tag) => ({
          key: tag,
          label: tag,
          active: selectedTags.includes(tag),
          onToggle: () => toggleTagFilter(tag),
        }))}
        filtering={filtering}
        onClear={clearFilters}
        trailing={
          allTags.length > 0 && (
            <button
              type="button"
              onClick={() => setManageOpen(true)}
              className={`min-h-10 shrink-0 rounded-full px-3 text-xs whitespace-nowrap text-slate-500 underline-offset-2 hover:underline dark:text-slate-400 ${FOCUS_RING_INSET}`}
            >
              Manage tags
            </button>
          )
        }
      />

      <ManageTagsSheet
        open={manageOpen}
        onClose={() => setManageOpen(false)}
        tags={tagEntries}
        optionsId={TAG_OPTIONS_ID}
        onRename={handleRename}
      />

      {links === undefined || visible === undefined ? (
        <SkeletonList rows={4} rowClassName="h-12" />
      ) : links.length === 0 ? (
        <ListEmptyState
          emoji="🔗"
          title="No links yet"
          hint="Links you save are kept on this device and work offline."
        />
      ) : visible.length === 0 ? (
        <div className="space-y-3">
          <EmptyState
            emoji="🏷️"
            title="No links with these tags"
            hint={`Nothing carries ${selectedTags.map((t) => `"${t}"`).join(' + ')}.`}
          />
          <div className="flex justify-center">
            <Button variant="ghost" onClick={clearFilters}>
              ✕ Clear filters
            </Button>
          </div>
        </div>
      ) : (
        <ul className="grid grid-cols-1 items-start gap-2 lg:grid-cols-2 xl:grid-cols-3">{visible.map(renderLink)}</ul>
      )}

      {pending && <Snackbar label={pending.label} onUndo={confirmUndo} />}
    </div>
  )
}
