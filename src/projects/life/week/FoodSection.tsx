import type { MealsWeek } from '../model'
import { addDays } from '../model/dates.ts'
import { CollapsibleSection } from '../../../components/CollapsibleSection'
import { LinkRow } from './LinkRow'

const WEEKDAYS = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom']

// The week's meal-diary totals, read-only (the diary is where you edit them).
// The live week has one row that opens the diary; a past week lists its days.
// Nothing renders without entries.
export function FoodSection({ week, food, readOnly }: { week: string; food: MealsWeek; readOnly: boolean }) {
  if (food.days.length === 0) return null
  const a = food.average
  const approx = food.approximate ? '≈ ' : ''
  const summary = a
    ? `${approx}${a.kcal} kcal/giorno · ${food.loggedDays} giorn${food.loggedDays === 1 ? 'o' : 'i'}`
    : 'nessun valore inserito'
  if (!readOnly) return <LinkRow project="meal-diary" title="🍽️ Cibo" summary={summary} />
  return (
    <CollapsibleSection title="🍽️ Cibo" open onToggle={() => {}} readOnly>
      {a && (
        <p className="mb-2 text-sm text-slate-600 dark:text-slate-300">
          Media dei giorni registrati: {approx}
          <span className="font-medium text-slate-800 dark:text-slate-100">{a.kcal} kcal</span> · P {a.proteinG} · C{' '}
          {a.carbsG} · F {a.fatG}
        </p>
      )}
      <ul className="space-y-1 text-sm text-slate-600 dark:text-slate-300">
        {food.days.map((d) => {
          const t = d.totals
          const idx = Array.from({ length: 7 }, (_, i) => addDays(week, i)).indexOf(d.day)
          return (
            <li key={d.day} className="flex flex-wrap justify-between gap-x-3">
              <span>{WEEKDAYS[idx] ?? d.day}</span>
              <span className="text-slate-500 dark:text-slate-400">
                {t.counted
                  ? `${t.approximate ? '≈ ' : ''}${t.kcal} kcal · P ${t.proteinG} · C ${t.carbsG} · F ${t.fatG}`
                  : `${d.entries.length} vo${d.entries.length === 1 ? 'ce' : 'ci'}, senza valori`}
              </span>
            </li>
          )
        })}
      </ul>
      <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">Dal diario dei pasti: le voci si modificano lì.</p>
    </CollapsibleSection>
  )
}
