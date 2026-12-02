import { hasPatterns, WEEKDAY_INITIALS, WEEKDAY_NAMES, type Patterns } from './habitPatterns'

/** A tiny bar row: one bar per value (0..1), the tallest is the full height; null = a thin grey stub. */
function Bars({ values, label, marks }: { values: (number | null)[]; label: string; marks?: Map<number, string> }) {
  return (
    <div role="img" aria-label={label} className="flex h-12 items-end gap-1">
      {values.map((v, i) => (
        <div key={i} className="flex h-full flex-1 items-end rounded bg-slate-100 dark:bg-slate-800">
          <div
            className={`w-full rounded ${marks?.get(i) ?? 'bg-emerald-400'} ${v === null ? 'opacity-30' : ''}`}
            style={{ height: `${Math.max(6, Math.round((v ?? 0) * 100))}%` }}
          />
        </div>
      ))}
    </div>
  )
}

const heading = 'text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400'

/** The "Pattern" card of a habit page (HB5c): folded by default, absent when the history is too thin. */
export function HabitPatterns({ patterns }: { patterns: Patterns }) {
  if (!hasPatterns(patterns)) return null
  const { together, weekdays, trend, reasons } = patterns
  return (
    <details
      data-testid="habit-patterns"
      className="rounded-xl border border-slate-200 text-sm dark:border-slate-800 [&[open]>summary_.chev]:rotate-90"
    >
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-3 font-medium [&::-webkit-details-marker]:hidden">
        <span aria-hidden className="chev text-slate-400 transition-transform">
          ›
        </span>
        <span>📊 Pattern</span>
      </summary>
      <div className="space-y-4 px-3 pb-3">
        {together.length > 0 && (
          <section aria-label="Abitudini che vanno insieme" className="space-y-1.5">
            <h4 className={heading}>Vanno insieme</h4>
            <ul className="space-y-1">
              {together.map((t) => (
                <li key={t.id} aria-label={t.label} className="text-slate-700 dark:text-slate-300">
                  <span aria-hidden>
                    {t.emoji} {t.text}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
        {weekdays && (
          <section aria-label="Giorni della settimana" className="space-y-1.5">
            <h4 className={heading}>Giorni della settimana</h4>
            <Bars
              values={weekdays.rates}
              label={weekdays.label}
              marks={
                new Map([
                  [weekdays.best, 'bg-emerald-400'],
                  [weekdays.worst, 'bg-rose-400'],
                ])
              }
            />
            <div aria-hidden className="flex gap-1 text-center text-[11px] text-slate-500 dark:text-slate-400">
              {WEEKDAY_INITIALS.map((d, i) => (
                <span key={i} className="flex-1" title={WEEKDAY_NAMES[i]}>
                  {d}
                </span>
              ))}
            </div>
            <p className="text-slate-700 dark:text-slate-300">{weekdays.text}</p>
          </section>
        )}
        {trend && (
          <section aria-label="Andamento" className="space-y-1.5">
            <h4 className={heading}>Ultime settimane</h4>
            <Bars values={trend.weeks} label={trend.label} />
            <p className="text-slate-700 dark:text-slate-300">
              <span aria-hidden>{trend.text}</span>
              {trend.floor && <span className="ml-3">{trend.floor.text}</span>}
            </p>
          </section>
        )}
        {reasons.length > 0 && (
          <section aria-label="Motivi dei giorni saltati" className="space-y-1.5">
            <h4 className={heading}>Perché salti</h4>
            <ul className="space-y-1">
              {reasons.map((r) => (
                <li key={r.key} className="flex justify-between gap-3 text-slate-700 dark:text-slate-300">
                  <span>{r.label}</span>
                  <span className="tabular-nums">{r.count}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </details>
  )
}
