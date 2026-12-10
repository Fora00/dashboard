import { useMemo } from 'react'
import type { MealEntry } from '../../lib/db'
import { dayKey } from '../../lib/dates'
import { Card } from '../../components/Card'
import { MEALS } from './model'
import { mealCounts } from './mealCounts'

/** OF10: the diary in plain counts (no AI, works offline): days logged, entries per day, kinds,
 *  the longest gap and how many entries wait for /meal-reconcile. */
export function MealCountsCard({ entries, now }: { entries: MealEntry[]; now: Date }) {
  const c = useMemo(() => mealCounts(entries, dayKey(now)), [entries, now])
  if (c.days30 === 0) return null
  const stat = (v: string | number, label: string) => (
    <div>
      <p className="text-lg font-semibold text-slate-800 dark:text-slate-100">{v}</p>
      <p className="text-[11px] text-slate-500 dark:text-slate-400">{label}</p>
    </div>
  )
  return (
    <Card className="mb-6 space-y-3">
      <h2 className="text-sm font-medium text-slate-500 dark:text-slate-400">In numeri</h2>
      <div className="grid grid-cols-4 gap-2 text-center">
        {stat(`${c.days7}/7`, 'giorni, 7 gg')}
        {stat(`${c.days30}/30`, 'giorni, 30 gg')}
        {stat(c.perDay ?? '–', 'voci al giorno')}
        {stat(c.longestGap, 'giorni di buco, max')}
      </div>
      <p className="text-xs text-slate-600 dark:text-slate-300">
        {MEALS.map((m) => `${m.emoji} ${c.byKind[m.id]}`).join(' · ')}
        <span className="text-slate-500 dark:text-slate-400"> negli ultimi 30 giorni</span>
      </p>
      {c.toEstimate > 0 && (
        <p className="text-xs font-medium text-amber-700 dark:text-amber-300">
          {c.toEstimate === 1 ? '1 voce da stimare' : `${c.toEstimate} voci da stimare`} (prossimo /meal-reconcile)
        </p>
      )}
    </Card>
  )
}
