import type { Habit } from '../../lib/db'
import { isAutomatic } from './habitAutomatic'

const CHIP =
  'inline-flex items-center gap-1 rounded-full border border-violet-300 px-2 py-0.5 text-[11px] font-medium text-violet-700 dark:border-violet-700 dark:text-violet-300'

/** "🔬 complessa": a habit checked against data (Habit.measure set); "🍽 diario pasti" for one ticked by the
 *  meal diary; "🤖 automatica" in front of both for a habit marked by data alone (habitAutomatic.ts: app
 *  limits and meal diary; money stays "complessa" only). Same chip style as the engine tag. */
export function MeasureBadge({ habit, className = '' }: { habit: Pick<Habit, 'measure'>; className?: string }) {
  if (!habit.measure) return null
  const meal = habit.measure === 'meal-diary'
  const badge = (
    <span
      data-testid="habit-measure"
      title={
        meal
          ? 'Si segna dai giorni con voci nel diario pasti'
          : habit.measure === 'money'
            ? 'Abitudine complessa: verificata dai dati (spese)'
            : 'Abitudine complessa: verificata dai dati (limiti app)'
      }
      className={`${CHIP} ${className}`}
    >
      <span aria-hidden>{meal ? '🍽' : '🔬'}</span>
      {meal ? 'diario pasti' : 'complessa'}
    </span>
  )
  if (!isAutomatic(habit)) return badge
  return (
    <>
      <span
        data-testid="habit-automatic"
        title="Si segna da sola dai dati: niente spunte a mano"
        className={`${CHIP} ${className}`}
      >
        <span aria-hidden>🤖</span>
        automatica
      </span>
      {badge}
    </>
  )
}
