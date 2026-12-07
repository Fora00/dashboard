import { Link } from 'react-router-dom'
import { HabitSheets } from '../../habits/HabitSheets'
import { HabitTodayTiles } from '../../habits/HabitTodayTiles'
import { useHabitSort } from '../../habits/habitSort'
import { useHabitDays } from '../../habits/useHabitDays'
import { useHabitSheets } from '../../habits/useHabitSheets'
import { useToday } from '../../../lib/useToday'

/** Today's habits under the daily focus (HB3): the very same tiles, tap / hold
 *  and level sheets as the Habits page (HabitTodayTiles + HabitSheets), only
 *  smaller. Dexie only, so it works offline and signed out. Nothing when there
 *  is no habit; the missing-levels notice stays on the Habits page. */
export function TodayHabitsGrid() {
  const today = useToday()
  const data = useHabitDays(today)
  const [sheet, dispatch] = useHabitSheets()
  const [sort] = useHabitSort()
  if (!data || data.active.length === 0) return null

  return (
    <div data-testid="oggi-habits" className="border-t border-amber-300/70 pt-3 dark:border-amber-400/30">
      <div className="mb-2 flex min-h-10 items-center justify-between gap-3">
        <h3 className="text-xs font-medium tracking-wide text-slate-600 uppercase dark:text-slate-300">
          Abitudini di oggi · {data.doneToday}/{data.active.length}
        </h3>
        <Link
          to="/habits"
          className="inline-flex min-h-10 items-center text-sm text-amber-800 underline decoration-dotted dark:text-amber-300"
        >
          Tutte →
        </Link>
      </div>
      <HabitTodayTiles data={data} today={today} habits={data.active} dispatch={dispatch} compact sort={sort} />
      <HabitSheets data={data} today={today} sheet={sheet} dispatch={dispatch} />
    </div>
  )
}
