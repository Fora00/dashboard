import type { LifeEngineKey, LifeEntry, LifeWeek } from '../../../lib/db'
import { Button } from '../../../components/Button'
import { attentionLabel, attentionLine, summarizeWeek, weekEngines } from '../model'
import { FocusSection } from '../week/FocusSection'
import { PlaybookSection } from '../week/PlaybookSection'
import { SundaySection } from '../week/SundaySection'

const noop = () => {}

/**
 * The expanded week of the timeline, read-only: the plan (engines, focus,
 * rules), the notes (lens note, Sunday answers, check-in notes) and the
 * playbook. Reuses the week page's sections in their read-only form.
 */
export function WeekDetail({
  row,
  entries,
  lead,
  onOpenWeek,
}: {
  row: LifeWeek | null
  entries: readonly LifeEntry[]
  lead: LifeEngineKey | null
  onOpenWeek: () => void
}) {
  if (!row) {
    return <p className="px-1 py-2 text-sm text-slate-500 dark:text-slate-400">Nessun piano per questa settimana.</p>
  }
  const { plan, week } = row
  const summary = summarizeWeek(plan, entries)
  const engines = weekEngines(row)
  const line = attentionLine(plan, lead)
  const checkinNotes = summary.checkins.filter((c) => c.note)
  const tasksSent = plan.tasks.filter((t) => summary.sentTaskIds.has(t.id)).length

  return (
    <div className="space-y-1 px-1 pt-3" data-testid={`timeline-detail-${week}`}>
      {line && <p className="mb-3 text-xs text-slate-600 dark:text-slate-300">{line}</p>}
      {engines?.lens && engines.lensNote && (
        <p className="mb-4 text-sm text-slate-700 dark:text-slate-200">
          Lente: <span className="font-medium">{attentionLabel(engines.lens)}</span>
          <span className="text-slate-500 dark:text-slate-400"> — {engines.lensNote}</span>
        </p>
      )}
      {plan.focus.length > 0 && (
        <FocusSection
          week={week}
          focus={plan.focus}
          focusDone={summary.focusDone}
          focusCancelled={summary.focusCancelled}
          focusTotal={summary.focusTotal}
          open
          onToggle={noop}
          readOnly
        />
      )}
      {plan.rules.length > 0 && (
        <section className="mb-6">
          <h2 className="mb-2 text-sm font-medium text-slate-500 dark:text-slate-400">Regole</h2>
          <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700 dark:text-slate-200">
            {plan.rules.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        </section>
      )}
      {plan.playbook && summary.playbook && (
        <PlaybookSection
          week={week}
          playbook={plan.playbook}
          summary={summary.playbook}
          open
          onToggle={noop}
          readOnly
          trigger={noop}
        />
      )}
      {plan.sundayCheck.length > 0 && (
        <SundaySection
          week={week}
          plan={plan}
          summary={summary}
          tasksSent={tasksSent}
          open
          onToggle={noop}
          readOnly
          editable={false}
        />
      )}
      {checkinNotes.length > 0 && (
        <section className="mb-6">
          <h2 className="mb-2 text-sm font-medium text-slate-500 dark:text-slate-400">Note dei check-in</h2>
          <ul className="space-y-1 text-sm text-slate-700 dark:text-slate-200">
            {checkinNotes.map((c) => (
              <li key={c.checkin.id}>
                <span className="text-slate-500 dark:text-slate-400">{c.checkin.label}:</span> {c.note}
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="pb-2">
        <Button variant="ghost" onClick={onOpenWeek}>
          Apri la settimana intera
        </Button>
      </div>
    </div>
  )
}
