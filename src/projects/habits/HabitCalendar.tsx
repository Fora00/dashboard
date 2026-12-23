import { useState } from 'react'
import { STATE_ICON } from './habitStates'
import type { Habit, HabitDayState } from '../../lib/db'
import { Button } from '../../components/Button'
import { setDayLevel } from '../../lib/habitSync'
import { shiftMonth } from '../../lib/dates'
import { runSafe } from '../../lib/runSafe'
import { CHIP_BASE, CHIP_TONE, STATE_CELL, UNVERIFIED_CELL } from './habitStates'
import { HabitLegend } from './HabitLegend'
import { calendarMonth, chipLabel, chipText, chipTone, type CalendarLook } from './habitCalendarData'
import { dayLevelOfState } from './habitLevelOptions'
import { isMeasured, type AppsByWeek } from './habitMeasure'
import { habitStartDay } from './habitStore'
import { automaticFrom, automaticFromText, automaticLine, automaticSince, isAutomatic } from './habitAutomatic'

const WEEKDAYS = ['L', 'M', 'M', 'G', 'V', 'S', 'D']
/** The states a day can be set to from the calendar, never a partial one. A
 *  habit to avoid reads "done" as kept and "missed" as a slip. */
const DAY_CHOICES: { state: HabitDayState | null; icon: string; label: string; avoidLabel?: string }[] = [
  { state: 'floor', icon: STATE_ICON.floor!, label: 'Minimo', avoidLabel: 'Nel limite' },
  { state: 'done', icon: STATE_ICON.done!, label: 'Pieno', avoidLabel: 'Tenuto' },
  { state: 'over', icon: STATE_ICON.over!, label: 'Over' },
  { state: 'skip', icon: STATE_ICON.skip!, label: 'Riposo' },
  { state: 'fail', icon: STATE_ICON.fail!, label: 'Mancato', avoidLabel: 'Scivolone' },
  { state: null, icon: '⌫', label: 'Togli' },
]

const DAY_LABEL: Record<HabitDayState | 'empty', string> = {
  done: 'fatto',
  floor: 'minimo',
  over: 'over',
  skip: 'riposo',
  fail: 'mancato',
  empty: 'vuoto',
}

const lookClass = (look: CalendarLook) => (look === 'unverified' ? UNVERIFIED_CELL : STATE_CELL[look])

interface Props {
  habit: Habit
  states: ReadonlyMap<string, HabitDayState>
  /** Days with a stored check (habitRoute storedDaysOf). */
  storedDays: ReadonlySet<string>
  slips?: ReadonlyMap<string, number> | undefined
  apps?: AppsByWeek | undefined
  today: string
}

/** The month calendar of the habit page: a brush, one tap per day. Weeks are
 *  Monday-start (Life week keys); a measured habit's rows end with the week's
 *  verdict chip and its unproven "kept" days stay neutral (habitCalendarData.ts). */
export function HabitCalendar({ habit, states, storedDays, slips, apps, today }: Props) {
  const [month, setMonth] = useState(today.slice(0, 7))
  // The brush: one click on a day applies it (the same state again clears the day).
  const [brush, setBrush] = useState<HabitDayState | null>(habit.direction === 'avoid' ? 'fail' : 'done')
  const measured = isMeasured(habit)
  // An automatic habit (habitAutomatic.ts) is read-only here: no brush, the data marks the days.
  const readOnly = isAutomatic(habit)
  // The first automatic day (its switch day, habitVersions.ts): the days before it stay as marked by hand.
  const since = readOnly ? (automaticSince(habit, today) ?? automaticFrom(habit.measure) ?? '') : ''
  const weeks = calendarMonth({ habit, states, storedDays, slips, apps, month, today })

  return (
    <section aria-label="Calendario">
      <div className="mb-2 flex items-center justify-between">
        <Button variant="ghost" onClick={() => setMonth(shiftMonth(month, -1))} aria-label="Mese precedente">
          ‹
        </Button>
        <h3 className="text-sm font-medium">{month}</h3>
        <Button
          variant="ghost"
          onClick={() => setMonth(shiftMonth(month, 1))}
          aria-label="Mese successivo"
          disabled={month >= shiftMonth(today.slice(0, 7), 3)}
        >
          ›
        </Button>
      </div>
      {readOnly && (
        <p data-testid="calendar-automatic" className="mb-2 text-xs text-violet-700 dark:text-violet-300">
          🤖 {automaticLine(habit)}: niente spunte a mano.
          {since > habitStartDay(habit)
            ? ` I giorni prima del ${since.split('-').reverse().join('/')} restano come erano stati segnati.`
            : ''}
        </p>
      )}
      <div role="radiogroup" aria-label="Stato da applicare" hidden={readOnly} className="mb-2 flex flex-wrap gap-1.5">
        {DAY_CHOICES.filter((c) => c.state !== 'over' || habit.direction !== 'avoid').map((c) => (
          <button
            key={c.label}
            type="button"
            role="radio"
            aria-checked={brush === c.state}
            onClick={() => setBrush(c.state)}
            className={`min-h-10 rounded-lg border px-2.5 text-xs ${
              brush === c.state
                ? 'border-(color:--accent-ring) bg-(color:--accent)/15 font-medium'
                : 'border-slate-300 dark:border-slate-700'
            }`}
          >
            {c.icon} {habit.direction === 'avoid' && c.avoidLabel ? c.avoidLabel : c.label}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-[repeat(7,minmax(0,1fr))_2.75rem] gap-1 text-center text-xs">
        {WEEKDAYS.map((d, i) => (
          <span key={i} className="text-slate-500">
            {d}
          </span>
        ))}
        <span className="text-slate-500" title="Risultato della settimana">
          sett.
        </span>
        {weeks.flatMap((w) => [
          ...w.days.map((c, i) => {
            if (c === null) return <span key={`${w.week}:${i}`} />
            const label =
              c.look === 'unverified'
                ? 'da verificare'
                : c.cell === 'missed'
                  ? 'mancato, non segnato'
                  : DAY_LABEL[states.get(c.day) ?? 'empty']
            // App limits from their automatic start: the day's extensions, measured ("11 estensioni").
            const ext =
              readOnly && habit.measure === 'app-limits' && c.day >= (automaticFrom('app-limits') ?? '9999')
                ? slips?.get(c.day)
                : undefined
            const fullLabel = ext ? `${label}, ${ext} estension${ext === 1 ? 'e' : 'i'}` : label
            return (
              <button
                key={c.day}
                type="button"
                disabled={c.future || readOnly}
                onClick={() => {
                  if (readOnly) return
                  const current = states.get(c.day)
                  void runSafe(setDayLevel, 'Salvataggio non riuscito')(
                    habit.id,
                    c.day,
                    brush === null || (current === brush && storedDays.has(c.day)) ? null : dayLevelOfState(brush),
                  )
                }}
                aria-label={`${c.day}: ${fullLabel}`}
                title={ext ? `${ext} estension${ext === 1 ? 'e' : 'i'}` : undefined}
                className={`relative flex aspect-square w-full max-w-10 items-center justify-center justify-self-center rounded-full ${lookClass(c.look)} ${
                  c.future ? 'text-slate-400' : ''
                } ${c.day === today ? 'ring-2 ring-slate-400' : ''} disabled:cursor-default`}
              >
                {Number(c.day.slice(8))}
                {ext ? (
                  <span
                    aria-hidden
                    data-testid="calendar-extensions"
                    className="absolute -right-1 -bottom-1 rounded-full bg-rose-500 px-1 text-[9px] leading-tight font-semibold text-white"
                  >
                    {ext}
                  </span>
                ) : null}
                {(c.look === 'floor' || c.look === 'done' || c.look === 'over') && (
                  <span aria-hidden className="absolute -top-1 -right-1 text-[10px] leading-none">
                    {STATE_ICON[c.look]}
                  </span>
                )}
              </button>
            )
          }),
          w.chip ? (
            <span
              key={`${w.week}:chip`}
              role="img"
              aria-label={`Settimana del ${w.week}: ${chipLabel(w.chip, habit.measure === 'money')}`}
              title={chipLabel(w.chip, habit.measure === 'money')}
              data-testid="week-chip"
              className={`${CHIP_BASE} ${CHIP_TONE[chipTone(w.chip)]}`}
            >
              {chipText(w.chip)}
            </span>
          ) : (
            <span key={`${w.week}:chip`} />
          ),
        ])}
      </div>
      {!readOnly && (
        <p className="mt-2 text-xs text-slate-500">
          Un tocco su un giorno applica lo stato scelto; lo stesso stato di nuovo lo toglie.
        </p>
      )}
      {!measured && (
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          A fine riga il risultato della settimana:{' '}
          {habit.direction !== 'avoid'
            ? 'fatte / obiettivo'
            : habit.graceScope === 'day' && (habit.grace ?? 0) > 0
              ? 'giorni oltre il limite giornaliero'
              : 'sgarri / tollerati'}{' '}
          (verde rispettata, rosso mancata, ambra in corso). Mesi precedenti con ‹.
        </p>
      )}
      {measured && habit.measure === 'money' && (
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          <span className={`mr-1 inline-block size-3 rounded-full align-middle ${UNVERIFIED_CELL}`} /> Giorni non
          spuntati: da verificare finché Soldi non ha un import recente. A fine riga: ✓ spese entro la quota, ✕
          categoria oltre la quota (settimana mancata), ? da verificare.
        </p>
      )}
      {measured && habit.measure !== 'money' && (
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          <span className={`mr-1 inline-block size-3 rounded-full align-middle ${UNVERIFIED_CELL}`} /> Giorni non
          spuntati: da verificare finché la settimana non ha le “App più usate” della domenica. A fine riga: ✓ ok, ≥N ✕
          estensioni dimostrate (settimana mancata), ? da verificare. Dal {automaticFromText('app-limits')} ogni giorno
          misurato ha le sue estensioni (il numero sul giorno); oggi e i giorni senza dati restano vuoti.
        </p>
      )}
      <HabitLegend />
    </section>
  )
}
