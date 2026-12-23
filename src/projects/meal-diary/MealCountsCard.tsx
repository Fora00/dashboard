import { useMemo } from 'react'
import type { MealEntry } from '../../lib/db'
import { dayKey } from '../../lib/dates'
import { MEALS } from './model'
import { mealCounts } from './mealCounts'

/** OF10: the diary in plain counts (no AI, works offline): days logged, entries per day, kinds,
 *  and the longest gap. Part of the Andamento card. */
export function MealCounts({ entries, now }: { entries: MealEntry[]; now: Date }) {
  const c = useMemo(() => mealCounts(entries, dayKey(now)), [entries, now])
  if (c.days30 === 0) return null
  const stat = (v: string | number, label: string) => (
    <div>
      <p className="text-lg font-semibold text-slate-800 dark:text-slate-100">{v}</p>
      <p className="text-[11px] text-slate-500 dark:text-slate-400">{label}</p>
    </div>
  )
  return (
    <div className="space-y-3">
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
    </div>
  )
}
