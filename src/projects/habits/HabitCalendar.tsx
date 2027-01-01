import { useState } from 'react'
import { reasonLabel, STATE_ICON, stateWord } from './habitStates'
import type { Habit, HabitDayState, LifeAutoDayData } from '../../lib/db'
import { Button } from '../../components/Button'
import { setDayLevel } from '../../lib/habitSync'
import { shiftMonth } from '../../lib/dates'
import { runSafe } from '../../lib/runSafe'
import { CHIP_BASE, CHIP_TONE, STATE_CELL, UNVERIFIED_CELL } from './habitStates'
import { HabitLegend } from './HabitLegend'
import { calendarMonth, chipLabel, chipText, chipTone, type CalendarLook } from './habitCalendarData'
import { isProvisionalDay } from './habitAutoDays'
import { formatQty, overUnit } from './habitLevels'
import { useClearUndo } from './useClearUndo'
import { dayLevelOfState } from './habitLevelOptions'
import { isAppLimits, type AppsByWeek } from './habitMeasure'
import { habitStartDay } from './habitStore'
import {
  automaticFrom,
  automaticFromText,
  automaticLine,
  automaticSince,
  handLine,
  isAutomatic,
  isAutomaticOn,
} from './habitAutomatic'

const WEEKDAYS = ['L', 'M', 'M', 'G', 'V', 'S', 'D']
/** The states a day can be set to from the calendar, never a partial one. A
 *  habit to avoid reads "done" as kept and "missed" as a slip. */
const DAY_CHOICES: { state: HabitDayState | null; icon: string }[] = [
  ...(['floor', 'done', 'over', 'skip', 'fail'] as const).map((state) => ({ state, icon: STATE_ICON[state]! })),
  { state: null, icon: '⌫' },
]

const lookClass = (look: CalendarLook) => (look === 'unverified' ? UNVERIFIED_CELL : STATE_CELL[look])

/** What else is known of a day: its reason, taps, Over amount and Notion's sessions. */
export interface DayDetails {
  notes?: ReadonlyMap<string, string> | undefined
  counts?: ReadonlyMap<string, number> | undefined
  amounts?: ReadonlyMap<string, number> | undefined
  autoDays?: ReadonlyMap<string, LifeAutoDayData> | undefined
}

interface Props {
  habit: Habit
  states: ReadonlyMap<string, HabitDayState>
  /** Days with a stored check (habitRoute storedDaysOf). */
  storedDays: ReadonlySet<string>
  slips?: ReadonlyMap<string, number> | undefined
  apps?: AppsByWeek | undefined
  today: string
  details?: DayDetails | undefined
}

/** The month calendar of the habit page: a tap shows the day (state, amount, reason), then its choices set it. Weeks are
 *  Monday-start (Life week keys); a measured habit's rows end with the week's
 *  verdict chip and its unproven "kept" days stay neutral (habitCalendarData.ts). */
export function HabitCalendar({ habit, states, storedDays, slips, apps, today, details = {} }: Props) {
  const [month, setMonth] = useState(today.slice(0, 7))
  const [picked, setPicked] = useState<string | null>(null)
  const { withUndo, undoBar } = useClearUndo()
  const measured = isAppLimits(habit)
  // An automatic habit (habitAutomatic.ts) is read-only here: no brush, the data marks the days.
  const readOnly = isAutomatic(habit)
  // The first automatic day (its switch day, habitVersions.ts): the days before it stay as marked by hand.
  const since = readOnly ? (automaticSince(habit, today) ?? automaticFrom(habit.measure) ?? '') : ''
  const go = (n: number) => {
    setMonth(shiftMonth(month, n))
    setPicked(null)
  }
  const weeks = calendarMonth({ habit, states, storedDays, slips, apps, month, today })

  return (
    <section aria-label="Calendario">
      <div className="mb-2 flex items-center justify-between">
        <Button variant="ghost" onClick={() => go(-1)} aria-label="Mese precedente">
          ‹
        </Button>
        <h3 className="text-sm font-medium">{month}</h3>
        <Button
          variant="ghost"
          onClick={() => go(1)}
          aria-label="Mese successivo"
          disabled={month >= shiftMonth(today.slice(0, 7), 3)}
        >
          ›
        </Button>
      </div>
      {readOnly && (
        <p data-testid="calendar-automatic" className="mb-2 text-xs text-violet-700 dark:text-violet-300">
          🤖 {automaticLine(habit)}: {handLine(habit)}.
          {since > habitStartDay(habit)
            ? ` I giorni prima del ${since.split('-').reverse().join('/')} restano come erano stati segnati.`
            : ''}
        </p>
      )}
      <div className="grid grid-cols-[repeat(7,minmax(0,1fr))_2.75rem] gap-1 text-center text-xs">
        {WEEKDAYS.map((d, i) => (
          <span key={i} className="text-slate-500 dark:text-slate-400">
            {d}
          </span>
        ))}
        <span className="text-slate-500 dark:text-slate-400" title="Risultato della settimana">
          sett.
        </span>
        {weeks.flatMap((w) => [
          ...w.days.map((c, i) => {
            if (c === null) return <span key={`${w.week}:${i}`} />
            const label = stateWord(habit, c.look === 'unverified' || c.cell === 'missed' ? c.look : states.get(c.day))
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
                disabled={c.future}
                aria-pressed={picked === c.day}
                onClick={() => setPicked(picked === c.day ? null : c.day)}
                aria-label={`${c.day}: ${fullLabel}`}
                title={ext ? `${ext} estension${ext === 1 ? 'e' : 'i'}` : undefined}
                className={`relative flex aspect-square w-full max-w-10 items-center justify-center justify-self-center rounded-full ${lookClass(c.look)} ${
                  c.future ? 'text-slate-400' : ''
                } ${picked === c.day ? 'ring-2 ring-(color:--accent-ring)' : c.day === today ? 'ring-2 ring-slate-400' : ''} disabled:cursor-default`}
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
              aria-label={`Settimana del ${w.week}: ${chipLabel(w.chip)}`}
              title={chipLabel(w.chip)}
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
      {picked ? (
        <DayPanel
          habit={habit}
          day={picked}
          look={weeks.flatMap((w) => w.days).find((d) => d?.day === picked)?.look ?? 'empty'}
          stored={storedDays.has(picked)}
          slips={slips?.get(picked)}
          details={details}
          today={today}
          onSet={(state) =>
            void runSafe(
              () => withUndo(habit, picked, () => setDayLevel(habit.id, picked, dayLevelOfState(state))),
              'Salvataggio non riuscito',
            )()
          }
        />
      ) : (
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">Tocca un giorno per vederlo o cambiarlo.</p>
      )}
      {undoBar}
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
      {measured && (
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          <span className={`mr-1 inline-block size-3 rounded-full align-middle ${UNVERIFIED_CELL}`} /> Giorni da
          verificare: mancano i dati. A fine riga: ✓ ok, ≥N ✕ estensioni dimostrate (settimana mancata), ? da
          verificare. Dal {automaticFromText('app-limits')} ogni giorno misurato ha le sue estensioni (il numero sul
          giorno); oggi resta vuoto.
        </p>
      )}
      <HabitLegend />
    </section>
  )
}

/** The tapped day: what it holds in words, then what it can be set to. An automatic day only shows it, except a
 *  session Notion has not sent yet (isProvisionalDay). */
function DayPanel({
  habit,
  day,
  look,
  stored,
  slips = 0,
  details,
  today,
  onSet,
}: {
  habit: Habit
  day: string
  look: CalendarLook
  stored: boolean
  slips?: number | undefined
  details: DayDetails
  today: string
  onSet: (state: HabitDayState | null) => void
}) {
  const automatic = isAutomaticOn(habit, day)
  const provisional = isProvisionalDay(habit, day, details.autoDays, today)
  const count = details.counts?.get(day)
  const amount = details.amounts?.get(day)
  const note = details.notes?.get(day)
  const slipNoun = isAppLimits(habit) ? ['estensione', 'estensioni'] : ['scivolone', 'scivoloni']
  const facts = [
    amount !== undefined
      ? formatQty(amount, overUnit(habit))
      : (habit.perDay ?? 1) > 1 && count
        ? `${count}/${habit.perDay} tocchi`
        : '',
    slips > 0 ? `${slips} ${slips === 1 ? slipNoun[0] : slipNoun[1]}` : '',
    note ? `motivo: ${reasonLabel(note)}` : '',
    provisional && look === 'done' ? 'segnata da te, vale finché arriva Notion' : '',
  ].filter(Boolean)
  const choices = automatic
    ? provisional
      ? DAY_CHOICES.filter((c) => c.state === 'done' || (c.state === null && stored))
      : []
    : DAY_CHOICES.filter((c) => (c.state !== 'over' || habit.direction !== 'avoid') && (c.state !== null || stored))
  return (
    <div
      data-testid="calendar-day"
      className="mt-3 space-y-2 rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-700"
    >
      <p aria-live="polite">
        <span className="font-medium">
          {new Date(`${day}T12:00:00`).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' })}
        </span>
        : {stateWord(habit, look)}
        {facts.length > 0 && <span className="text-slate-500 dark:text-slate-400"> · {facts.join(' · ')}</span>}
      </p>
      {choices.length > 0 && (
        <div role="group" aria-label="Cambia il giorno" className="flex flex-wrap gap-1.5">
          {choices.map((c) => (
            <button
              key={c.icon}
              type="button"
              aria-pressed={c.state !== null && stored && look === c.state}
              onClick={() => onSet(c.state)}
              className="min-h-10 rounded-lg border border-slate-300 px-2.5 text-xs aria-pressed:border-(color:--accent-ring) aria-pressed:bg-(color:--accent)/15 aria-pressed:font-medium dark:border-slate-700"
            >
              {c.icon} {c.state === null ? 'Togli' : stateWord(habit, c.state)}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
