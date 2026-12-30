import { useMemo } from 'react'
import type { LifeEntry, LifePlan } from '../../../lib/db'
import { useUndoSnackbar } from '../../../lib/useUndoSnackbar'
import { Snackbar } from '../../../components/Snackbar'
import { summarizeWeek } from '../model'
import { DayFocusSection } from './DayFocusSection'
import { GoingTodayRow } from './GoingTodayRow'
import { HabitsTodayCard } from './HabitsLiveSection'
import { MealsTodayRow } from './MealsTodayRow'
import { PlaybookSection } from './PlaybookSection'
import { useSections } from './useSections'
import { YesterdaySection } from './YesterdaySection'

/** Life → Oggi: the day's focus with the week's mini habit under it, the habits and today's meals. Works without a week plan. */
export function TodayTab({
  today,
  week,
  plan,
  entries,
}: {
  today: string
  week: string
  plan: LifePlan | null
  entries: LifeEntry[]
}) {
  const playbook = useMemo(() => (plan ? summarizeWeek(plan, entries).playbook : null), [plan, entries])
  const { sections, toggleSection } = useSections(week, false, { answered: 0, questions: 0 })
  const { pending, trigger, confirmUndo } = useUndoSnackbar()
  return (
    <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-6">
      <div>
        <DayFocusSection day={today} className="mb-4" />
        <GoingTodayRow day={today} />
        <YesterdaySection today={today} />
        {plan?.playbook && playbook && (
          <PlaybookSection
            week={week}
            playbook={plan.playbook}
            summary={playbook}
            open={sections.playbook}
            onToggle={() => toggleSection('playbook')}
            readOnly={false}
            trigger={trigger}
          />
        )}
      </div>
      <div>
        <HabitsTodayCard />
        <div className="mt-4">
          <MealsTodayRow day={today} />
        </div>
      </div>
      {pending && <Snackbar label={pending.label} onUndo={confirmUndo} />}
    </div>
  )
}
