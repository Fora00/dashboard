import { Link } from 'react-router-dom'
import type { Habit } from '../../lib/db'
import { automaticLine } from './habitAutomatic'

/** In place of the hand controls of an automatic habit (habitAutomatic.ts): the line, plus the way to the
 *  meal diary for a meal-diary habit. */
export function AutomaticNote({ habit, extra }: { habit: Pick<Habit, 'measure'>; extra?: string | undefined }) {
  return (
    <div
      data-testid="habit-automatic-note"
      className="rounded-lg border border-violet-300/70 bg-violet-50 p-3 text-sm text-violet-900 dark:border-violet-800 dark:bg-violet-950/40 dark:text-violet-200"
    >
      <p>
        🤖 {automaticLine(habit)}: niente spunte a mano.
        {extra ? ` ${extra}` : ''}
      </p>
      {habit.measure === 'meal-diary' && (
        <Link
          to="/meal-diary"
          className="mt-1 inline-flex min-h-10 items-center font-medium underline decoration-dotted"
        >
          Apri il diario pasti →
        </Link>
      )}
    </div>
  )
}
