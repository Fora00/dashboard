import type { Habit, HabitDayState } from '../../lib/db'
import { SectionTitle } from '../../components/SectionTitle'
import { Stat } from '../../components/Stat'
import type { WeekVerdict } from './habitJudge'
import { habitStats } from './habitStats'
import { daysCountText } from './habitLevels'
import { progressSplit } from './habitProgressSplit'
import { HabitProgress } from './HabitProgress'
import { HabitCalendar, type DayDetails } from './HabitCalendar'
import { chipLabel, chipText, weekChip } from './habitCalendarData'
import { isAppLimits, type AppsByWeek } from './habitMeasure'
import { measuredOverview, type SummaryInput } from './habitSummary'

const WEEK_WORD: Record<WeekVerdict, string> = {
  hit: 'rispettata',
  minimo: 'tenuta al minimo',
  miss: 'mancata',
  progress: 'in corso',
  unverified: 'da verificare',
  none: 'niente da fare',
}

interface Props {
  habit: Habit
  states: ReadonlyMap<string, HabitDayState>
  /** Days with a stored check (habitRoute storedDaysOf). */
  storedDays: ReadonlySet<string>
  slips?: ReadonlyMap<string, number> | undefined
  apps?: AppsByWeek | undefined
  /** What a tapped day of the calendar shows. */
  day?: DayDetails
  /** Lifetime wins of this habit (habitDaysData.ts winsOn). */
  wins: number
  today: string
}

/** The habit's overview block, the same in the quick sheet and on the page:
 *  the numbers, the last weeks' bars and the month calendar. A measured habit
 *  shows its measured weeks instead of tick-only numbers (habitSummary.ts). */
export function HabitOverview(props: Props) {
  const { habit, states, storedDays, slips, apps, today, day } = props
  return (
    <div className="space-y-6">
      {isAppLimits(habit) ? (
        <MeasuredNumbers habit={habit} states={states} slips={slips} apps={apps} today={today} />
      ) : (
        <PlainNumbers {...props} />
      )}
      <HabitCalendar
        habit={habit}
        states={states}
        storedDays={storedDays}
        slips={slips}
        apps={apps}
        today={today}
        details={day}
      />
    </div>
  )
}

function PlainNumbers({ habit, states, wins, today }: Props) {
  const s = habitStats(habit, states, today)
  const unit = s.streakUnit === 'weeks' ? ' sett.' : ' gg'
  const split = progressSplit(s)
  return (
    <>
      <section aria-label="Numeri" className="grid grid-cols-2 gap-2 text-center sm:grid-cols-3">
        <Stat label="vittorie per sempre" value={String(wins)} sub="non calano mai" />
        <Stat label="giorni fatti" value={String(s.doneTotal)} />
        <Stat label="questa settimana" value={`${daysCountText(s.week.done)}/${s.week.expected || s.target}`} />
        <Stat label="serie attuale" value={`${s.streak}${unit}`} />
        <Stat label="serie più lunga" value={`${s.bestStreak}${unit}`} />
        <Stat label="ripartenze" value={String(s.returns)} sub="dopo un mancato" />
        {s.cycle && <Stat label="giorno del ciclo" value={`${s.cycle.day}/${s.cycle.length}`} />}
      </section>

      {split && <HabitProgress split={split} />}

      {s.lastWeeks.length > 0 && (
        <section aria-label="Settimane">
          <SectionTitle as="h3">Ultime settimane (obiettivo {s.target}/sett.)</SectionTitle>
          <div className="flex items-end gap-1.5">
            {[...s.lastWeeks, s.week].map((w) => (
              <div
                key={w.start}
                className="flex flex-1 flex-col items-center gap-1"
                role="img"
                aria-label={`Settimana del ${w.start}: ${daysCountText(w.done)} su ${w.expected}, ${WEEK_WORD[w.status]}`}
                title={`${w.start}: ${daysCountText(w.done)}/${w.expected}${w.status === 'unverified' ? ' · da verificare' : w.atMinimo ? ' · tenuta al minimo' : ''}`}
              >
                <div className="flex h-14 w-full items-end rounded bg-slate-100 dark:bg-slate-800">
                  <div
                    className={`w-full rounded ${w.status === 'unverified' ? 'bg-slate-300 dark:bg-slate-600' : w.atMinimo ? 'bg-lime-400' : w.hit ? 'bg-emerald-400' : 'bg-amber-400'}`}
                    style={{ height: `${Math.min(100, (w.done / Math.max(1, s.target)) * 100)}%` }}
                  />
                </div>
                <span className="text-[10px] text-slate-500 dark:text-slate-400">{w.start.slice(8)}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  )
}

/** A measured habit: weeks judged on the Sunday apps answer. No day streak,
 *  no lifetime wins, no "came back": those count ticks alone. */
function MeasuredNumbers(input: SummaryInput) {
  const o = measuredOverview(input)
  const cycle = habitStats(input.habit, input.states, input.today).cycle
  const chip = weekChip(o.current)
  return (
    <>
      <section aria-label="Numeri" className="grid grid-cols-2 gap-2 text-center sm:grid-cols-3">
        <Stat
          label="sett. rispettate"
          value={`${o.hitWeeks}/${o.verifiedWeeks}`}
          sub={`delle verificate, ultime ${o.weeks.length}`}
        />
        <Stat label="da verificare" value={String(o.unverifiedWeeks)} sub="senza dati" />
        <Stat label="questa settimana" value={chip ? chipText(chip) : '—'} sub="dai minuti misurati" />
        <Stat label="estensioni dimostrate" value={`≥${o.verified}`} sub={`spuntate ${o.manual}`} />
        {cycle && <Stat label="giorno del ciclo" value={`${cycle.day}/${cycle.length}`} />}
      </section>

      {o.weeks.length > 0 && (
        <section aria-label="Settimane">
          <SectionTitle as="h3">Ultime settimane (verificate dai dati)</SectionTitle>
          <div className="flex items-end gap-1.5">
            {o.weeks.map((w) => {
              const c = weekChip(w)
              return (
                <div
                  key={w.week}
                  className="flex flex-1 flex-col items-center gap-1"
                  role="img"
                  aria-label={c ? `${w.week}. ${chipLabel(c)}` : w.week}
                  title={`${w.week}: ${c ? chipText(c) : ''}`}
                >
                  <div
                    className={`flex h-14 w-full items-center justify-center rounded text-xs font-medium ${
                      w.hit === null
                        ? 'border border-dashed border-slate-400 text-slate-500 dark:border-slate-500 dark:text-slate-400'
                        : w.atMinimo
                          ? 'bg-lime-300 text-slate-900'
                          : w.hit
                            ? 'bg-emerald-400 text-slate-900'
                            : 'bg-rose-400/60 text-rose-900 dark:text-rose-100'
                    }`}
                  >
                    {w.status === 'progress' ? '…' : w.hit === null ? '?' : w.atMinimo ? '🌱' : w.hit ? '✓' : '✕'}
                  </div>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">{w.week.slice(8)}</span>
                </div>
              )
            })}
          </div>
        </section>
      )}
    </>
  )
}
