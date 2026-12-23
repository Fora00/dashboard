import { useMemo } from 'react'
import type { LifeEntry, LifePlan } from '../../../lib/db'
import { useUndoSnackbar } from '../../../lib/useUndoSnackbar'
import { Snackbar } from '../../../components/Snackbar'
import { summarizeWeek } from '../model'
import { BudgetRow } from './BudgetRow'
import { DayFocusSection } from './DayFocusSection'
import { HabitsTodayCard } from './HabitsLiveSection'
import { PlaybookSection } from './PlaybookSection'
import { useSections } from './useSections'

/** Life → Oggi: the day's focus, the habits, the week's mini habit and the budget line. Works without a week plan. */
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
      <DayFocusSection day={today} className="mb-4" />
      <div>
        <HabitsTodayCard />
        <div className="mt-4">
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
          <BudgetRow />
        </div>
      </div>
      {pending && <Snackbar label={pending.label} onUndo={confirmUndo} />}
    </div>
  )
}
