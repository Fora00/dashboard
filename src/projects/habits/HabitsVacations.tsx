import { readHabits } from './readHabitChecks'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Habit } from '../../lib/db'
import { PageHeader } from '../../components/PageHeader'
import { SkeletonList } from '../../components/Skeleton'
import { useToday } from '../../lib/useToday'
import { habitPath, VACATIONS_PATH } from './habitRoute'
import { HabitPauses, restStatusText, useRestRuns } from './HabitRestRanges'
import { currentOrNextRun, restRuns } from './habitRestRuns'
import { shiftDayKey } from './habitStats'
import { MAX_REST_RANGE } from '../../lib/habitSync'

/** `/habits/vacanze`: which habits are on vacation or pause, now and ahead, with Modifica /
 *  Togli on each pause and "+ Nuova pausa" on every open habit. Habits in pause now come
 *  first, then those with one planned, then the rest (folded per habit). Dexie only. */
export function HabitsVacations() {
  const today = useToday()
  const habits = useLiveQuery(async () => (await readHabits(today)).filter((h) => !h.archivedAt), [today])
  // Which habits have a pause now / ahead, to sort and to fill the summary line.
  const order = useLiveQuery(async () => {
    const rest = await db.habitChecks
      .where('day')
      .aboveOrEqual(shiftDayKey(today, -MAX_REST_RANGE))
      .filter((c) => c.status === 'skip')
      .toArray()
    const byHabit = new Map<string, typeof rest>()
    for (const c of rest) byHabit.set(c.habitId, [...(byHabit.get(c.habitId) ?? []), c])
    const now = new Set<string>()
    const ahead = new Set<string>()
    for (const [id, checks] of byHabit) {
      const s = currentOrNextRun(restRuns(checks), today)
      if (s) (s.now ? now : ahead).add(id)
    }
    return { now, ahead }
  }, [today])

  if (!habits || !order) return <SkeletonList />
  const rank = (h: Habit) => (order.now.has(h.id) ? 0 : order.ahead.has(h.id) ? 1 : 2)
  const sorted = [...habits].sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name))
  const nowCount = order.now.size

  return (
    <div>
      <PageHeader
        emoji="🏖"
        title="Vacanze e pause"
        subtitle={
          nowCount > 0
            ? `${nowCount} abitudin${nowCount === 1 ? 'e' : 'i'} in pausa oggi. I giorni di pausa non rompono la serie.`
            : 'Nessuna abitudine in pausa oggi. I giorni di pausa non rompono la serie.'
        }
        back={{ to: '/habits', label: 'Habits' }}
      />
      <div className="space-y-3">
        {sorted.map((h) => (
          <HabitVacationCard key={h.id} habit={h} today={today} open={rank(h) < 2} />
        ))}
      </div>
    </div>
  )
}

function HabitVacationCard({ habit, today, open }: { habit: Habit; today: string; open: boolean }) {
  const runs = useRestRuns(habit.id, today)
  const status = currentOrNextRun(runs, today)
  return (
    <details open={open} className="group rounded-lg border border-slate-200 dark:border-slate-800">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-3 text-sm [&::-webkit-details-marker]:hidden">
        <span aria-hidden className="text-slate-400 transition-transform group-open:rotate-90">
          ›
        </span>
        <span className="font-medium">
          {habit.emoji} {habit.name}
        </span>
        <span
          className={`ml-auto text-xs ${status?.now ? 'font-medium text-(color:--accent-ring)' : 'text-slate-500 dark:text-slate-400'}`}
        >
          {restStatusText(runs, today)}
        </span>
      </summary>
      <div className="space-y-2 px-3 pb-3">
        <HabitPauses habit={habit} today={today} runs={runs} />
        <Link
          to={habitPath(habit.id)}
          state={{ from: VACATIONS_PATH }}
          className="block py-3 text-right text-xs text-slate-500 dark:text-slate-400 underline decoration-dotted"
        >
          Apri abitudine →
        </Link>
      </div>
    </details>
  )
}
