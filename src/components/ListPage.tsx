import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import type { OutboxTable } from '../lib/db'
import type { CloudSync } from '../lib/cloudSync'
import { useUndoSnackbar } from '../lib/useUndoSnackbar'
import { useListHotkeys } from '../lib/useListHotkeys'
import { INPUT } from './field'
import { FOCUS_RING_FIELD } from './focus'
import { Button } from './Button'
import { Kbd } from './Kbd'
import { ListEmptyState } from './ListEmptyState'
import { ListRow } from './ListRow'
import { PageHeader } from './PageHeader'
import { SectionTitle } from './SectionTitle'
import { SkeletonList } from './Skeleton'
import { Snackbar } from './Snackbar'
import { SwipeableRow } from './SwipeableRow'
import { SyncCard } from './SyncCard'

// A whole "simple list" page from one config object: header, sync card, add
// field, the list (optionally split into open and done), swipe gestures,
// delete with Undo, and optional notes and an editable title. The page
// `npm run new-project` generates is one config of this. Every mutation goes
// through the project's *Sync.ts wrapper, so the page is local-first and works
// signed out. KS5 removed the options no project used any more (tags, people,
// groups, random pick, a flag, translated labels): git history has them.

export interface ListPageItem {
  id: string
  text: string
}

export interface ListPageConfig<T extends ListPageItem> {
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

  /** Done state: rows split into an open and a done section, swipe right toggles. */
  done?: {
    isDone: (row: T) => boolean
    toggle: (row: T) => Promise<void>
    /** Remove every done row; shows "Clear done" with Undo. */
    clear?: () => Promise<void>
  }
  /** Free-text notes, edited in the expanded row; a one-line preview under the title. */
  notes?: { get: (row: T) => string; update: (row: T, notes: string) => Promise<void>; maxLength: number }
  /** Makes the title editable in the expanded row (the wrapper ignores blank/unchanged). */
  updateText?: (row: T, text: string) => Promise<void>
}

const LIST_CLASS = {
  grid: 'grid grid-cols-1 items-start gap-2 lg:grid-cols-2 xl:grid-cols-3',
  stack: 'space-y-2',
}

const NOTES_CLASS = `w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm placeholder:text-slate-500 focus:border-(color:--accent-ring) focus:outline-none dark:border-slate-700 dark:bg-slate-800 ${FOCUS_RING_FIELD}`

export function ListPage<T extends ListPageItem>({ config }: { config: ListPageConfig<T> }) {
  const { done: doneCfg, notes, updateText, sync, table } = config
  const expandable = Boolean(notes || updateText)

  const [text, setText] = useState('')
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const rows = useLiveQuery(config.query, [config])
  const { pending, trigger, confirmUndo } = useUndoSnackbar()
  const addRef = useRef<HTMLInputElement>(null)
  // No search here: '/' and 'n' both jump to the add field.
  const focusAdd = () => addRef.current?.focus()
  useListHotkeys({ onSearch: focusAdd, onNew: focusAdd })

  const open = rows?.filter((r) => !doneCfg?.isDone(r)) ?? []
  const done = doneCfg ? (rows?.filter(doneCfg.isDone) ?? []) : []

  // Undo re-inserts the exact same row (same id) via a normal engine upsert.
  const restore = config.restore ?? (sync && table ? (row: T) => sync.upsert(table, row as never) : undefined)

  async function handleAdd(e: FormEvent) {
    e.preventDefault()
    const trimmed = text.trim()
    if (!trimmed) return
    await config.add(trimmed)
    setText('')
  }

  // Delete executes immediately; the snapshot lets Undo re-insert the row.
  async function remove(row: T) {
    if (expandedId === row.id) setExpandedId(null)
    await config.remove(row.id)
    if (restore) trigger(`Deleted "${row.text}" · Undo`, () => restore(row))
  }

  async function clearDone() {
    if (!doneCfg?.clear) return
    const snapshot = done
    await doneCfg.clear()
    if (!restore) return
    trigger(`Cleared ${snapshot.length} · Undo`, async () => {
      for (const row of snapshot) await restore(row)
    })
  }

  const renderRow = (row: T) => {
    const expanded = expandedId === row.id
    const isDone = doneCfg?.isDone(row) ?? false
    const toggle = doneCfg ? () => void doneCfg.toggle(row) : undefined
    const preview = notes && !expanded ? notes.get(row).replace(/\s+/g, ' ').trim() : ''
    const struck = isDone ? 'text-slate-500 line-through' : ''

    let main: ReactNode
    if (expandable) {
      main = (
        <ListRow
          onClick={() => setExpandedId(expanded ? null : row.id)}
          aria-expanded={expanded}
          className="flex min-h-12 w-full min-w-0 flex-1 flex-col items-start justify-center gap-0.5 px-4 py-2 text-left"
        >
          <span className={`w-full min-w-0 truncate ${struck}`}>{row.text}</span>
          {preview && (
            <span className="w-full min-w-0 truncate text-xs text-slate-500 dark:text-slate-400">{preview}</span>
          )}
        </ListRow>
      )
    } else if (toggle) {
      // Nothing to expand: the whole row is the done toggle.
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
          <span className={`min-w-0 flex-1 truncate ${struck}`}>{row.text}</span>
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
                aria-label={isDone ? `Mark ${row.text} as not done` : `Mark ${row.text} as done`}
                className="flex min-h-12 w-10 shrink-0 items-center justify-center text-lg"
              >
                {isDone ? '●' : '○'}
              </ListRow>
            )}
            {main}
            <Button
              variant="danger"
              onClick={() => void remove(row)}
              aria-label={`Delete ${row.text}`}
              className="min-w-10"
            >
              ✕
            </Button>
          </div>
        </SwipeableRow>
        {expanded && (
          <div key={row.id} className="mt-2 space-y-2">
            {updateText && (
              <input
                defaultValue={row.text}
                onBlur={(e) => {
                  void updateText(row, e.target.value)
                  if (!e.target.value.trim()) e.target.value = row.text
                }}
                placeholder="Title"
                aria-label={`Title of ${row.text}`}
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
                placeholder="Notes…"
                aria-label={`Notes for ${row.text}`}
                rows={4}
                maxLength={notes.maxLength}
                className={NOTES_CLASS}
              />
            )}
          </div>
        )}
      </li>
    )
  }

  const listClass = LIST_CLASS[config.layout ?? 'grid']
  const addLabel = config.addLabel ?? config.addPlaceholder.replace(/…$/, '')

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
          Add
        </Button>
      </form>

      {rows === undefined ? (
        <SkeletonList rows={4} rowClassName="h-12" />
      ) : rows.length === 0 ? (
        <ListEmptyState emoji={config.empty.emoji ?? '🌤️'} title={config.empty.title} hint={config.empty.hint} />
      ) : (
        <div className="space-y-6">
          {open.length > 0 && (
            <section>
              {doneCfg && <SectionTitle>Open · {open.length}</SectionTitle>}
              <ul className={listClass}>{open.map(renderRow)}</ul>
            </section>
          )}
          {done.length > 0 && (
            <section>
              <div className="mb-2 flex items-center justify-between">
                <h2 className="text-sm font-medium text-slate-500 dark:text-slate-400">Done · {done.length}</h2>
                {doneCfg?.clear && (
                  <Button variant="danger" onClick={() => void clearDone()}>
                    Clear done
                  </Button>
                )}
              </div>
              <ul className={listClass}>{done.map(renderRow)}</ul>
            </section>
          )}
        </div>
      )}

      {pending && <Snackbar label={pending.label} onUndo={confirmUndo} />}
    </div>
  )
}
