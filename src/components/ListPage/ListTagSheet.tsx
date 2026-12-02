import { useState, type FormEvent } from 'react'
import { Button } from '../Button'
import { INPUT } from '../field'
import { Sheet } from '../Sheet'
import { resolveLabels, type ListPageLabels } from './listPageLabels'

/** Rename / merge sheet of a ListPage: tap a tag, type the new name, Save. */
export function ListTagSheet({
  open,
  onClose,
  tags,
  optionsId,
  maxLength,
  normalize,
  onRename,
  labels,
}: {
  open: boolean
  onClose: () => void
  /** Every tag in use with its item count, already sorted. */
  tags: [string, number][]
  /** The page's shared <datalist> id, so typing suggests existing tags (merge target). */
  optionsId: string
  maxLength: number
  normalize: (raw: string) => string | null
  onRename: (from: string, to: string) => void | Promise<void>
  labels?: Partial<ListPageLabels> | undefined
}) {
  const l = resolveLabels(labels)
  const [editing, setEditing] = useState<string | null>(null)
  const [value, setValue] = useState('')

  const counts = new Map(tags)
  const target = normalize(value)
  const merges = editing !== null && target !== null && target !== editing && counts.has(target)
  const canSave = editing !== null && target !== null && target !== editing

  function close() {
    setEditing(null)
    setValue('')
    onClose()
  }

  function startEdit(tag: string) {
    if (editing === tag) {
      setEditing(null)
      return
    }
    setEditing(tag)
    setValue(tag)
  }

  async function save(e: FormEvent) {
    e.preventDefault()
    if (!canSave || editing === null || target === null) return
    const from = editing
    close()
    await onRename(from, target)
  }

  return (
    <Sheet open={open} onClose={close} title={l.manageTags}>
      {tags.length === 0 ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">{l.noTags}</p>
      ) : (
        <ul className="space-y-1">
          {tags.map(([tag, count]) => (
            <li key={tag}>
              <button
                type="button"
                onClick={() => startEdit(tag)}
                aria-expanded={editing === tag}
                className="flex min-h-10 w-full items-center justify-between gap-3 rounded-lg px-3 text-left text-sm transition-colors hover:bg-slate-100 active:bg-slate-200 dark:hover:bg-slate-800 dark:active:bg-slate-700"
              >
                <span className="min-w-0 truncate">{tag}</span>
                <span className="shrink-0 text-xs text-slate-500 dark:text-slate-400">{l.tagUses(count)}</span>
              </button>
              {editing === tag && (
                <form onSubmit={save} className="space-y-1 px-1 pt-1 pb-2">
                  <div className="flex gap-2">
                    <input
                      autoFocus
                      value={value}
                      onChange={(e) => setValue(e.target.value)}
                      list={optionsId}
                      maxLength={maxLength}
                      autoComplete="off"
                      autoCapitalize="off"
                      spellCheck={false}
                      enterKeyHint="done"
                      aria-label={l.renameTagAria(tag)}
                      className={INPUT}
                    />
                    <Button type="submit" disabled={!canSave}>
                      {l.save}
                    </Button>
                  </div>
                  {merges && target && (
                    <p className="text-xs text-amber-700 dark:text-amber-400">{l.mergeNote(target)}</p>
                  )}
                </form>
              )}
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  )
}
