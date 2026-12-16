import type { ReactNode } from 'react'
import { Chip } from '../../components/Chip'

// The filter chip bar and the tag editor of the Links page.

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
}: {
  chips: FilterChip[]
  filtering: boolean
  onClear: () => void
  /** Optional extra control after the chips (e.g. a "Manage tags" link). */
  trailing?: ReactNode
}) {
  if (chips.length === 0 && !filtering) return null
  return (
    <div className="-mx-4 mb-4 overflow-x-auto px-4 pb-1">
      <div className="flex w-max items-center gap-2">
        {filtering && (
          <Chip toggle={false} active={false} onClick={onClear}>
            ✕ Clear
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
}) {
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
            aria-label={`Remove tag ${tag}`}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm text-slate-500 transition-colors hover:bg-slate-200 hover:text-slate-800 active:bg-slate-300 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-100 dark:active:bg-slate-600"
          >
            ✕
          </button>
        </span>
      ))}
      {tags.length >= max ? (
        <span className="text-xs text-slate-500 dark:text-slate-400">{max} tags max</span>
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
          placeholder="Add tag…"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint="done"
          aria-label={`Add a tag to ${itemLabel}`}
          className="min-h-10 w-32 rounded-full border border-slate-300 bg-white px-3.5 text-xs placeholder:text-slate-500 focus:border-(color:--accent-ring) focus:outline-none focus-visible:ring-2 focus-visible:ring-(color:--accent-ring) dark:border-slate-700 dark:bg-slate-800"
        />
      )}
    </div>
  )
}
