import { barWidths, type ProgressKey, type ProgressSplit } from './habitProgressSplit'

/** Segment colours: the same as the calendar cells (Minimo lime, Pieno green, Over violet, missed rose). */
const SEGMENT: Record<ProgressKey, string> = {
  minimo: 'bg-lime-300',
  pieno: 'bg-emerald-400',
  over: 'bg-violet-400',
  missed: 'bg-rose-400/60',
}

/** A habit's progress by level (HB4): a small stacked bar and the numbers under it
 *  ("🌱 4 · ✅ 18 · ⚡ 3", or the last weeks for a weekly habit). */
export function HabitProgress({ split }: { split: ProgressSplit }) {
  return (
    <section aria-label="Progresso per livello" data-testid="habit-progress" className="space-y-1.5">
      <div
        role="img"
        aria-label={split.label}
        className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
      >
        {barWidths(split).map((w) => (
          <div key={w.key} className={SEGMENT[w.key]} style={{ width: `${w.pct}%` }} />
        ))}
      </div>
      <p data-testid="progress-text" className="text-sm tabular-nums text-slate-600 dark:text-slate-300">
        {split.unit === 'days' && <span className="text-slate-500 dark:text-slate-400">ultimi 30 giorni · </span>}
        <span data-testid="progress-numbers">{split.text}</span>
      </p>
    </section>
  )
}
