import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { confirm } from '../../lib/confirm'
import { formatDate } from '../../lib/dates'
import { DATE, SELECT } from '../../components/field'
import { db, type Habit } from '../../lib/db'
import { Button } from '../../components/Button'
import { daysInRange, MAX_REST_RANGE, setRestRange } from '../../lib/habitSync'
import { runSafe } from '../../lib/runSafe'
import { shiftDayKey } from './habitStats'
import { reasonLabel, REST_REASONS } from './habitStates'
import { isAutomatic } from './habitAutomatic'
import { VACATIONS_PATH } from './habitRoute'
import { currentOrNextRun, restRuns, type RestRun } from './habitRestRuns'

/** How far back the list keeps finished pauses. */
const PAST_DAYS = 30

const short = (day: string) => formatDate(day, { day: 'numeric', month: 'short' })

/** The habit's pauses (rest days in a row, same reason, 2+): the last 30 days and ahead. */
export function useRestRuns(habitId: string, today: string): RestRun[] {
  return (
    useLiveQuery(
      async () =>
        restRuns(
          await db.habitChecks
            .where('[habitId+day]')
            .between([habitId, shiftDayKey(today, -PAST_DAYS - MAX_REST_RANGE)], [habitId, '9999-12-31'], true, true)
            .toArray(),
        ).filter((r) => r.to >= shiftDayKey(today, -PAST_DAYS)),
      [habitId, today],
    ) ?? []
  )
}

/** One line for a habit's pause state: in pause until X, next from X, or none. */
export function restStatusText(runs: readonly RestRun[], today: string): string {
  const status = currentOrNextRun(runs, today)
  if (!status) return 'nessuna pausa'
  return status.now
    ? `in pausa fino al ${short(status.run.to)}`
    : `pausa dal ${short(status.run.from)} al ${short(status.run.to)}`
}

/** Vacation or pause (quick sheet and full habit page; automatic habits too). Closed, the
 *  summary says the state; open: the pauses with Modifica / Togli, "+ Nuova pausa", and a
 *  link to every habit's pauses (/habits/vacanze). */
export function HabitRestRanges({ habit, today }: { habit: Habit; today: string }) {
  const runs = useRestRuns(habit.id, today)
  return (
    <details className="group rounded-lg border border-slate-200 dark:border-slate-800">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-3 text-sm [&::-webkit-details-marker]:hidden">
        <span aria-hidden className="text-slate-400 transition-transform group-open:rotate-90">
          ›
        </span>
        <span className="font-medium">🏖 Vacanza o pausa</span>
        <span className="ml-auto text-xs text-slate-500 dark:text-slate-400">{restStatusText(runs, today)}</span>
      </summary>
      <div className="space-y-2 px-3 pb-3">
        <HabitPauses habit={habit} today={today} runs={runs} />
        <Link
          to={VACATIONS_PATH}
          className="block py-2 text-center text-sm text-slate-500 dark:text-slate-400 underline decoration-dotted"
        >
          Tutte le abitudini in pausa →
        </Link>
      </div>
    </details>
  )
}

/** A habit's pauses, each with Modifica / Togli, and "+ Nuova pausa" (the form opens in place). */
export function HabitPauses({ habit, today, runs }: { habit: Habit; today: string; runs: readonly RestRun[] }) {
  // null = form closed; 'new' = a new pause; a run = editing that pause.
  const [editing, setEditing] = useState<RestRun | 'new' | null>(null)

  async function remove(run: RestRun) {
    if (
      !(await confirm({
        title: 'Togliere questa pausa?',
        body: `${habit.emoji} ${habit.name}: dal ${short(run.from)} al ${short(run.to)} i giorni tornano vuoti${isAutomatic(habit) ? ' (un’abitudine automatica torna a segnarsi dai dati)' : ''}.`,
        confirmLabel: 'Togli',
      }))
    )
      return
    void runSafe(setRestRange, 'Salvataggio non riuscito')(habit.id, run.from, run.to, null)
  }

  return (
    <div className="space-y-2">
      {runs.length > 0 && (
        <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
          {runs.map((r) => (
            <li key={r.from} className="flex items-center gap-2 px-3 py-1.5 text-sm">
              <div className="min-w-0 flex-1">
                <div>
                  {reasonLabel(r.reason)}
                  {r.from <= today && today <= r.to && (
                    <span className="ml-1.5 rounded bg-(color:--accent)/15 px-1.5 text-xs">ora</span>
                  )}
                  {r.to < today && <span className="ml-1.5 text-xs text-slate-500 dark:text-slate-400">finita</span>}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {short(r.from)} → {short(r.to)} · {r.days} giorni
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditing(r)}
                className="min-h-10 rounded-lg px-2 text-sm text-(color:--accent-ring)"
              >
                Modifica
              </button>
              <button
                type="button"
                onClick={() => void remove(r)}
                className="min-h-10 rounded-lg px-2 text-sm text-red-700 dark:text-red-300"
              >
                Togli
              </button>
            </li>
          ))}
        </ul>
      )}
      {editing === null ? (
        <Button type="button" variant="ghost" className="w-full" onClick={() => setEditing('new')}>
          + Nuova pausa
        </Button>
      ) : (
        <RestRangeForm
          key={editing === 'new' ? 'new' : editing.from}
          habit={habit}
          today={today}
          run={editing === 'new' ? null : editing}
          onDone={() => setEditing(null)}
        />
      )}
    </div>
  )
}

/** New pause, or edit one: from, to, reason. Saving an edit clears the old days first. */
function RestRangeForm({
  habit,
  today,
  run,
  onDone,
}: {
  habit: Habit
  today: string
  run: RestRun | null
  onDone: () => void
}) {
  const [from, setFrom] = useState(run?.from ?? today)
  const [to, setTo] = useState(run?.to ?? shiftDayKey(today, 6))
  const [reason, setReason] = useState<string>(run?.reason || 'vacation')
  const days = from && to ? daysInRange(from, to) : []
  const tooLong = from && to && days.length > MAX_REST_RANGE
  const valid = days.length > 0 && !tooLong

  async function save() {
    if (!valid) return
    // Only stored checks count: a habit to avoid shows a derived "kept" on days with nothing saved.
    const stored = await db.habitChecks
      .where('[habitId+day]')
      .between([habit.id, days[0]!], [habit.id, days[days.length - 1]!], true, true)
      .filter((c) => c.status !== 'skip')
      .count()
    if (
      stored > 0 &&
      !(await confirm({
        title: 'Anche questi giorni a riposo?',
        body: `${stored} giorn${stored === 1 ? 'o' : 'i'} nel periodo hanno già uno stato: diventano riposo.`,
        confirmLabel: 'Metti a riposo',
      }))
    )
      return
    let ok = false
    await runSafe(async () => {
      if (run) await setRestRange(habit.id, run.from, run.to, null)
      await setRestRange(habit.id, from, to, reason)
      ok = true
    }, 'Salvataggio non riuscito')()
    if (ok) onDone()
  }

  return (
    <div className="space-y-2 rounded-lg border border-slate-200 p-3 dark:border-slate-800">
      <p className="text-sm font-medium">{run ? 'Modifica pausa' : 'Nuova pausa'}</p>
      <div className="grid grid-cols-2 gap-2">
        <label className="text-xs text-slate-500 dark:text-slate-400">
          Dal
          <input type="date" className={DATE} value={from} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label className="text-xs text-slate-500 dark:text-slate-400">
          Al
          <input type="date" className={DATE} value={to} onChange={(e) => setTo(e.target.value)} />
        </label>
      </div>
      <label className="block text-xs text-slate-500 dark:text-slate-400">
        Motivo
        <select className={SELECT} value={reason} onChange={(e) => setReason(e.target.value)}>
          {REST_REASONS.map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </select>
      </label>
      {tooLong && (
        <p className="text-xs text-red-700 dark:text-red-300">Al massimo {MAX_REST_RANGE} giorni alla volta.</p>
      )}
      <div className="flex gap-2">
        <Button type="button" variant="ghost" className="flex-1" onClick={onDone}>
          Annulla
        </Button>
        <Button type="button" className="flex-1" disabled={!valid} onClick={() => void save()}>
          {valid ? `Salva · ${days.length} giorn${days.length === 1 ? 'o' : 'i'}` : 'Salva'}
        </Button>
      </div>
    </div>
  )
}
