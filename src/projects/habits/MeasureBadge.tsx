import type { Habit } from '../../lib/db'

/** "🔬 complessa": a habit checked against data (Habit.measure set); "🍽 diario" for one ticked by the meal
 *  diary. Same chip style as the engine tag. */
export function MeasureBadge({ habit, className = '' }: { habit: Pick<Habit, 'measure'>; className?: string }) {
  if (!habit.measure) return null
  const meal = habit.measure === 'meal-diary'
  return (
    <span
      data-testid="habit-measure"
      title={
        meal
          ? 'Si spunta da sola nei giorni con voci nel diario pasti'
          : habit.measure === 'money'
            ? 'Abitudine complessa: verificata dai dati (spese)'
            : 'Abitudine complessa: verificata dai dati (limiti app)'
      }
      className={`inline-flex items-center gap-1 rounded-full border border-violet-300 px-2 py-0.5 text-[11px] font-medium text-violet-700 dark:border-violet-700 dark:text-violet-300 ${className}`}
    >
      <span aria-hidden>{meal ? '🍽' : '🔬'}</span>
      {meal ? 'diario pasti' : 'complessa'}
    </span>
  )
}
