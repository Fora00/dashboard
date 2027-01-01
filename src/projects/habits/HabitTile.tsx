import { useLongPress } from '../../lib/useLongPress'
import type { Habit, HabitDayState } from '../../lib/db'
import { LEVEL_ICON, formatQty, isDoneState, levelOfState, overUnit } from './habitLevels'
import { slipLimit, STATE_ICON, stateWord } from './habitStates'
import type { HabitStats } from './habitStats'
import type { DisplayCell } from './habitDayStates'
import { automaticLine, isAutomaticOn } from './habitAutomatic'

export type WeekCell = DisplayCell
const CELL_STROKE: Record<WeekCell, string> = {
  done: 'stroke-emerald-400',
  floor: 'stroke-lime-300',
  over: 'stroke-violet-400',
  skip: 'stroke-sky-400',
  fail: 'stroke-rose-400',
  missed: 'stroke-rose-300/60 dark:stroke-rose-400/40',
  unverified: 'stroke-slate-300 dark:stroke-slate-600',
  empty: 'stroke-slate-200 dark:stroke-slate-700',
  future: 'stroke-slate-100 dark:stroke-slate-800',
  before: 'stroke-slate-100 dark:stroke-slate-800',
  after: 'stroke-slate-100 dark:stroke-slate-800',
}
const keptDays = (n: number) => `${n} ${n === 1 ? 'giorno tenuto' : 'giorni tenuti'}`
const R = 26
const CIRC = 2 * Math.PI * R
const GAP = 3
const SEG = CIRC / 7 - GAP

interface Props {
  habit: Habit
  stats: HabitStats
  state: HabitDayState | 'open'
  today: string
  onToggle: () => void
  onMore: () => void
  /** Taps so far today on a multi-tap habit. */
  count?: number | undefined
  /** The amount of today's Over (in the Pieno unit), when set. */
  amount?: number | undefined
  /** Slips today on a "don't" habit with a daily grace. */
  slips?: number | undefined
  /** Daily habits: this week's seven days, Monday first, for the segmented ring. */
  weekCells?: readonly WeekCell[] | undefined
  /** Index (0 = Monday) of today in weekCells. */
  todayIndex?: number | undefined
  onOpen: () => void
  /** At-risk reason (habitUrgency): one short amber line. */
  risk?: string | undefined
  /** An automatic habit whose last days have not come from the Mac: "dati fino al 3 gen". */
  dataUntil?: string | undefined
  /** 🧗 🏃 on a day Notion has not sent yet: a tap ticks it by hand, until the data arrives. */
  provisional?: boolean
}

/** A big tappable tile: tap = done today, long-press = rest day (skip), the
 *  ring is this week's progress against the weekly target. Same height for every tile, one line
 *  under the name (the most useful one now); Minimo, rest and the details are on hold and ⋯. */
export function HabitTile({
  habit,
  stats,
  state,
  today,
  onToggle,
  onMore,
  onOpen,
  count = 0,
  slips = 0,
  amount,
  weekCells,
  todayIndex = -1,
  risk,
  dataUntil,
  provisional = false,
}: Props) {
  const { week } = stats
  // An automatic habit (habitAutomatic.ts): the data marks the day; a tap opens the sheet, nothing else.
  const auto = isAutomaticOn(habit, today)
  const avoid = habit.direction === 'avoid'
  const word = `oggi ${stateWord(habit, state).toLowerCase()}`
  const perDay = avoid ? 1 : (habit.perDay ?? 1)
  // Two-day rule: after an empty or missed day the tile turns amber.
  const floorMode = !auto && !avoid && state === 'open' && stats.gap >= 1
  const progress = week.expected === 0 ? 1 : Math.min(1, week.done / week.expected)

  const cycleOver = habit.cycleEnd !== undefined && !habit.verdict && habit.cycleEnd < today
  const oneLine: { text: string; warn?: boolean } = cycleOver
    ? { text: '⚠ ciclo finito: dai il verdetto', warn: true }
    : risk
      ? { text: `⚠ ${risk}`, warn: true }
      : state === 'over' && amount !== undefined && !avoid
        ? { text: `${LEVEL_ICON.over} ${formatQty(amount, overUnit(habit))}` }
        : avoid && slips > 0
          ? { text: `${slips} ${slips === 1 ? 'scivolone' : 'scivoloni'} oggi`, warn: slips > slipLimit(habit) }
          : auto
            ? provisional
              ? {
                  text:
                    state === 'done'
                      ? '✋ segnata da te, in attesa di Notion'
                      : dataUntil
                        ? `tocca se l’hai fatta · ${dataUntil}`
                        : 'tocca se l’hai fatta',
                }
              : { text: dataUntil ? `🤖 ${dataUntil}` : '🤖 si segna da sola' }
            : avoid
              ? { text: keptDays(stats.streak) }
              : perDay > 1
                ? { text: `${count}/${perDay} oggi` }
                : { text: `${week.done}/${week.expected || stats.target} in settimana` }

  const { bind, consumeLongPress } = useLongPress(onMore)

  const tone =
    state === 'done'
      ? 'border-emerald-400/60 bg-emerald-400/10'
      : state === 'over'
        ? 'border-violet-400/60 bg-violet-400/10'
        : state === 'floor'
          ? 'border-lime-400/60 bg-lime-400/10'
          : state === 'skip'
            ? 'border-sky-400/50 bg-sky-400/10'
            : state === 'fail'
              ? stats.gracedDays.has(today)
                ? 'border-amber-400/60 bg-amber-400/10'
                : 'border-rose-400/50 bg-rose-400/10'
              : floorMode
                ? 'border-amber-300/60 bg-amber-300/5'
                : 'border-slate-200 bg-white hover:border-slate-400 dark:border-slate-800 dark:bg-slate-800/50 dark:hover:border-slate-600'

  return (
    <li className="relative">
      <button
        type="button"
        {...(auto ? {} : bind)}
        onClick={() => {
          if (auto && !provisional) return onOpen()
          if (consumeLongPress()) return
          onToggle()
        }}
        aria-pressed={auto && !provisional ? undefined : isDoneState(state)}
        aria-label={
          auto
            ? `${habit.name}: ${word}. ${automaticLine(habit)}. ${provisional ? 'Notion non ha ancora questo giorno: tocca per segnarla tu.' : 'Tocca per i dettagli.'}`
            : `${habit.name}: ${word}. Tieni premuto per Minimo, Over, riposo o saltata.`
        }
        className={`flex h-44 gap-2 p-3 w-full touch-manipulation flex-col items-center justify-center rounded-2xl border text-center transition-colors select-none active:scale-[0.98] ${tone}`}
      >
        <span className={`relative flex items-center justify-center size-16`}>
          <svg viewBox="0 0 64 64" className="absolute inset-0 -rotate-90" aria-hidden>
            {weekCells ? (
              weekCells.map((cell, i) => (
                <circle
                  key={i}
                  cx="32"
                  cy="32"
                  r={R}
                  fill="none"
                  strokeWidth={i === todayIndex ? 7 : 5}
                  strokeDasharray={`${SEG} ${CIRC - SEG}`}
                  transform={`rotate(${(i * 360) / 7 + (GAP / CIRC) * 180} 32 32)`}
                  className={CELL_STROKE[cell]}
                />
              ))
            ) : (
              <>
                <circle
                  cx="32"
                  cy="32"
                  r={R}
                  fill="none"
                  strokeWidth="5"
                  className="stroke-slate-200 dark:stroke-slate-700"
                />
                <circle
                  cx="32"
                  cy="32"
                  r={R}
                  fill="none"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={CIRC}
                  strokeDashoffset={CIRC * (1 - progress)}
                  className={week.atMinimo ? 'stroke-lime-400' : week.hit ? 'stroke-emerald-400' : 'stroke-amber-400'}
                />
              </>
            )}
          </svg>
          <span className="text-2xl" data-testid="tile-icon">
            {/* A "don't" habit kept clean is Pieno ✅ too (HB1c: clean ✅, within the limit 🌱, past it ❌). */}
            {state !== 'open' && levelOfState(state)
              ? LEVEL_ICON[levelOfState(state)!]
              : (STATE_ICON[state] ?? habit.emoji)}
          </span>
        </span>
        <span className="line-clamp-2 w-full text-sm leading-tight font-medium">{habit.name}</span>
        <span
          data-testid={risk && !cycleOver ? 'tile-risk' : 'tile-line'}
          className={`line-clamp-2 w-full text-xs leading-tight ${
            oneLine.warn ? 'font-medium text-amber-700 dark:text-amber-300' : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          {oneLine.text}
        </span>
      </button>
      <button
        type="button"
        onClick={onOpen}
        aria-label={`Scheda rapida per ${habit.name}`}
        className="absolute top-1 right-1 flex size-10 items-center justify-center rounded-full text-slate-500 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-700/60"
      >
        ⋯
      </button>
    </li>
  )
}
