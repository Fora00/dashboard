import { useState } from 'react'
import type { Habit, HabitVerdict } from '../../../lib/db'
import { setVerdict } from '../../../lib/habitSync'
import { runSafe } from '../../../lib/runSafe'
import { VERDICT_IT, type MonthProposal, type ProposalVerdict } from '../model'
import { dayLabelIt } from '../timeline/timeline'
import { monthVerdict, monthVerdictNote, verdictWaits } from './monthVerdict'

const CHOICES: readonly [HabitVerdict, ProposalVerdict][] = [
  ['up', 'sali'],
  ['stay', 'resta'],
  ['down', 'scendi'],
  ['closed', 'chiudi'],
]

/** The month's draft per habit, with the choice saved on the habit and in its history. */
export function MonthVerdicts({
  month,
  proposals,
  habits,
  today,
  trigger,
}: {
  month: string
  proposals: readonly MonthProposal[]
  /** With their history attached (useHabitDays). */
  habits: readonly Habit[]
  today: string
  trigger: (label: string, undo: () => void | Promise<void>) => void
}) {
  const [busy, setBusy] = useState(false)
  const note = monthVerdictNote(month)
  const save = runSafe(async (habit: Habit, verdict: HabitVerdict | undefined) => {
    setBusy(true)
    try {
      const before = habit.verdict
      await setVerdict(habit.id, verdict, note)
      trigger(`${habit.name}: ${verdict ? 'verdetto salvato' : 'verdetto tolto'}`, () =>
        runSafe(setVerdict, 'Ripristino non riuscito')(habit.id, before, note),
      )
    } finally {
      setBusy(false)
    }
  }, 'Salvataggio non riuscito')

  return (
    <ul className="space-y-3" data-testid="month-verdicts">
      {proposals.map((p) => {
        const habit = habits.find((h) => h.id === p.key)
        const waits = habit ? verdictWaits(habit, today) : null
        const chosen = habit ? monthVerdict(habit, month) : undefined
        return (
          <li key={p.key} className="text-slate-700 dark:text-slate-200">
            <span>
              {p.emoji} {p.name}:{' '}
            </span>
            <span className="font-medium">
              {VERDICT_IT[p.verdict]}
              {p.hint ? ' (indizio)' : ''}
            </span>
            <span className="block text-xs text-slate-500 dark:text-slate-400">{p.why}</span>
            {waits ? (
              <span className="block text-xs text-slate-500 dark:text-slate-400">
                Esperimento in corso: si decide quando finisce, il {dayLabelIt(waits)}.
              </span>
            ) : (
              habit && (
                <div role="group" aria-label={`Verdetto per ${p.name}`} className="mt-1 flex flex-wrap gap-1.5">
                  {CHOICES.map(([value, word]) => (
                    <button
                      key={value}
                      type="button"
                      disabled={busy}
                      aria-pressed={chosen === value}
                      onClick={() => void save(habit, chosen === value ? undefined : value)}
                      className="min-h-10 rounded-lg border border-slate-300 px-2.5 text-xs aria-pressed:border-(color:--accent-ring) aria-pressed:bg-(color:--accent)/15 aria-pressed:font-medium dark:border-slate-700"
                    >
                      {chosen === value ? '✓ ' : ''}
                      {VERDICT_IT[word]}
                    </button>
                  ))}
                </div>
              )
            )}
          </li>
        )
      })}
    </ul>
  )
}
