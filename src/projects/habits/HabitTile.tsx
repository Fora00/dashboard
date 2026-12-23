import { useLongPress } from '../../lib/useLongPress'
import type { Habit, HabitDayState } from '../../lib/db'
import { LEVEL_ICON, formatQty, isDoneState, levelOfState, overUnit } from './habitLevels'
import {
  NEG_OVERSHOOT_ICON,
  NEG_OVERSHOOT_TEXT,
  OVERSHOOT_ICON,
  OVERSHOOT_TEXT,
  slipLimit,
  STATE_ICON,
} from './habitStates'
import { daysBetween, type HabitStats } from './habitStats'
import type { DisplayCell } from './habitDayStates'
import { engineLabel } from '../../lib/lifeEngines'
import { MeasureBadge } from './MeasureBadge'
import { automaticLine, isAutomaticOn } from './habitAutomatic'

export type WeekCell = DisplayCell
const CELL_STROKE: Record<WeekCell, string> = {
  done: 'stroke-emerald-400',
  floor: 'stroke-lime-300',
  over: 'stroke-amber-300',
  skip: 'stroke-sky-400',
  fail: 'stroke-rose-400',
  missed: 'stroke-rose-300/60 dark:stroke-rose-400/40',
  empty: 'stroke-slate-200 dark:stroke-slate-700',
  future: 'stroke-slate-100 dark:stroke-slate-800',
  before: 'stroke-slate-100 dark:stroke-slate-800',
  after: 'stroke-slate-100 dark:stroke-slate-800',
}
const STATE_LABEL: Record<HabitDayState | 'open', string> = {
  done: 'fatta oggi',
  floor: 'al minimo oggi',
  over: 'over oggi',
  skip: 'riposo',
  fail: 'saltata',
  open: 'da fare',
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
  /** Floor-only mode (two-day rule): tapping marks the floor, not the normal version. */
  onFloor: () => void
  /** Open the rest-day choice (with its reason) straight away. */
  onRest: () => void
  /** Two or more empty days: offer to reset the setup. */
  onReset: () => void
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
  /** Measured habits: what the latest data says ("verificate ≥3 estensioni (…)" / "da verificare domenica"). */
  measureLine?: string | undefined
  /** At-risk reason (habitUrgency): one short amber line. */
  risk?: string | undefined
  /** The Habits page: same height for every tile, one line under the name (the most useful one now); Minimo, rest and
   *  the details are on hold and ⋯. */
  compact?: boolean | undefined
}

/** A big tappable tile: tap = done today, long-press = rest day (skip), the
 *  ring is this week's progress against the weekly target. */
export function HabitTile({
  habit,
  stats,
  state,
  today,
  onToggle,
  onMore,
  onFloor,
  onRest,
  onReset,
  onOpen,
  count = 0,
  slips = 0,
  amount,
  weekCells,
  todayIndex = -1,
  measureLine,
  risk,
  compact = false,
}: Props) {
  const { week } = stats
  // An automatic habit (habitAutomatic.ts): the data marks the day; a tap opens the sheet, nothing else.
  const auto = isAutomaticOn(habit, today)
  // Two-day rule: after an empty or missed day the tile quietly offers the floor.
  const avoid = habit.direction === 'avoid'
  const dailyGrace = avoid && habit.graceScope === 'day' && (habit.grace ?? 0) > 0
  const perDay = avoid ? 1 : (habit.perDay ?? 1)
  const floorMode = !auto && !avoid && state === 'open' && stats.gap >= 1
  const restNote = !auto && state === 'skip' && stats.restRun >= 3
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
            ? { text: '🤖 si segna da sola' }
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
        ? 'border-amber-400/60 bg-amber-400/10'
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
          if (auto) return onOpen()
          if (consumeLongPress()) return
          onToggle()
        }}
        aria-pressed={auto ? undefined : isDoneState(state)}
        aria-label={
          auto
            ? `${habit.name}: ${STATE_LABEL[state]}. ${automaticLine(habit)}. Tocca per i dettagli.`
            : `${habit.name}: ${STATE_LABEL[state]}. Tieni premuto per Minimo, Over, riposo o saltata.`
        }
        className={`flex ${compact ? 'h-44' : 'min-h-40'} gap-2 p-3 w-full touch-manipulation flex-col items-center justify-center rounded-2xl border text-center transition-colors select-none active:scale-[0.98] ${tone}`}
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
        {compact ? (
          <span
            data-testid={risk && !cycleOver ? 'tile-risk' : 'tile-line'}
            className={`line-clamp-2 w-full text-xs leading-tight ${
              oneLine.warn ? 'font-medium text-amber-700 dark:text-amber-300' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {oneLine.text}
          </span>
        ) : (
          <>
            {state === 'over' && amount !== undefined && !avoid && (
              <span data-testid="tile-amount" className="text-xs font-medium text-amber-700 dark:text-amber-300">
                {LEVEL_ICON.over} {formatQty(amount, overUnit(habit))}
              </span>
            )}
            {habit.engine && (
              <span
                data-testid="tile-engine"
                className="text-[11px] font-medium tracking-wide text-slate-500 uppercase dark:text-slate-400"
              >
                {engineLabel(habit.engine)}
              </span>
            )}
            <MeasureBadge habit={habit} />
            {risk && (
              <span
                data-testid="tile-risk"
                className="text-[11px] leading-tight font-medium text-amber-700 dark:text-amber-300"
              >
                ⚠ {risk}
              </span>
            )}
            {measureLine && (
              <span
                data-testid="tile-measure"
                className="text-[11px] leading-tight font-medium text-violet-700 dark:text-violet-300"
              >
                {measureLine}
              </span>
            )}
            {habit.cycleEnd && !habit.verdict && habit.cycleEnd < today && (
              <span data-testid="tile-judge" className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
                Ciclo finito da {daysBetween(habit.cycleEnd, today)} gg: dai il verdetto (⋯)
              </span>
            )}
            {auto ? (
              <span data-testid="tile-automatic" className="text-xs text-slate-500 dark:text-slate-400">
                🤖 {automaticLine(habit)}
              </span>
            ) : avoid ? (
              <>
                {slips > slipLimit(habit) && (
                  <span className={`text-xs font-medium ${NEG_OVERSHOOT_TEXT}`}>
                    {NEG_OVERSHOOT_ICON} {slips} scivoloni oggi
                  </span>
                )}
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {dailyGrace && slips > 0
                    ? state === 'fail'
                      ? `Oltre la tolleranza di oggi (${slips} su ${habit.grace}). Tocca per aggiungerne uno.`
                      : `Nella tolleranza: ${slips} su ${habit.grace} oggi. Tocca se ricapita.`
                    : dailyGrace && state !== 'fail'
                      ? `${keptDays(stats.streak)} · fino a ${habit.grace} scivoloni al giorno`
                      : stats.gap >= 1 && state !== 'fail' && state !== 'floor'
                        ? 'Uno scivolone è solo un dato. Conta oggi.'
                        : state === 'fail'
                          ? stats.gracedDays.has(today)
                            ? `Nella tolleranza (${stats.graceUsedWeek} su ${stats.grace} questa settimana). Tocca per annullare.`
                            : 'Oltre la tolleranza: questo conta. Tocca per annullare.'
                          : state === 'floor'
                            ? `Nel mio limite${habit.floor ? `: ${habit.floor}` : ''}. Tocca per annullare.`
                            : `${keptDays(stats.streak)}${
                                stats.grace > 0
                                  ? ` · tolleranza ${Math.max(0, stats.grace - stats.graceUsedWeek)}/${stats.grace}`
                                  : ' · tocca se la superi'
                              }`}
                </span>
              </>
            ) : floorMode ? (
              <span className="text-xs text-amber-700 dark:text-amber-300">
                Tocca = fatta. O basta il minimo: {habit.floor || 'la versione più piccola'}
              </span>
            ) : (
              <>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {count > perDay ? (
                    <span className={`font-medium ${OVERSHOOT_TEXT}`}>
                      {count}/{perDay} {OVERSHOOT_ICON} oggi ·{' '}
                    </span>
                  ) : (
                    perDay > 1 && `${count}/${perDay} oggi · `
                  )}
                  {week.done}/{week.expected || stats.target} in settimana
                </span>
                {perDay > 1 && state !== 'skip' && state !== 'fail' && (
                  <span className="flex gap-1" aria-hidden>
                    {Array.from({ length: perDay }, (_, i) => (
                      <span
                        key={i}
                        className={`size-1.5 rounded-full ${i < count || state === 'done' || state === 'over' ? 'bg-emerald-400' : 'bg-slate-300 dark:bg-slate-600'}`}
                      />
                    ))}
                  </span>
                )}
                {habit.why && (
                  <span className="line-clamp-1 w-full text-[11px] text-slate-500 italic dark:text-slate-400">
                    {habit.why}
                  </span>
                )}
              </>
            )}
          </>
        )}
      </button>
      <button
        type="button"
        onClick={onOpen}
        aria-label={`Scheda rapida per ${habit.name}`}
        className="absolute top-1 right-1 flex size-10 items-center justify-center rounded-full text-slate-500 hover:bg-slate-200/60 dark:hover:bg-slate-700/60"
      >
        ⋯
      </button>
      {!compact && floorMode && (
        <div className="mt-1 flex gap-1">
          <button
            type="button"
            onClick={onFloor}
            className="min-h-10 flex-1 rounded-lg bg-lime-300/30 text-xs hover:bg-lime-300/50"
          >
            🌱 Solo il minimo
          </button>
          <button
            type="button"
            onClick={onRest}
            className="min-h-10 flex-1 rounded-lg bg-sky-400/15 text-xs hover:bg-sky-400/30"
          >
            😴 Riposo oggi
          </button>
        </div>
      )}
      {!compact && restNote && (
        <p className="mt-1 text-center text-[11px] text-amber-700 dark:text-amber-300">
          {stats.restRun} giorni di riposo di fila: una pausa, o stai evitando qualcosa?
        </p>
      )}
      {!compact && !auto && state === 'open' && stats.gap >= 2 && (
        <button
          type="button"
          onClick={onReset}
          className="mt-1 min-h-10 w-full rounded-lg text-xs text-slate-500 underline decoration-dotted hover:text-slate-700 dark:hover:text-slate-300"
        >
          Rivedi l’impostazione
        </button>
      )}
    </li>
  )
}
