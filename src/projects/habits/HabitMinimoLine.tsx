import { Link, useLocation } from 'react-router-dom'
import type { Habit } from '../../lib/db'
import { minimoLine } from './habitLevelOptions'
import { LEVEL_ICON } from './habitLevels'
import { habitPath } from './habitRoute'

/** The Minimo of a habit to do, always in sight (owner 2027-01-02); without one, the way to set it. */
export function HabitMinimoLine({ habit }: { habit: Habit }) {
  const location = useLocation()
  const minimo = minimoLine(habit)
  if (!minimo) return null
  const path = habitPath(habit.id)
  // From the habit's own page the back link stays as it was.
  const state = location.pathname === path ? location.state : { from: `${location.pathname}${location.search}` }
  return (
    <p data-testid="habit-minimo" className="text-sm text-slate-600 dark:text-slate-300">
      {LEVEL_ICON.minimo} {minimo.text ? `Minimo: ${minimo.text}` : 'Nessun Minimo'}
      {minimo.missing && (
        <>
          {' · '}
          <Link
            to={path}
            state={{ ...state, edit: true }}
            className="inline-flex min-h-10 items-center underline decoration-dotted"
          >
            {minimo.text ? 'completa' : 'imposta'}
          </Link>
        </>
      )}
    </p>
  )
}
