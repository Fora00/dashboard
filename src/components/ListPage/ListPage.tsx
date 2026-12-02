import { useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import type { OutboxTable } from '../../lib/db'
import type { CloudSync } from '../../lib/cloudSync'
import { useUndoSnackbar } from '../../lib/useUndoSnackbar'
import { useListHotkeys } from '../../lib/useListHotkeys'
import { INPUT } from '../field'
import { FOCUS_RING_FIELD, FOCUS_RING_INSET } from '../focus'
import { Button } from '../Button'
import { EmptyState } from '../EmptyState'
import { Kbd } from '../Kbd'
import { ListRow } from '../ListRow'
import { PageHeader } from '../PageHeader'
import { SectionTitle } from '../SectionTitle'
import { SkeletonList } from '../Skeleton'
import { Snackbar } from '../Snackbar'
import { SwipeableRow } from '../SwipeableRow'
import { SyncCard } from '../SyncCard'
import { ListTagSheet } from './ListTagSheet'
import { ListEmptyState } from './ListEmptyState'
import { FlagToggle } from './ListPageFlag'
import { resolveLabels, type ListPageLabels } from './listPageLabels'
import {
  ChipFilterBar,
  PeopleEditor,
  RandomPickCard,
  TagEditor,
  type AddPersonResult,
  type FilterChip,
  type ListPerson,
} from './ListPageParts'
import {
  countValues,
  filterRows,
  labelFromPlaceholder,
  personLabel,
  pickRandom,
  renameTagPlan,
  splitRows,
} from './listPageLogic'

// A whole "simple list" project page from one config object: header, sync
// card, add field, the list (optionally split into open/done and grouped),
// swipe gestures, delete with Undo, and the optional extras (notes, editable
// title, tags, people, random pick, a yes/no flag). Todo, Book Ideas,
// Boardgame Ideas and Idee regalo are configs of this page. Every mutation goes through the project's *Sync.ts
// wrapper, so the page is local-first and works signed out like any other.

export interface ListPageItem {
  id: string
  text: string
}

/** What ListPage hands a project's people manager (see `people.manager`). */
export interface PeopleManagerContext<T> {
  open: boolean
  onClose: () => void
  /** Everyone that can be picked, display order. */
  people: readonly ListPerson[]
  /** Every row (unfiltered), e.g. to count how many carry each person. */
  rows: readonly T[]
  /** Show an Undo snackbar. */
  trigger: (label: string, undo: () => void | Promise<void>) => void
  /** Drop a deleted person from the active people filter. */
  forget: (personId: string) => void
}

export interface ListPageConfig<T extends ListPageItem> {
  // --- Copy ---------------------------------------------------------------
  /** Overrides of the built-in strings and aria labels (English defaults; see listPageLabels.ts). */
  labels?: Partial<ListPageLabels> | undefined
  emoji: string
  title: string
  subtitle: string
  addPlaceholder: string
  /** Accessible name of the add field (default: the placeholder without "…"). */
  addLabel?: string
  /** Show the "/" key hint in the add field (desktop with a mouse only). */
  kbdHint?: boolean
  /** Empty list: `hint` is the local/owner copy; a guest gets the shared guest hint. */
  empty: { emoji?: string; title: string; hint: string }

  // --- Data (all from the project's *Sync.ts) -----------------------------
  /** Dexie query, in display order. */
  query: () => Promise<T[]>
  /** Server cap (characters), mirrored as the inputs' maxLength. */
  maxTextLength: number
  add: (text: string) => Promise<void>
  remove: (id: string) => Promise<void>
  /** The project's engine: mounts <SyncCard sync={sync} />. Omit for a local-only project (no card). */
  sync?: CloudSync | undefined
  /** Remote table name: Undo re-inserts a deleted row with `sync.upsert(table, row)`. */
  table?: OutboxTable | undefined
  /** Undo without an engine (local-only), or a custom restore. Without it nor sync+table, deletes have no Undo. */
  restore?: ((row: T) => Promise<void>) | undefined
  /** 'grid' (default): 1/2/3 columns by width. 'stack': one column. */
  layout?: 'grid' | 'stack'

  // --- Optional features ----------------------------------------------------
  /** Done state: rows split into an open and a done section, swipe right toggles. */
  done?: {
    isDone: (row: T) => boolean
    toggle: (row: T) => Promise<void>
    /** Remove every done row; shows "Clear done" with Undo. */
    clear?: () => Promise<void>
    /** Snackbar noun after a clear, singular and plural: ['done todo', 'done todos']. */
    clearNoun?: [string, string]
    openTitle?: string
    doneTitle?: string
  }
  /** Free-text notes, edited in the expanded row; a one-line preview under the title. */
  notes?: { get: (row: T) => string; update: (row: T, notes: string) => Promise<void>; maxLength: number }
  /** Makes the title editable in the expanded row (the wrapper ignores blank/unchanged). */
  updateText?: (row: T, text: string) => Promise<void>
  /** Free-form tags (Links pattern): editor in the expanded row, AND filter chips above the list. */
  tags?: {
    get: (row: T) => readonly string[]
    add: (row: T, tag: string) => Promise<void>
    remove: (row: T, tag: string) => Promise<void>
    /** Canonical form of a typed tag, or null when it is not a valid tag. */
    normalize: (raw: string) => string | null
    max: number
    maxLength: number
    /** A "Manage tags" button after the filter chips: rename a tag (or merge into another) across every item. */
    manage?: boolean
  }
  /** People picked from a separate table (Trips pattern): editor in the expanded row, AND filter chips. */
  people?: {
    /** Dexie query of everyone that can be picked, in display order. */
    query: () => Promise<ListPerson[]>
    get: (row: T) => readonly string[]
    set: (row: T, ids: string[]) => Promise<void>
    /** Inline "+ Person"; omit when people are managed elsewhere. */
    add?: (name: string) => Promise<AddPersonResult>
    max: number
    maxNameLength: number
    /** A "manage people" button after the filter chips, opening the sheet `render` returns. */
    manager?: { label: string; render: (ctx: PeopleManagerContext<T>) => ReactNode }
  }
  /** Groups the open rows into titled sections. */
  groups?: { by: (row: T) => string; label?: (key: string) => string; order?: (a: string, b: string) => number }
  /** "Pick one" button: a random open row among those shown. */
  randomPick?: { label?: string }
  /**
   * A yes/no flag between open and done (Idee regalo: "Comprato"): a toggle on
   * each open row, a chip in the collapsed row's preview while on, and filter
   * chips. Done rows hide it (done implies it).
   */
  flag?: {
    label: string
    emoji: string
    /** Label of a second filter chip for rows WITHOUT the flag (e.g. "Da comprare"). */
    offLabel?: string
    get: (row: T) => boolean
    toggle: (row: T) => Promise<void>
  }
}

const LIST_CLASS = {
  grid: 'grid grid-cols-1 items-start gap-2 lg:grid-cols-2 xl:grid-cols-3',
  stack: 'space-y-2',
}

const NOTES_CLASS = `w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm placeholder:text-slate-500 focus:border-(color:--accent-ring) focus:outline-none dark:border-slate-700 dark:bg-slate-800 ${FOCUS_RING_FIELD}`
const SUBLINE_CHIP =
  'max-w-40 truncate rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600 dark:bg-slate-700/60 dark:text-slate-300'

const NO_PEOPLE: ListPerson[] = []

export function ListPage<T extends ListPageItem>({ config }: { config: ListPageConfig<T> }) {
  const { done: doneCfg, notes, tags, people, groups, randomPick, flag } = config
  const l = resolveLabels(config.labels)
  const expandable = Boolean(notes || config.updateText || tags || people)

  const [text, setText] = useState('')
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [pickedId, setPickedId] = useState<string | null>(null)
  // Filter selection is deliberately component state — never persisted.
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [selectedPeople, setSelectedPeople] = useState<string[]>([])
  const [flagFilter, setFlagFilter] = useState<boolean | null>(null)
  const [managerOpen, setManagerOpen] = useState(false)
  const [tagSheetOpen, setTagSheetOpen] = useState(false)
  const rows = useLiveQuery(config.query, [config])
  const peopleRows = useLiveQuery(() => (people ? people.query() : Promise.resolve(NO_PEOPLE)), [people]) ?? NO_PEOPLE
  const { pending, trigger, confirmUndo } = useUndoSnackbar()
  const tagOptionsId = useId()
  const addRef = useRef<HTMLInputElement>(null)
  // No search here: '/' and 'n' both jump to the add field.
  const focusAdd = () => addRef.current?.focus()
  useListHotkeys({ onSearch: focusAdd, onNew: focusAdd })

  const peopleById = new Map(peopleRows.map((p) => [p.id, p]))
  const tagCounts = tags && rows ? countValues(rows, tags.get) : []
  const allTags = tagCounts.map(([tag]) => tag)
  const filtering = selectedTags.length > 0 || selectedPeople.length > 0 || flagFilter !== null
  const visible = rows
    ? filterRows(rows, {
        tags: tags?.get,
        selectedTags,
        people: people?.get,
        selectedPeople,
        flag: flag?.get,
        flagFilter,
      })
    : undefined
  const split = splitRows(visible ?? [], {
    isDone: doneCfg?.isDone,
    groupBy: groups?.by,
    groupLabel: groups?.label,
    groupOrder: groups?.order,
    openTitle: doneCfg ? (doneCfg.openTitle ?? 'Open') : '',
  })
  const pickPool = split.open.flatMap((s) => s.rows)
  const picked = pickedId ? rows?.find((r) => r.id === pickedId) : undefined

  async function handleAdd(e: FormEvent) {
    e.preventDefault()
    const trimmed = text.trim()
    if (!trimmed) return
    await config.add(trimmed)
    setText('')
  }

  function toggleExpand(id: string) {
    setExpandedId((current) => (current === id ? null : id))
  }

  // Undo re-inserts the exact same row (same id) via a normal engine upsert.
  const { sync, table } = config
  const restore = config.restore ?? (sync && table ? (row: T) => sync.upsert(table, row as never) : undefined)

  // Delete executes immediately (same call as always); the snapshot lets
  // Undo re-insert the row.
  async function remove(row: T) {
    if (expandedId === row.id) setExpandedId(null)
    if (pickedId === row.id) setPickedId(null)
    await config.remove(row.id)
    if (restore) trigger(l.deleted(row.text), () => restore(row))
  }

  async function clearDone() {
    if (!doneCfg?.clear || !rows) return
    // Every done row, filtered out or not: clear() removes them all.
    const snapshot = rows.filter(doneCfg.isDone)
    const [one, many] = doneCfg.clearNoun ?? ['done item', 'done items']
    await doneCfg.clear()
    if (!restore) return
    trigger(l.cleared(snapshot.length, one, many), async () => {
      for (const row of snapshot) await restore(row)
    })
  }

  async function addTag(row: T, raw: string): Promise<boolean> {
    if (!tags) return false
    const tag = tags.normalize(raw)
    if (!tag) return false
    const current = tags.get(row)
    if (current.length >= tags.max) return false
    if (!current.includes(tag)) await tags.add(row, tag)
    return true
  }

  async function renameTag(from: string, to: string) {
    if (!tags || !rows) return
    // Add the new name before removing the old one, so a row never loses the tag midway.
    for (const { row, alreadyHasTarget } of renameTagPlan(rows, tags.get, from, to)) {
      if (!alreadyHasTarget) await tags.add(row, to)
      await tags.remove(row, from)
    }
    setSelectedTags((cur) => (cur.includes(from) ? [...new Set(cur.map((t) => (t === from ? to : t)))] : cur))
  }

  function pick() {
    const next = pickRandom(pickPool, pickedId)
    setPickedId(next?.id ?? null)
  }

  function clearFilters() {
    setSelectedTags([])
    setSelectedPeople([])
    setFlagFilter(null)
  }

  const toggleIn = (list: string[], value: string) =>
    list.includes(value) ? list.filter((v) => v !== value) : [...list, value]

  const flagChips: FilterChip[] =
    flag && rows && rows.length > 0
      ? [
          {
            key: 'flag:on',
            label: `${flag.emoji} ${flag.label}`,
            active: flagFilter === true,
            onToggle: () => setFlagFilter((cur) => (cur === true ? null : true)),
          },
          ...(flag.offLabel
            ? [
                {
                  key: 'flag:off',
                  label: flag.offLabel,
                  active: flagFilter === false,
                  onToggle: () => setFlagFilter((cur) => (cur === false ? null : false)),
                },
              ]
            : []),
        ]
      : []

  const filterChips: FilterChip[] = [
    ...flagChips,
    ...allTags.map((tag) => ({
      key: `tag:${tag}`,
      label: tag,
      active: selectedTags.includes(tag),
      onToggle: () => setSelectedTags((cur) => toggleIn(cur, tag)),
    })),
    ...peopleRows.map((p) => ({
      key: `person:${p.id}`,
      label: personLabel(p),
      active: selectedPeople.includes(p.id),
      onToggle: () => setSelectedPeople((cur) => toggleIn(cur, p.id)),
    })),
  ]

  function subline(row: T): ReactNode {
    const preview = notes ? notes.get(row).replace(/\s+/g, ' ').trim() : ''
    const flagged = flag && !(doneCfg?.isDone(row) ?? false) && flag.get(row)
    const chips = [
      ...(flagged ? [`${flag.emoji} ${flag.label}`] : []),
      ...(tags ? tags.get(row) : []),
      ...(people ? people.get(row).map((id) => peopleById.get(id)) : [])
        .filter((p): p is ListPerson => p !== undefined)
        .map(personLabel),
    ]
    if (!preview && chips.length === 0) return null
    return (
      <span className="flex w-full min-w-0 flex-col gap-0.5 text-xs text-slate-500 dark:text-slate-400">
        {preview && <span className="min-w-0 truncate">{preview}</span>}
        {chips.length > 0 && (
          <span className="flex flex-wrap gap-1">
            {chips.map((c) => (
              <span key={c} className={SUBLINE_CHIP}>
                {c}
              </span>
            ))}
          </span>
        )}
      </span>
    )
  }

  const renderRow = (row: T) => {
    const expanded = expandedId === row.id
    const isDone = doneCfg?.isDone(row) ?? false
    const toggle = doneCfg ? () => void doneCfg.toggle(row) : undefined
    const titleClass = `w-full min-w-0 truncate ${isDone ? 'text-slate-500 line-through' : ''}`
    const sub = expanded ? null : subline(row)

    let main: ReactNode
    if (expandable) {
      main = (
        <ListRow
          onClick={() => toggleExpand(row.id)}
          aria-expanded={expanded}
          className="flex min-h-12 w-full min-w-0 flex-1 flex-col items-start justify-center gap-0.5 px-4 py-2 text-left"
        >
          <span className={titleClass}>{row.text}</span>
          {sub}
        </ListRow>
      )
    } else if (toggle) {
      // Nothing to expand: the whole row is the done toggle (Todo).
      main = (
        <ListRow
          onClick={toggle}
          aria-pressed={isDone}
          className="flex min-h-12 w-full min-w-0 flex-1 items-center gap-3 px-4 text-left"
        >
          <span
            className={`flex size-5 shrink-0 items-center justify-center rounded-full border text-xs ${
              isDone ? 'border-emerald-400 bg-emerald-400 text-slate-900' : 'border-slate-400 dark:border-slate-500'
            }`}
          >
            {isDone && '✓'}
          </span>
          <span className={`min-w-0 flex-1 truncate ${isDone ? 'text-slate-500 line-through' : ''}`}>{row.text}</span>
        </ListRow>
      )
    } else {
      main = (
        <div className="flex min-h-12 w-full min-w-0 flex-1 items-center rounded-lg border border-slate-200 bg-white px-4 dark:border-slate-800 dark:bg-slate-800/50">
          <span className="min-w-0 flex-1 truncate">{row.text}</span>
        </div>
      )
    }

    return (
      <li key={row.id}>
        <SwipeableRow {...(toggle && { onSwipeRight: toggle })} onSwipeLeft={() => void remove(row)}>
          <div className="flex items-stretch gap-2">
            {expandable && toggle && (
              <ListRow
                onClick={toggle}
                aria-label={isDone ? l.markNotDone(row.text) : l.markDone(row.text)}
                className="flex min-h-12 w-10 shrink-0 items-center justify-center text-lg"
              >
                {isDone ? '●' : '○'}
              </ListRow>
            )}
            {main}
            {flag && !isDone && (
              <FlagToggle
                emoji={flag.emoji}
                label={flag.label}
                itemLabel={row.text}
                on={flag.get(row)}
                onToggle={() => void flag.toggle(row)}
                labels={config.labels}
              />
            )}
            <Button
              variant="danger"
              onClick={() => void remove(row)}
              aria-label={l.deleteItem(row.text)}
              className="min-w-10"
            >
              ✕
            </Button>
          </div>
        </SwipeableRow>
        {expanded && (
          <div key={row.id} className="mt-2 space-y-2">
            {config.updateText && (
              <input
                defaultValue={row.text}
                onBlur={(e) => {
                  void config.updateText?.(row, e.target.value)
                  if (!e.target.value.trim()) e.target.value = row.text
                }}
                placeholder={l.titlePlaceholder}
                aria-label={l.titleAria(row.text)}
                maxLength={config.maxTextLength}
                autoComplete="off"
                enterKeyHint="done"
                className={`${INPUT} ${FOCUS_RING_FIELD}`}
              />
            )}
            {notes && (
              <textarea
                defaultValue={notes.get(row)}
                onBlur={(e) => {
                  if (e.target.value !== notes.get(row)) void notes.update(row, e.target.value)
                }}
                placeholder={l.notesPlaceholder}
                aria-label={l.notesAria(row.text)}
                rows={4}
                maxLength={notes.maxLength}
                className={NOTES_CLASS}
              />
            )}
            {tags && (
              <TagEditor
                itemLabel={row.text}
                tags={tags.get(row)}
                max={tags.max}
                maxLength={tags.maxLength}
                optionsId={tagOptionsId}
                onAdd={(raw) => addTag(row, raw)}
                onRemove={(tag) => void tags.remove(row, tag)}
                labels={config.labels}
              />
            )}
            {people && (
              <PeopleEditor
                itemLabel={row.text}
                people={peopleRows}
                selected={people.get(row)}
                max={people.max}
                maxNameLength={people.maxNameLength}
                onChange={(ids) => void people.set(row, ids)}
                onCreate={people.add}
                labels={config.labels}
              />
            )}
          </div>
        )}
      </li>
    )
  }

  const listClass = LIST_CLASS[config.layout ?? 'grid']
  const addLabel = config.addLabel ?? labelFromPlaceholder(config.addPlaceholder)

  return (
    <div>
      <PageHeader emoji={config.emoji} title={config.title} subtitle={config.subtitle} />

      {sync && <SyncCard sync={sync} />}

      <form onSubmit={handleAdd} className="mb-6 flex gap-2">
        <div className="relative min-w-0 flex-1">
          <input
            ref={addRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={config.addPlaceholder}
            aria-label={addLabel}
            maxLength={config.maxTextLength}
            autoComplete="off"
            enterKeyHint="done"
            className={`${INPUT} ${FOCUS_RING_FIELD}`}
          />
          {config.kbdHint && !text && <Kbd>/</Kbd>}
        </div>
        <Button type="submit" disabled={!text.trim()}>
          {l.add}
        </Button>
      </form>

      {tags && (
        // Autocomplete source for every add-tag field, so a repeat tag is
        // picked rather than retyped into a near-duplicate.
        <datalist id={tagOptionsId}>
          {allTags.map((tag) => (
            <option key={tag} value={tag} />
          ))}
        </datalist>
      )}

      {(tags || people || flag) && (
        <ChipFilterBar
          chips={filterChips}
          filtering={filtering}
          onClear={clearFilters}
          labels={config.labels}
          trailing={
            <>
              {tags?.manage && allTags.length > 0 && (
                <button
                  type="button"
                  onClick={() => setTagSheetOpen(true)}
                  className={`min-h-10 shrink-0 rounded-full px-3 text-xs whitespace-nowrap text-slate-500 underline-offset-2 hover:underline dark:text-slate-400 ${FOCUS_RING_INSET}`}
                >
                  {l.manageTags}
                </button>
              )}
              {people?.manager && (
                <button
                  type="button"
                  onClick={() => setManagerOpen(true)}
                  className={`min-h-10 shrink-0 rounded-full px-3 text-xs whitespace-nowrap text-slate-500 underline-offset-2 hover:underline dark:text-slate-400 ${FOCUS_RING_INSET}`}
                >
                  {people.manager.label}
                </button>
              )}
            </>
          }
        />
      )}
      {tags?.manage && (
        <ListTagSheet
          open={tagSheetOpen}
          onClose={() => setTagSheetOpen(false)}
          tags={tagCounts}
          optionsId={tagOptionsId}
          maxLength={tags.maxLength}
          normalize={tags.normalize}
          onRename={renameTag}
          labels={config.labels}
        />
      )}
      {people?.manager?.render({
        open: managerOpen,
        onClose: () => setManagerOpen(false),
        people: peopleRows,
        rows: rows ?? [],
        trigger,
        forget: (id) => setSelectedPeople((cur) => cur.filter((p) => p !== id)),
      })}

      {randomPick && pickPool.length > 0 && !picked && (
        <div className="mb-4">
          <Button variant="ghost" onClick={pick}>
            🎲 {randomPick.label ?? l.pickOne}
          </Button>
        </div>
      )}
      {randomPick && picked && (
        <RandomPickCard
          text={picked.text}
          onOpen={expandable ? () => setExpandedId(picked.id) : undefined}
          onAgain={pick}
          onClose={() => setPickedId(null)}
          canAgain={pickPool.length > 1}
          labels={config.labels}
        />
      )}

      {rows === undefined || visible === undefined ? (
        <SkeletonList rows={4} rowClassName="h-12" />
      ) : rows.length === 0 ? (
        <ListEmptyState emoji={config.empty.emoji ?? '🌤️'} title={config.empty.title} hint={config.empty.hint} />
      ) : visible.length === 0 ? (
        <div className="space-y-3">
          <EmptyState emoji="🏷️" title={l.noMatches} />
          <div className="flex justify-center">
            <Button variant="ghost" onClick={clearFilters}>
              {l.clearFiltersButton}
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {split.open.map((section) => (
            <section key={section.key}>
              {section.title && (
                <SectionTitle>
                  {section.title} · {section.rows.length}
                </SectionTitle>
              )}
              <ul className={listClass}>{section.rows.map(renderRow)}</ul>
            </section>
          ))}
          {split.done.length > 0 && (
            <section>
              <div className="mb-2 flex items-center justify-between">
                <h2 className="text-sm font-medium text-slate-500 dark:text-slate-400">
                  {doneCfg?.doneTitle ?? 'Done'} · {split.done.length}
                </h2>
                {doneCfg?.clear && (
                  <Button variant="danger" onClick={() => void clearDone()}>
                    {l.clearDone}
                  </Button>
                )}
              </div>
              <ul className={listClass}>{split.done.map(renderRow)}</ul>
            </section>
          )}
        </div>
      )}

      {pending && <Snackbar label={pending.label} onUndo={confirmUndo} />}
    </div>
  )
}
