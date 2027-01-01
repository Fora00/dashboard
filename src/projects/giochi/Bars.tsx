export interface Bar {
  label: string
  /** What is written on the right. */
  text: string
  /** 0 to 100. */
  width: number
}

/** One labelled bar per row. */
export function Bars({ rows }: { rows: readonly Bar[] }) {
  return (
    <ul className="mt-3 space-y-3">
      {rows.map((r) => (
        <li key={r.label} className="text-sm">
          <div className="flex justify-between gap-3">
            <span>{r.label}</span>
            <span className="tabular-nums">{r.text}</span>
          </div>
          <div aria-hidden="true" className="mt-1 h-2 rounded-full bg-slate-100 dark:bg-slate-800">
            <div className="h-2 rounded-full bg-(--accent-border)" style={{ width: `${r.width}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}
