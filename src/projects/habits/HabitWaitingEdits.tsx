import type { Habit } from '../../lib/db'
import { Button } from '../../components/Button'
import { applyWaitingEdits } from '../../lib/habitSync'
import { runSafe } from '../../lib/runSafe'
import { waitingEdits } from './habitWaiting'

/** "lunedì 4" */
const dayText = (day: string) =>
  new Date(`${day}T12:00`).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric' }).replace(',', '')

/** Hand edits saved while a change was waiting, still out of sight: what they are, and the way to use them now. */
export function HabitWaitingEdits({ habit, today }: { habit: Habit; today: string }) {
  const waiting = waitingEdits(habit, today)
  if (!waiting) return null
  return (
    <div
      role="note"
      data-testid="habit-waiting-edits"
      className="space-y-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
    >
      <p className="font-medium">Modifiche salvate, valgono da {dayText(waiting.day)}.</p>
      {waiting.lines.length > 0 && (
        <>
          <ul className="space-y-0.5">
            {waiting.lines.map((l) => (
              <li key={l} className="break-words">
                {l}
              </li>
            ))}
          </ul>
          <Button onClick={() => void runSafe(applyWaitingEdits, 'Salvataggio non riuscito')(habit.id)}>
            Fai valere da oggi
          </Button>
        </>
      )}
    </div>
  )
}
