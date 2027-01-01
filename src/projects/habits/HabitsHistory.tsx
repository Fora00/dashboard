import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { PageHeader } from '../../components/PageHeader'
import { SkeletonList } from '../../components/Skeleton'
import { useToday } from '../../lib/useToday'
import { HabitLogBody, HabitLogSince } from './HabitHistory'
import { habitPath, HISTORY_PATH } from './habitRoute'
import { habitsLog, versionDate } from './habitVersions'
import { readHabits } from './readHabitChecks'

/** `/habits/storico`: the "Storico" of every habit together (archived ones too), newest first, one row per
 *  save under its day, each linking to its habit. Never the check-offs. Dexie only. */
export function HabitsHistory() {
  const today = useToday()
  const habits = useLiveQuery(() => readHabits(today), [today])
  if (!habits) return <SkeletonList />
  const { days, partial } = habitsLog(habits)

  return (
    <div>
      <PageHeader
        emoji="🕘"
        title="Storico"
        subtitle="Tutte le modifiche alle abitudini, dalla più recente. Le spunte dei giorni non ci sono."
        back={{ to: '/habits', label: 'Habits' }}
      />
      {days.length === 0 && (
        <p className="text-sm text-slate-500 dark:text-slate-400">Nessuna abitudine, nessuna modifica.</p>
      )}
      <div className="space-y-5">
        {days.map(({ day, rows }) => (
          <section key={day} aria-label={versionDate(day)} className="space-y-2">
            <h2 className="text-sm font-medium text-slate-500 tabular-nums dark:text-slate-400">
              <time dateTime={day}>{versionDate(day)}</time>
            </h2>
            <ol className="divide-y divide-slate-200 rounded-lg border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
              {rows.map(({ habit, entry }) => (
                <li key={entry.id} data-testid="habits-history-row">
                  <Link
                    to={habitPath(habit.id)}
                    state={{ from: HISTORY_PATH }}
                    className="flex min-h-11 items-center gap-2 px-3 py-2.5 text-sm"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <HabitLogBody
                        entry={entry}
                        head={
                          <span className="font-medium">
                            {habit.emoji} {habit.name}
                          </span>
                        }
                      />
                    </div>
                    <span aria-hidden className="text-slate-400">
                      ›
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
      {partial && (
        <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
          <HabitLogSince />
        </p>
      )}
    </div>
  )
}
