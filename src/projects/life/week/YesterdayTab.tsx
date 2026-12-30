import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../../lib/db'
import { useUndoSnackbar } from '../../../lib/useUndoSnackbar'
import { Snackbar } from '../../../components/Snackbar'
import { HabitsYesterday } from '../../habits/HabitsYesterday'
import { useHabitDays } from '../../habits/useHabitDays'
import { addDays, openYesterday, parseDayKey, summarizeWeek, weekKey } from '../model'
import { DayFocusRow } from './DayFocusSection'
import { MealsTodayRow } from './MealsTodayRow'
import { PlaybookSection } from './PlaybookSection'
import { useSections } from './useSections'

/** How many focus lines of yesterday are still to close: the number on the "Ieri" tab. */
export function useOpenYesterday(today: string): number {
  return (
    useLiveQuery(async () => {
      const [yesterday, now] = await Promise.all([
        db.lifeDayFocus.where('day').equals(addDays(today, -1)).toArray(),
        db.lifeDayFocus.where('day').equals(today).toArray(),
      ])
      return openYesterday(yesterday, now).length
    }, [today]) ?? 0
  )
}

/**
 * Life → Ieri: Oggi for the day before, to close what was left open: focus
 * lines (they stay on yesterday), habits, mini habit, meals. Never older days.
 */
export function YesterdayTab({ today }: { today: string }) {
  const day = addDays(today, -1)
  // On a Monday yesterday belongs to last week: its own plan and entries.
  const week = weekKey(parseDayKey(day))
  const data = useLiveQuery(async () => {
    const [lines, row, entries] = await Promise.all([
      db.lifeDayFocus.where('day').equals(day).sortBy('slot'),
      db.lifeWeeks.get(week),
      db.lifeEntries.where('week').equals(week).toArray(),
    ])
    return { lines, plan: row?.plan, entries }
  }, [day, week])
  const habits = useHabitDays(today)
  const { sections, toggleSection } = useSections(week, false, { answered: 0, questions: 0 })
  const { pending, trigger, confirmUndo } = useUndoSnackbar()
  if (!data) return null
  const { lines, plan, entries } = data
  const playbook = plan ? summarizeWeek(plan, entries).playbook : null

  return (
    <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-6">
      <div>
        <section className="mb-4" aria-label="Focus di ieri">
          <h2 className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-200">🎯 Focus di ieri</h2>
          {lines.length > 0 ? (
            <ul className="space-y-2">
              {lines.map((r) => (
                <DayFocusRow key={`${r.id}:${r.updatedAt}`} item={r} />
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400">Ieri non c’era nessuna riga.</p>
          )}
        </section>
        {plan?.playbook && playbook && (
          <PlaybookSection
            key={day}
            week={week}
            playbook={plan.playbook}
            summary={playbook}
            initialDay={day}
            open={sections.playbook}
            onToggle={() => toggleSection('playbook')}
            readOnly={false}
            trigger={trigger}
          />
        )}
      </div>
      <div>
        {habits && <HabitsYesterday data={habits} today={today} />}
        <div className="mt-4">
          <MealsTodayRow day={day} title="🍽️ Pasti di ieri" />
        </div>
      </div>
      {pending && <Snackbar label={pending.label} onUndo={confirmUndo} />}
    </div>
  )
}
