import { useState } from 'react'
import { type Habit, type HabitDayState } from '../../lib/db'
import { updateHabit } from '../../lib/habitSync'
import { runSafe } from '../../lib/runSafe'
import { habitStats } from './habitStats'
import { HabitForm } from './HabitForm'
import { HabitSuggestionList } from './HabitSuggestionList'
import { suggest } from './habitSuggestions'
import { HabitPatterns } from './HabitPatternCard'
import { habitPatterns, type OtherHabit } from './habitPatterns'
import { toForm } from './habitFormDefaults'
import { engineLabel } from '../life/model/engines'
import { AppLimitsView } from './AppLimitsView'
import { MoneyLimitsView } from './MoneyLimitsView'
import { MeasureBadge } from './MeasureBadge'
import { AutomaticNote } from './AutomaticNote'
import { isAutomatic } from './habitAutomatic'
import { autoDaysLine } from './habitAutoDays'
import { HabitOverview } from './HabitOverview'
import { HabitRestRanges } from './HabitRestRanges'
import { HabitDanger } from './HabitDanger'
import { HabitHistory } from './HabitHistory'
import { closedArchiveSunday, closedArchiveWhen } from './habitDeleteRules'
import { mealDiaryLine } from './habitMealDiary'
import type { AppsByWeek } from './habitMeasure'

const noSlips = new Map<string, number>()
const noApps: AppsByWeek = new Map()
const noOthers: readonly OtherHabit[] = []

interface Props {
  habit: Habit
  states: ReadonlyMap<string, HabitDayState>
  notes: ReadonlyMap<string, string>
  /** Days with a stored check (the rest of `states` is derived). */
  storedDays: ReadonlySet<string>
  openCount: number
  /** Lifetime wins of this habit: its boxes on the lifeboard. */
  wins: number
  today: string
  /** Measured habits: this habit's slips per day and the Sunday apps answers by week. */
  slips?: ReadonlyMap<string, number> | undefined
  apps?: AppsByWeek | undefined
  /** This habit's Over amounts by day, for the level suggestions. */
  amounts?: ReadonlyMap<string, number> | undefined
  /** The other active habits with their day states (Pattern: habits that go together). */
  others?: readonly OtherHabit[] | undefined
}

/** The body of the habit page `/habits/:id` (M2): overview first (badges,
 *  suggestions, the per-measure view, numbers, the month calendar), then the
 *  granular management (rest ranges, the full settings form) and, last, the
 *  "Zona pericolosa" (archive, delete). */
export function HabitDetail({
  habit,
  states,
  notes,
  storedDays,
  openCount,
  wins,
  today,
  slips,
  apps,
  amounts,
  others,
}: Props) {
  const s = habitStats(habit, states, today)
  const archived = habit.archivedAt !== undefined
  const archiveOn = closedArchiveSunday(habit)

  return (
    <div className="space-y-6">
      {archiveOn && (
        <p
          role="note"
          data-testid="habit-closed-hint"
          className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
        >
          <span className="font-medium">Chiusa: archiviala a fine settimana.</span>{' '}
          {closedArchiveWhen(archiveOn, today)}
        </p>
      )}
      {(habit.engine || habit.measure || archived) && (
        <div className="flex flex-wrap items-center gap-2">
          {habit.engine && (
            <p
              data-testid="habit-engine"
              aria-label={`Engine: ${engineLabel(habit.engine)}`}
              className="inline-flex rounded-full border border-slate-300 px-2.5 py-0.5 text-xs text-slate-600 dark:border-slate-700 dark:text-slate-300"
            >
              {engineLabel(habit.engine)}
            </p>
          )}
          {habit.measure && <MeasureBadge habit={habit} />}
          {archived && (
            <span className="inline-flex rounded-full bg-slate-200 px-2.5 py-0.5 text-xs text-slate-600 dark:bg-slate-700 dark:text-slate-300">
              🗄 Archiviata
            </span>
          )}
        </div>
      )}

      {!archived && (
        <HabitSuggestionList
          suggestions={suggest({ habit, stats: s, states, notes, today, openCount, amounts })}
          onApply={(sg) => {
            if (sg.action)
              void runSafe(updateHabit, 'Could not save')(habit, habit.name, habit.emoji, {
                ...toForm(habit),
                // The form only fills these on submit: keep the stored levels unless the patch sets them.
                minimo: habit.minimo,
                pieno: habit.pieno,
                ...sg.action.patch,
              })
          }}
        />
      )}

      {!archived && (
        <HabitPatterns
          patterns={habitPatterns({ habit, states, notes, stats: s, today, others: others ?? noOthers })}
        />
      )}

      {isAutomatic(habit) && <AutomaticNote habit={habit} />}
      {habit.measure === 'app-limits' && (
        <AppLimitsView habit={habit} states={states} slips={slips ?? noSlips} apps={apps ?? noApps} today={today} />
      )}
      {habit.measure === 'meal-diary' && (
        <p data-testid="habit-meal-diary" className="text-sm text-slate-600 dark:text-slate-300">
          🍽 Diario pasti: {mealDiaryLine(habit)}. Senza voci il giorno resta vuoto (non fatto), riposi solo da 🏖 Vacanza
          o pausa.
        </p>
      )}
      {(habit.measure === 'sessions' || habit.measure === 'chat-reach') && (
        <p data-testid="habit-auto-days" className="text-sm text-slate-600 dark:text-slate-300">
          {autoDaysLine(habit)}
        </p>
      )}
      {habit.measure === 'money' && (
        <MoneyLimitsView habit={habit} states={states} slips={slips ?? noSlips} apps={apps ?? noApps} today={today} />
      )}

      <HabitOverview
        habit={habit}
        states={states}
        storedDays={storedDays}
        slips={slips}
        apps={apps}
        wins={wins}
        today={today}
      />

      {!archived && (
        <details className="group rounded-lg border border-slate-200 dark:border-slate-800">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-3 text-sm font-medium [&::-webkit-details-marker]:hidden">
            <span aria-hidden className="text-slate-400 transition-transform group-open:rotate-90">
              ›
            </span>
            🏖 Vacanza o pausa
          </summary>
          <div className="px-3 pb-3">
            <HabitRestRanges habit={habit} today={today} />
          </div>
        </details>
      )}

      <HabitSettings habit={habit} />

      <HabitHistory habit={habit} />

      <HabitDanger habit={habit} />
    </div>
  )
}

/** The full edit form; stays on the page after saving. */
function HabitSettings({ habit }: { habit: Habit }) {
  const [saved, setSaved] = useState(false)
  return (
    <section aria-label="Ciclo e impostazioni" className="space-y-3">
      <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400">Ciclo e impostazioni</h3>
      <HabitForm
        key={habit.id}
        initial={toForm(habit)}
        submitLabel="Salva"
        verdict
        changeNote
        onSubmit={async (v) => {
          await updateHabit(habit, v.name, v.emoji, v, { note: v.changeNote })
          setSaved(true)
        }}
        extra={
          saved ? (
            <span role="status" className="self-center text-sm text-emerald-700 dark:text-emerald-300">
              Salvato ✓
            </span>
          ) : undefined
        }
      />
    </section>
  )
}
