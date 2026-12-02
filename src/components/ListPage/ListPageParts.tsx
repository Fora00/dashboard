import { useState, type ReactNode } from 'react'
import { INPUT } from '../field'
import { Button } from '../Button'
import { Chip } from '../Chip'
import { FOCUS_RING_INSET } from '../focus'
import { personLabel } from './listPageLogic'
import { resolveLabels, type ListPageLabels } from './listPageLabels'

// The optional pieces of <ListPage>: the filter chip bar, the tag editor
// (pattern from Links), the people editor (pattern from Trips) and the random
// pick card. Each is shown only when the page's config asks for it.

export interface ListPerson {
  id: string
  name: string
  emoji?: string | undefined
}

export interface FilterChip {
  key: string
  label: string
  active: boolean
  onToggle: () => void
}

/**
 * Filter bar. Scrolls horizontally with a full-bleed gutter so chips don't
 * clip on a phone; Clear sits first so it never scrolls out of reach.
 * Rendered while a selection exists even if its values are gone, otherwise
 * the filter could get stuck on with no way out.
 */
export function ChipFilterBar({
  chips,
  filtering,
  onClear,
  trailing,
  labels,
}: {
  chips: FilterChip[]
  filtering: boolean
  onClear: () => void
  /** Optional extra control after the chips (e.g. a "Manage tags" link). */
  trailing?: ReactNode
  labels?: Partial<ListPageLabels> | undefined
}) {
  const l = resolveLabels(labels)
  if (chips.length === 0 && !filtering) return null
  return (
    <div className="-mx-4 mb-4 overflow-x-auto px-4 pb-1">
      <div className="flex w-max items-center gap-2">
        {filtering && (
          <Chip toggle={false} active={false} onClick={onClear}>
            {l.clearFilters}
          </Chip>
        )}
        {chips.map((c) => (
          <Chip key={c.key} active={c.active} onClick={c.onToggle} className="max-w-48 truncate">
            {c.label}
          </Chip>
        ))}
        {trailing}
      </div>
    </div>
  )
}

/** Current tags as removable chips plus an add field (Enter or blur commits). */
export function TagEditor({
  itemLabel,
  tags,
  max,
  maxLength,
  optionsId,
  onAdd,
  onRemove,
  labels,
}: {
  itemLabel: string
  tags: readonly string[]
  max: number
  maxLength: number
  /** id of the page's shared <datalist> of known tags. */
  optionsId: string
  /** Returns false when the value was rejected, so the field keeps it to be fixed. */
  onAdd: (raw: string) => Promise<boolean>
  onRemove: (tag: string) => void
  labels?: Partial<ListPageLabels> | undefined
}) {
  const l = resolveLabels(labels)
  // Clears synchronously, before the async save, so a tag typed right after
  // Enter is never wiped. A rejected value is put back unless the field was
  // already refilled.
  async function commit(input: HTMLInputElement) {
    const raw = input.value
    input.value = ''
    if (!raw.trim()) return
    if (!(await onAdd(raw)) && !input.value) input.value = raw
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {tags.map((tag) => (
        <span
          key={tag}
          className="inline-flex min-h-10 items-center gap-0.5 rounded-full border border-slate-200 bg-slate-100 pr-0.5 pl-3 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <span className="max-w-40 truncate">{tag}</span>
          <button
            type="button"
            onClick={() => onRemove(tag)}
            aria-label={l.removeTag(tag)}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm text-slate-500 transition-colors hover:bg-slate-200 hover:text-slate-800 active:bg-slate-300 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-100 dark:active:bg-slate-600"
          >
            ✕
          </button>
        </span>
      ))}
      {tags.length >= max ? (
        <span className="text-xs text-slate-500 dark:text-slate-400">{l.tagsMax(max)}</span>
      ) : (
        <input
          list={optionsId}
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return
            e.preventDefault()
            void commit(e.currentTarget)
          }}
          onBlur={(e) => void commit(e.target)}
          maxLength={maxLength}
          placeholder={l.addTagPlaceholder}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint="done"
          aria-label={l.addTagAria(itemLabel)}
          className="min-h-10 w-32 rounded-full border border-slate-300 bg-white px-3.5 text-xs placeholder:text-slate-500 focus:border-(color:--accent-ring) focus:outline-none focus-visible:ring-2 focus-visible:ring-(color:--accent-ring) dark:border-slate-700 dark:bg-slate-800"
        />
      )}
    </div>
  )
}

export type AddPersonResult = { ok: true; person: ListPerson } | { ok: false; reason: 'duplicate' | 'empty' }

/** Multi-select people chips plus an inline "+ Person" field. */
export function PeopleEditor({
  itemLabel,
  people,
  selected,
  max,
  maxNameLength,
  onChange,
  onCreate,
  labels,
}: {
  itemLabel: string
  people: readonly ListPerson[]
  selected: readonly string[]
  max: number
  maxNameLength: number
  onChange: (ids: string[]) => void
  /** Absent = no inline add (people are managed elsewhere). */
  onCreate?: ((name: string) => Promise<AddPersonResult>) | undefined
  labels?: Partial<ListPageLabels> | undefined
}) {
  const l = resolveLabels(labels)
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const full = selected.length >= max

  function toggle(id: string) {
    if (selected.includes(id)) onChange(selected.filter((s) => s !== id))
    else if (!full) onChange([...selected, id])
  }

  async function create() {
    if (!onCreate) return
    const result = await onCreate(name)
    if (!result.ok) {
      setError(result.reason === 'duplicate' ? l.duplicateName : l.enterName)
      return
    }
    setName('')
    setError(null)
    setAdding(false)
    if (!full) onChange([...selected, result.person.id])
  }

  return (
    <div className="space-y-2" role="group" aria-label={l.peopleFor(itemLabel)}>
      <div className="flex flex-wrap items-center gap-2">
        {people.map((p) => (
          <Chip key={p.id} active={selected.includes(p.id)} onClick={() => toggle(p.id)} className="max-w-48 truncate">
            {personLabel(p)}
          </Chip>
        ))}
        {onCreate && !adding && (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className={`min-h-10 shrink-0 rounded-full border-2 border-dashed border-slate-300 px-3.5 text-xs font-medium whitespace-nowrap text-slate-600 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800 ${FOCUS_RING_INSET}`}
          >
            {l.addPerson}
          </button>
        )}
      </div>
      {adding && (
        <div className="space-y-1">
          <div className="flex gap-2">
            <input
              autoFocus
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                setError(null)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  void create()
                }
                if (e.key === 'Escape') setAdding(false)
              }}
              maxLength={maxNameLength}
              placeholder={l.newPersonPlaceholder}
              autoComplete="off"
              enterKeyHint="done"
              aria-label={l.newPersonAria}
              className={INPUT}
            />
            <Button type="button" onClick={() => void create()}>
              {l.add}
            </Button>
            <Button type="button" variant="ghost" aria-label={l.cancel} onClick={() => setAdding(false)}>
              ✕
            </Button>
          </div>
          {error && <p className="text-xs text-rose-700 dark:text-rose-400">{error}</p>}
        </div>
      )}
    </div>
  )
}

/** The "pick one for me" result: the picked row, Again (never the same one twice in a row) and close. */
export function RandomPickCard({
  text,
  onOpen,
  onAgain,
  onClose,
  canAgain,
  labels,
}: {
  text: string
  /** Absent when rows don't expand. */
  onOpen?: (() => void) | undefined
  onAgain: () => void
  onClose: () => void
  canAgain: boolean
  labels?: Partial<ListPageLabels> | undefined
}) {
  const l = resolveLabels(labels)
  return (
    <div
      role="status"
      className="mb-4 flex items-center gap-2 rounded-xl border-2 border-(color:--accent-border) bg-white p-2 pl-4 dark:bg-slate-800/50"
    >
      <span aria-hidden="true" className="text-lg">
        🎲
      </span>
      {onOpen ? (
        <button
          type="button"
          onClick={onOpen}
          className={`min-h-10 min-w-0 flex-1 truncate rounded text-left font-medium ${FOCUS_RING_INSET}`}
        >
          {text}
        </button>
      ) : (
        <span className="min-w-0 flex-1 truncate font-medium">{text}</span>
      )}
      {canAgain && (
        <Button variant="ghost" onClick={onAgain}>
          {l.again}
        </Button>
      )}
      <Button variant="ghost" onClick={onClose} aria-label={l.closePick} className="min-w-10">
        ✕
      </Button>
    </div>
  )
}
