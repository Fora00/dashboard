import { HabitsPanel } from '../../habits/HabitsPanel'
import { useHabitDays } from '../../habits/useHabitDays'
import { useToday } from '../../../lib/useToday'
import { CollapsibleSection } from '../../../components/CollapsibleSection'
import { ProjectLink } from '../../../components/ProjectLink'

/** Life → Oggi: today's habits, the Habits page's even tiles. Every other view is on that page. */
export function HabitsTodayCard() {
  const today = useToday()
  const data = useHabitDays(today)
  if (!data || data.active.length === 0) return null

  return (
    <section aria-label="Abitudini">
      <div className="mb-1 flex min-h-10 items-center justify-between gap-3">
        <h2 className="text-sm font-medium text-slate-700 dark:text-slate-200">
          ✅ Abitudini{' '}
          <span className="font-normal text-slate-500 dark:text-slate-400">
            {data.doneToday}/{data.active.length}
          </span>
        </h2>
        <ProjectLink id="habits">Habits</ProjectLink>
      </div>
      <HabitsPanel data={data} today={today} view="today" compact />
    </section>
  )
}

/** Life → Settimana: the Habits page's week recap. */
export function HabitsWeekSection({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  const today = useToday()
  const data = useHabitDays(today)
  if (!data || data.active.length === 0) return null

  return (
    <CollapsibleSection
      title="✅ Abitudini"
      summary={`oggi ${data.doneToday}/${data.active.length}`}
      open={open}
      onToggle={onToggle}
      readOnly={false}
    >
      <HabitsPanel data={data} today={today} view="week" compact />
    </CollapsibleSection>
  )
}
