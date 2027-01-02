import { useMemo } from 'react'
import { STATE_ICON } from './habitStates'
import { Link, useLocation } from 'react-router-dom'
import type { Habit, HabitDayState } from '../../lib/db'
import { HabitLevelChoices } from './HabitLevelChoices'
import { buttonClass } from '../../components/Button'
import { Sheet } from '../../components/Sheet'
import { setDayLevel } from '../../lib/habitSync'
import { runSafe } from '../../lib/runSafe'
import { minimoLine } from './habitLevelOptions'
import { HabitMinimoLine } from './HabitMinimoLine'
import { HabitWaitingEdits } from './HabitWaitingEdits'
import { MeasureBadge } from './MeasureBadge'
import { AutomaticNote } from './AutomaticNote'
import { isAutomatic } from './habitAutomatic'
import { automaticTodayLine } from './habitAutomaticLines'
import { habitBounds } from './habitDayStates'
import { habitStats, shiftDayKey } from './habitStats'
import { habitPath, storedDaysOf } from './habitRoute'
import { isProvisionalDay } from './habitAutoDays'
import { useClearUndo } from './useClearUndo'
import { HabitRestRanges } from './HabitRestRanges'
import { HabitOverview } from './HabitOverview'
import { experimentLines, targetLine } from './habitSummary'
import type { HabitDaysData } from './habitDaysData'

const noStates = new Map<string, HabitDayState>()

interface Props {
  habit: Habit | null
  data: HabitDaysData
  today: string
  onClose: () => void
}

/** The sheet from a tile's ⋯ (M2): target or grace, the experiment recap, a
 *  quick state for today and yesterday, vacation, the overview block (numbers,
 *  week bars, calendar; the same as on the page) and the way to the full page
 *  `/habits/:id` (suggestions, app limits, settings, archive/delete). */
export function HabitQuickSheet({ habit, data, today, onClose }: Props) {
  return (
    <Sheet open={habit !== null} onClose={onClose} title={habit ? `${habit.emoji} ${habit.name}` : ''}>
      {habit && <Body key={habit.id} habit={habit} data={data} today={today} />}
    </Sheet>
  )
}

function Body({ habit, data, today }: { habit: Habit; data: HabitDaysData; today: string }) {
  const location = useLocation()
  const states = data.states.get(habit.id) ?? noStates
  const stored = useMemo(() => storedDaysOf(data.checks, habit.id), [data.checks, habit.id])
  const yesterday = shiftDayKey(today, -1)
  const showYesterday = yesterday >= habitBounds(habit, states).start
  const avoid = habit.direction === 'avoid'
  const weekDone = habitStats(habit, states, today).week.done
  const { withUndo, undoBar } = useClearUndo()
  const experiment = experimentLines({
    habit,
    states,
    slips: data.slips.get(habit.id),
    apps: data.appsByWeek,
    today,
  })

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
        <span>{targetLine(habit)}</span>
        <MeasureBadge habit={habit} />
      </div>
      {minimoLine(habit) ? (
        <HabitMinimoLine habit={habit} />
      ) : (
        habit.floor && <p className="-mt-2 text-xs text-slate-500 dark:text-slate-400">Minimo: {habit.floor}</p>
      )}
      <HabitWaitingEdits habit={habit} today={today} />
      {experiment.length > 0 && (
        <section
          aria-label="Esperimento"
          className="-mt-1 space-y-0.5 rounded-lg bg-slate-100 p-2.5 text-sm dark:bg-slate-800"
        >
          {experiment.map((l, i) => (
            <p key={i} className={i === 0 ? 'font-medium' : 'text-slate-600 dark:text-slate-300'}>
              {l}
            </p>
          ))}
        </section>
      )}

      {isAutomatic(habit) && <AutomaticNote habit={habit} extra={automaticTodayLine(habit, data, today)} />}

      {(
        [
          ['Oggi', today],
          ['Ieri', yesterday],
        ] as const
      )
        .filter(([, day]) => (day === today || showYesterday) && isProvisionalDay(habit, day, data.autoDays, today))
        .map(([label, day]) => (
          <button
            key={day}
            type="button"
            aria-pressed={states.get(day) === 'done'}
            onClick={() =>
              void runSafe(
                () =>
                  withUndo(habit, day, () => setDayLevel(habit.id, day, states.get(day) === 'done' ? null : 'pieno')),
                'Salvataggio non riuscito',
              )()
            }
            className="min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm aria-pressed:border-(color:--accent-ring) aria-pressed:bg-(color:--accent)/15 dark:border-slate-700"
          >
            {label}: {states.get(day) === 'done' ? '✋ segnata da te, vale finché arriva Notion' : 'fatta, la segno io'}
          </button>
        ))}

      {!isAutomatic(habit) &&
        [['Oggi', today] as const, ...(showYesterday ? ([['Ieri', yesterday]] as const) : [])].map(([label, day]) => {
          const current = states.get(day)
          const set = stored.has(day)
          return (
            <div key={day} role="group" aria-label={`${label}: stato`} className="space-y-2">
              <p className="text-sm font-medium">{label}</p>
              <HabitLevelChoices
                habit={habit}
                day={day}
                state={current}
                dayChecks={data.checks.filter((c) => c.habitId === habit.id && c.day === day)}
                weekDone={day === today ? weekDone : undefined}
                showNotes={day === today}
                hideMinimoNote
                onDone={() => undefined}
              />
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ['skip', STATE_ICON.skip, 'Riposo'],
                    ['fail', STATE_ICON.fail, avoid ? 'Scivolone' : 'Saltato'],
                  ] as const
                ).map(([state, icon, text]) => (
                  <button
                    key={state}
                    type="button"
                    aria-pressed={set && current === state}
                    onClick={() =>
                      void runSafe(setDayLevel, 'Salvataggio non riuscito')(
                        habit.id,
                        day,
                        set && current === state ? null : state,
                      )
                    }
                    className="min-h-11 flex-1 rounded-lg border border-slate-300 px-2 text-sm aria-pressed:border-(color:--accent-ring) aria-pressed:bg-(color:--accent)/15 dark:border-slate-700"
                  >
                    {icon} {text}
                  </button>
                ))}
                {set && (
                  <button
                    type="button"
                    onClick={() =>
                      void runSafe(
                        () => withUndo(habit, day, () => setDayLevel(habit.id, day, null)),
                        'Salvataggio non riuscito',
                      )()
                    }
                    className="min-h-11 rounded-lg px-3 text-sm text-slate-600 underline decoration-dotted dark:text-slate-300"
                  >
                    Cancella {label.toLowerCase()}
                  </button>
                )}
              </div>
            </div>
          )
        })}

      <HabitRestRanges habit={habit} today={today} />

      <HabitOverview
        habit={habit}
        states={states}
        storedDays={stored}
        slips={data.slips.get(habit.id)}
        apps={data.appsByWeek}
        wins={data.wins.get(habit.id) ?? 0}
        day={{
          notes: data.notes.get(habit.id),
          counts: data.counts.get(habit.id),
          amounts: data.amounts.get(habit.id),
          autoDays: data.autoDays,
        }}
        today={today}
      />

      <Link
        to={habitPath(habit.id)}
        state={{ from: `${location.pathname}${location.search}` }}
        className={`${buttonClass('primary')} w-full`}
      >
        Apri dettaglio →
      </Link>
      {undoBar}
    </div>
  )
}
