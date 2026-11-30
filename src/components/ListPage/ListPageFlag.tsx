import { ListRow } from '../ListRow'
import { resolveLabels, type ListPageLabels } from './listPageLabels'

// The optional yes/no flag of <ListPage> (config `flag`): a state between open
// and done, e.g. "Comprato" on Idee regalo. This is the toggle on each open
// row; the preview chip and the filter chips are rendered by ListPage itself.

/** Square 40px toggle next to the row: the flag's emoji, dimmed while off. */
export function FlagToggle({
  emoji,
  label,
  itemLabel,
  on,
  onToggle,
  labels,
}: {
  emoji: string
  label: string
  itemLabel: string
  on: boolean
  onToggle: () => void
  labels?: Partial<ListPageLabels> | undefined
}) {
  return (
    <ListRow
      onClick={onToggle}
      aria-pressed={on}
      aria-label={resolveLabels(labels).flagToggle(label, itemLabel)}
      title={label}
      className={`flex min-h-12 w-10 shrink-0 items-center justify-center text-lg ${
        on ? 'border-emerald-400 dark:border-emerald-500' : ''
      }`}
    >
      <span aria-hidden="true" className={on ? '' : 'opacity-35 grayscale'}>
        {emoji}
      </span>
    </ListRow>
  )
}
