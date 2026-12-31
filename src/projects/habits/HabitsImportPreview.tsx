import { FIELD_LABELS, type FieldChange, type HabitsImportView, type ImportRow } from './habitsPlan'

// The preview of a habits import link (summary + one row per plan habit),
// shared by /habits/import (HabitsImport.tsx, with a checkbox per new/changed
// row) and the import hub (/import, no per-row checkboxes: the section's own
// checkbox imports every new and changed row). Renders only.

export function HabitsImportPreview({
  plan: view,
  unticked,
  onToggle,
}: {
  plan: HabitsImportView
  unticked?: ReadonlySet<string>
  /** Per-row ticking (the single page); absent = rows without checkboxes. */
  onToggle?: (key: string) => void
}) {
  const { rows, asOf, validFrom, untouched } = view
  const count = (kind: ImportRow['kind']) => rows.filter((r) => r.kind === kind).length
  return (
    <>
      <p className="text-sm font-medium" data-testid="habits-import-summary">
        {count('create')} new, {count('update')} to change, {count('same')} no change
        {count('remove') > 0 ? `, ${count('remove')} to remove` : ''}
        {count('invalid') > 0 ? `, ${count('invalid')} invalid` : ''}
        {asOf ? ` (plan of ${asOf})` : ''}
      </p>
      {validFrom && (
        <p className="text-sm" data-testid="habits-import-valid-from">
          Changes count from {validFrom}, or from today if that day has passed.
        </p>
      )}
      <ul className="space-y-2">
        {rows.map((row) => (
          <ImportRowItem
            key={row.key}
            row={row}
            checked={!unticked?.has(row.key)}
            onToggle={onToggle ? () => onToggle(row.key) : undefined}
          />
        ))}
      </ul>
      {untouched > 0 && (
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {untouched} other {untouched === 1 ? 'habit is' : 'habits are'} not in the plan and stay as they are.
        </p>
      )}
      <p className="text-xs text-slate-500 dark:text-slate-400">
        {count('remove') > 0
          ? 'Only the habits marked here are removed; one with check-offs is archived, never deleted.'
          : 'Nothing is archived or deleted, and check-offs are never touched.'}
      </p>
    </>
  )
}

function ImportRowItem({
  row,
  checked,
  onToggle,
}: {
  row: ImportRow
  checked: boolean
  onToggle: (() => void) | undefined
}) {
  const base = 'rounded-xl border px-3 py-2 text-sm'
  if (row.kind === 'invalid')
    return (
      <li className={`${base} border-rose-300 dark:border-rose-800`} data-testid="habits-import-row">
        <p className="font-medium">
          {row.name} <span className="text-rose-600 dark:text-rose-400">invalid</span>
        </p>
        <ul className="list-disc pl-5 text-rose-600 dark:text-rose-400">
          {row.errors.map((e, i) => (
            <li key={i}>{e}</li>
          ))}
        </ul>
      </li>
    )
  if (row.kind === 'same')
    return (
      <li
        className={`${base} flex min-h-10 items-center border-slate-200 text-slate-500 dark:border-slate-700 dark:text-slate-400`}
        data-testid="habits-import-row"
      >
        {row.habit.emoji} {row.habit.name} · no change
      </li>
    )
  if (row.kind === 'remove')
    return (
      <li className={`${base} border-rose-300 dark:border-rose-800`} data-testid="habits-import-row">
        <label className={`flex min-h-10 items-center gap-3 ${onToggle ? 'cursor-pointer' : ''}`}>
          {onToggle && <input type="checkbox" className="size-5 shrink-0" checked={checked} onChange={onToggle} />}
          <span className="font-medium">
            {row.habit.emoji} {row.habit.name}
          </span>
          <span className="ml-auto shrink-0 text-xs font-semibold text-rose-600 dark:text-rose-400">
            {row.action === 'delete' ? '🗑 elimina' : '🗄 archivia'}
          </span>
        </label>
      </li>
    )
  const isNew = row.kind === 'create'
  const fields: FieldChange[] = isNew ? row.fields : row.changes
  return (
    <li
      className={`${base} ${isNew ? 'border-emerald-300 dark:border-emerald-800' : 'border-amber-300 dark:border-amber-800'}`}
      data-testid="habits-import-row"
    >
      <label className={`flex min-h-10 items-center gap-3 ${onToggle ? 'cursor-pointer' : ''}`}>
        {onToggle && <input type="checkbox" className="size-5 shrink-0" checked={checked} onChange={onToggle} />}
        <span className="font-medium">
          {row.emoji} {row.name}
        </span>
        <span
          className={`ml-auto shrink-0 text-xs font-semibold ${isNew ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}`}
        >
          {isNew ? '+ new' : '~ change'}
        </span>
      </label>
      {fields.length > 0 && (
        <dl className={`mt-1 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-xs ${onToggle ? 'pl-8' : ''}`}>
          {fields.map((f) => (
            <div key={f.field} className="contents">
              <dt className="text-slate-500 dark:text-slate-400">{FIELD_LABELS[f.field]}</dt>
              <dd className="break-words">
                {isNew ? (
                  f.after
                ) : (
                  <>
                    <span className="text-slate-500 line-through dark:text-slate-400">{f.before}</span> → {f.after}
                  </>
                )}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </li>
  )
}
