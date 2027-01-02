import { waitingOf } from './habitVersions'
import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import type { Habit, HabitDayState, LifeAutoDayData } from '../../lib/db'
import { updateHabit } from '../../lib/habitSync'
import { runSafe } from '../../lib/runSafe'
import { habitStats } from './habitStats'
import { HabitForm } from './HabitForm'
import { HabitSuggestionList } from './HabitSuggestionList'
import { suggest } from './habitSuggestions'
import { HabitPatterns } from './HabitPatternCard'
import { habitPatterns, type OtherHabit } from './habitPatterns'
import { CollapsibleSection } from '../../components/CollapsibleSection'
import { levelsProblem, toForm } from './habitFormDefaults'
import { engineLabel } from '../../lib/lifeEngines'
import { AppLimitsView } from './AppLimitsView'
import { MeasureBadge } from './MeasureBadge'
import { AutomaticNote } from './AutomaticNote'
import { isAutomatic } from './habitAutomatic'
import { autoDaysLine } from './habitAutoDays'
import { HabitOverview } from './HabitOverview'
import { HabitRestRanges } from './HabitRestRanges'
import { HabitMinimoLine } from './HabitMinimoLine'
import { HabitWaitingEdits } from './HabitWaitingEdits'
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
  /** Lifetime wins of this habit (habitDaysData.ts winsOn). */
  wins: number
  today: string
  /** Measured habits: this habit's slips per day and the Sunday apps answers by week. */
  slips?: ReadonlyMap<string, number> | undefined
  /** Taps per day, and Notion's sessions: for the calendar's day. */
  counts?: ReadonlyMap<string, number> | undefined
  autoDays?: ReadonlyMap<string, LifeAutoDayData> | undefined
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
  counts,
  autoDays,
  amounts,
  others,
}: Props) {
  const s = habitStats(habit, states, today, { slips, apps })
  const archived = habit.archivedAt !== undefined
  const archiveOn = closedArchiveSunday(habit)
  // "imposta" next to a missing Minimo (HabitMinimoLine): the form opens, in sight.
  const location = useLocation()
  const editAsked = (location.state as { edit?: unknown } | null)?.edit === true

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

      {!archived && <HabitWaitingEdits habit={habit} today={today} />}
      <HabitMinimoLine habit={habit} />

      {!archived && (
        <HabitSuggestionList
          suggestions={suggest({ habit, stats: s, states, notes, today, openCount, amounts })}
          onApply={(sg) => {
            // From what is saved, as the form: a change waiting for its day is not undone.
            const saved = waitingOf(habit)
            if (sg.action)
              void runSafe(updateHabit, 'Salvataggio non riuscito')(saved, saved.name, saved.emoji, {
                ...toForm(saved),
                // The form only fills these on submit: keep the stored levels unless the patch sets them.
                minimo: saved.minimo,
                pieno: saved.pieno,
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
          🍽 Diario pasti: {mealDiaryLine(habit)}. Senza pasti il giorno resta vuoto (non fatto), riposi solo da 🏖
          Vacanza o pausa.
        </p>
      )}
      {(habit.measure === 'sessions' || habit.measure === 'chat-reach') && (
        <p data-testid="habit-auto-days" className="text-sm text-slate-600 dark:text-slate-300">
          {autoDaysLine(habit)}
        </p>
      )}

      <HabitOverview
        habit={habit}
        states={states}
        storedDays={storedDays}
        slips={slips}
        apps={apps}
        wins={wins}
        day={{ notes, counts, amounts, autoDays }}
        today={today}
      />

      {!archived && <HabitRestRanges habit={habit} today={today} />}

      <HabitSettings key={editAsked ? location.key : 'settings'} habit={habit} asked={editAsked} />

      <HabitHistory habit={habit} />

      <HabitDanger habit={habit} />
    </div>
  )
}

/** The full edit form, closed until asked (open at once when Minimo or Pieno is missing: Habits links here to fix
 *  it); stays on the page after saving. */
function HabitSettings({ habit: shown, asked }: { habit: Habit; asked: boolean }) {
  // A change waiting for its day is edited as saved, not as shown today.
  const habit = waitingOf(shown)
  const [saved, setSaved] = useState(false)
  const [open, setOpen] = useState(() => asked || levelsProblem(toForm(habit)) !== null)
  const section = useRef<HTMLElement>(null)
  useEffect(() => {
    if (asked) section.current?.scrollIntoView({ block: 'start' })
  }, [asked])
  return (
    <section ref={section} aria-label="Ciclo e impostazioni">
      <CollapsibleSection
        title="✏️ Modifica abitudine"
        summary="ciclo e impostazioni"
        open={open}
        onToggle={() => setOpen(!open)}
        readOnly={false}
      >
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
      </CollapsibleSection>
    </section>
  )
}
