import { HabitsPanel } from '../../habits/HabitsPanel'
import { useHabitView } from '../../habits/habitViews'
import { useHabitDays } from '../../habits/useHabitDays'
import { useToday } from '../../../lib/useToday'
import { CollapsibleSection } from '../../../components/CollapsibleSection'

interface Props {
  open: boolean
  onToggle: () => void
  readOnly: boolean
}

/** The Habits project inside Life: the Habits page's panel with every view
 *  as a tab, its tab remembered apart. */
export function HabitsLiveSection({ open, onToggle, readOnly }: Props) {
  const today = useToday()
  const data = useHabitDays(today)
  const [view, setView] = useHabitView('life:habits-view')
  if (!data || data.active.length === 0) return null

  return (
    <CollapsibleSection
      title="Abitudini"
      summary={`Abitudini · oggi ${data.doneToday}/${data.active.length}`}
      open={open}
      onToggle={onToggle}
      readOnly={readOnly}
    >
      <HabitsPanel data={data} today={today} view={view} onView={setView} />
    </CollapsibleSection>
  )
}
