const SCALE5 = [1, 2, 3, 4, 5]

export function EnergyScale({
  label,
  value,
  onPick,
}: {
  label?: string
  value: number | undefined
  onPick: (n: number) => void
}) {
  return (
    <div className="flex items-center gap-2">
      {label && <span className="w-28 shrink-0 text-xs text-slate-500 dark:text-slate-400">{label}</span>}
      <div className="flex gap-1">
        {SCALE5.map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onPick(n)}
            aria-pressed={value === n}
            aria-label={label ? `${label}: ${n} of 5` : `${n} of 5`}
            className={`flex size-10 items-center justify-center rounded-lg border text-sm font-medium transition-colors ${
              value === n
                ? 'border-(color:--accent-border) bg-(color:--accent-selected) text-(color:--accent-fg)'
                : 'border-slate-300 bg-white text-slate-600 hover:border-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  )
}
