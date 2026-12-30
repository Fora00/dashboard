import { useMemo, type ReactNode } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type LifeEntry, type LifePlan } from '../../../lib/db'
import { useToday } from '../../../lib/useToday'
import { pastTrackers, summarizeLearningWeek, summarizeMealsWeek, summarizeWeek } from '../model'
import { useBudgetSummary } from '../../money/moneyStatus'
import { courseMetas, loadedCourse } from '../../learning/courses/registry'
import { useLoadCourses } from '../../learning/home/useLoadCourses'
import type { Course } from '../../learning/engine/types'
import { usePlannedEvents } from '../../events/usePlanned'
import { addDays } from '../model/dates.ts'
import { useUndoSnackbar } from '../../../lib/useUndoSnackbar'
import { Snackbar } from '../../../components/Snackbar'
import { Button } from '../../../components/Button'
import { BLOCK_IDS, DEFAULT_LAYOUT, moveHorizontal, moveVertical, type BlockId, type BlockLayout } from './blockLayout'
import { clearLayout, saveLayout, useBlockLayout } from './useBlockLayout'
import { BudgetRow } from './BudgetRow'
import { CheckinRow } from './CheckinRow'
import { CollapsibleSection } from '../../../components/CollapsibleSection'
import { ExportSection } from './ExportSection'
import { AttentionLine } from './AttentionLine'
import { PlaybookSection } from './PlaybookSection'
import { FocusSection } from './FocusSection'
import { FoodSection } from './FoodSection'
import { LearningSection } from './LearningSection'
import { ScreenTimeSection } from './ScreenTimeSection'
import { SundaySection } from './SundaySection'
import { ThingsSection } from './ThingsSection'
import { UpgradeList } from './UpgradeList'
import { NotesForLater } from './NotesForLater'
import { RecapSection } from './RecapSection'
import { ProgressAside } from './ProgressAside'
import { useSections } from './useSections'
import { HabitsWeekSection } from './HabitsLiveSection'
import { PastTrackersSection } from './PastTrackersSection'

// Week body (shared by the current week and read-only past weeks). Sections are
// collapsible (per-device preference, see useSections.ts). Today's part
// (focus, habits, mini habit, meals) is TodayTab, the other tab of the Life page (UR1).

const COURSE_IDS = courseMetas.map((m) => m.id)

interface WeekBodyProps {
  week: string
  plan: LifePlan
  entries: LifeEntry[]
  readOnly: boolean
  /** On a read-only past week: the Sunday check and check-ins still take
   *  answers (last week, until Tuesday — see lateEdit.ts). */
  lateEdit?: boolean
  /** The live week's "Riordina" mode, opened from Life's ⋯ menu. */
  editing?: boolean
  onEditingDone?: () => void
}

/** In "Rearrange" mode a block gets its move buttons; otherwise it renders as is. */
function Movable({
  editing,
  onMove,
  children,
}: {
  editing: boolean
  onMove: (axis: 'v' | 'h', dir: -1 | 1) => void
  children: ReactNode
}) {
  if (!editing) return <>{children}</>
  const btn =
    'inline-flex size-10 items-center justify-center rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
  return (
    <div className="mb-3 rounded-xl ring-2 ring-slate-300 dark:ring-slate-600">
      <div className="flex justify-end gap-1 p-1">
        <button
          type="button"
          aria-label="Sposta a sinistra"
          className={`${btn} hidden lg:inline-flex`}
          onClick={() => onMove('h', -1)}
        >
          ◀
        </button>
        <button type="button" aria-label="Sposta su" className={btn} onClick={() => onMove('v', -1)}>
          ▲
        </button>
        <button type="button" aria-label="Sposta giù" className={btn} onClick={() => onMove('v', 1)}>
          ▼
        </button>
        <button
          type="button"
          aria-label="Sposta a destra"
          className={`${btn} hidden lg:inline-flex`}
          onClick={() => onMove('h', 1)}
        >
          ▶
        </button>
      </div>
      <div className="pointer-events-none opacity-70 select-none">{children}</div>
    </div>
  )
}

export function WeekBody({
  week,
  plan,
  entries,
  readOnly,
  lateEdit = false,
  editing = false,
  onEditingDone,
}: WeekBodyProps) {
  const summary = useMemo(() => summarizeWeek(plan, entries), [plan, entries])
  // The meal diary's entries for this week (read-only here), live.
  const meals = useLiveQuery(() => db.meals.where('day').between(week, addDays(week, 6), true, true).toArray(), [week])
  // Next week's saved and "Ci vado" events (events' own reader) + favourite categories ride along in the export.
  const plannedEvents = usePlannedEvents(addDays(week, 7), addDays(week, 13))
  const eventPrefs = useLiveQuery(() => db.eventPrefs.get('prefs'), [])
  // Habit ideas and the Upgrade list live across weeks; they ride along in the export for /settimana.
  const ideas = useLiveQuery(
    () => db.lifeEntries.filter((e) => e.kind === 'idea' || e.kind === 'upgrade').toArray(),
    [],
  )
  const exportEntries = useMemo(() => [...entries, ...(ideas ?? [])], [entries, ideas])
  // Learning's rows (local Dexie, owner-only sync) fold into the week's activity.
  // Course content is lazy: chunks load one per idle tick; the section appears once all are in (no half numbers).
  const coursesReady = useLoadCourses(COURSE_IDS)
  const courses = useMemo(
    () =>
      coursesReady >= COURSE_IDS.length ? COURSE_IDS.map((id) => loadedCourse(id)).filter((c): c is Course => !!c) : [],
    [coursesReady],
  )
  const learningStates = useLiveQuery(async () => {
    const [quiz, cards, practice] = await Promise.all([
      db.learningQuiz.toArray(),
      db.learningCards.toArray(),
      db.learningPractice.toArray(),
    ])
    return new Map(
      courses.map((c) => [
        c.id,
        {
          quiz: quiz.filter((r) => r.courseId === c.id),
          cards: cards.filter((r) => r.courseId === c.id),
          practice: practice.filter((r) => r.courseId === c.id),
        },
      ]),
    )
  }, [courses])
  const learning = useMemo(
    () => (learningStates && courses.length > 0 ? summarizeLearningWeek(courses, learningStates, week) : null),
    [learningStates, courses, week],
  )
  const today = useToday()
  const food = useMemo(() => summarizeMealsWeek(meals ?? [], week, today), [meals, week, today])
  const budget = useBudgetSummary()
  const { pending, trigger, confirmUndo } = useUndoSnackbar()
  const { sections, sundayOpen, toggleSection, toggleSunday } = useSections(week, readOnly, {
    answered: summary.answers.size,
    questions: plan.sundayCheck.length,
  })
  // Sunday answers and check-ins: editable on the live week, or late.
  const answersReadOnly = readOnly && !lateEdit
  const sentCount = plan.tasks.filter((t) => summary.sentTaskIds.has(t.id)).length

  // Past weeks always use the default; the live week follows the synced layout.
  const savedLayout = useBlockLayout()
  const layout: BlockLayout = readOnly ? DEFAULT_LAYOUT : savedLayout

  // Blocks that exist for this week; absent ones are skipped when moving.
  const blocks: Partial<Record<BlockId, ReactNode>> = {}
  // On the live week the mini habit is ticked in Life → Oggi.
  if (readOnly && plan.playbook && summary.playbook)
    blocks.playbook = (
      <PlaybookSection
        week={week}
        playbook={plan.playbook}
        summary={summary.playbook}
        open={sections.playbook}
        onToggle={() => toggleSection('playbook')}
        readOnly={readOnly}
        trigger={trigger}
      />
    )
  if (plan.focus.length > 0 || !readOnly)
    blocks.focus = (
      <FocusSection
        week={week}
        focus={plan.focus}
        focusDone={summary.focusDone}
        focusCancelled={summary.focusCancelled}
        focusTotal={summary.focusTotal}
        open={sections.focus}
        onToggle={() => toggleSection('focus')}
        readOnly={readOnly}
      />
    )
  // The live week: the Habits project, live (the weekly trackers and Streaks are
  // retired). A past week that had trackers shows them read-only, as they were.
  if (!readOnly)
    blocks.trackers = <HabitsWeekSection open={sections.trackers} onToggle={() => toggleSection('trackers')} />
  else if (plan.trackers.length > 0)
    blocks.trackers = (
      <PastTrackersSection
        trackers={pastTrackers(plan, entries)}
        open={sections.trackers}
        onToggle={() => toggleSection('trackers')}
      />
    )
  if (plan.recap && plan.recap.length > 0)
    blocks.recap = (
      <RecapSection
        week={week}
        items={plan.recap}
        open={sections.recap}
        onToggle={() => toggleSection('recap')}
        readOnly={readOnly}
      />
    )
  if (plan.rules.length > 0)
    blocks.rules = (
      <CollapsibleSection
        title="📜 Regole"
        summary={`${plan.rules.length} regol${plan.rules.length === 1 ? 'a' : 'e'}`}
        open={sections.rules}
        onToggle={() => toggleSection('rules')}
        readOnly={readOnly}
      >
        <ul className="space-y-1 text-sm text-slate-600 dark:text-slate-300">
          {plan.rules.map((r, i) => (
            <li key={i}>• {r}</li>
          ))}
        </ul>
      </CollapsibleSection>
    )
  if (!readOnly && plan.tasks.length > 0)
    blocks.things = (
      <ThingsSection
        week={week}
        plan={plan}
        entries={entries}
        summary={summary}
        open={sections.things}
        onToggle={() => toggleSection('things')}
      />
    )
  if (summary.checkins.length > 0)
    blocks.checkins = (
      <CollapsibleSection
        title="📍 Check-in"
        summary={`${summary.checkins.filter((c) => c.done).length}/${summary.checkins.length} fatti`}
        open={sections.checkins}
        onToggle={() => toggleSection('checkins')}
        readOnly={readOnly}
      >
        <ul className="space-y-2">
          {summary.checkins.map((cs) => (
            <CheckinRow key={cs.checkin.id} week={week} status={cs} readOnly={answersReadOnly} />
          ))}
        </ul>
      </CollapsibleSection>
    )
  if (plan.sundayCheck.length > 0)
    blocks.sunday = (
      <SundaySection
        week={week}
        plan={plan}
        summary={summary}
        tasksSent={sentCount}
        open={sundayOpen}
        onToggle={toggleSunday}
        readOnly={readOnly}
        editable={!answersReadOnly}
      />
    )
  // The list lives across weeks and is edited on the live week only.
  if (!readOnly)
    blocks.upgrades = (
      <UpgradeList week={week} open={sections.upgrades} onToggle={() => toggleSection('upgrades')} trigger={trigger} />
    )
  // OF7: notes for Sunday, written any day (offline too); they go into the export.
  if (!readOnly)
    blocks.notes = (
      <CollapsibleSection
        title="📝 Note per dopo"
        summary="per domenica"
        open={sections.notes}
        onToggle={() => toggleSection('notes')}
        readOnly={false}
      >
        <NotesForLater week={week} target="settimana" trigger={trigger} />
      </CollapsibleSection>
    )
  // On the live week the meals are in Life → Oggi, the budget here (this month's, so never on a past week).
  if (readOnly && food.days.length > 0) blocks.food = <FoodSection week={week} food={food} />
  if (!readOnly && budget) blocks.budget = <BudgetRow budget={budget} />
  if (learning && learning.courses.length > 0)
    blocks.learning = <LearningSection learning={learning} readOnly={readOnly} />
  blocks.screen = (
    <ScreenTimeSection
      week={week}
      summary={summary}
      open={sections.screen}
      onToggle={() => toggleSection('screen')}
      readOnly={readOnly}
      editable={!answersReadOnly}
    />
  )
  blocks.export = (
    <ExportSection
      plan={plan}
      entries={exportEntries}
      meals={meals ?? []}
      plannedEvents={plannedEvents ?? []}
      favouriteCategories={eventPrefs?.favouriteCategories ?? []}
      learning={learning}
      open={sections.export}
      onToggle={() => toggleSection('export')}
      readOnly={readOnly}
    />
  )
  // Wide screens only: the progress chart, beside the week.
  if (!readOnly)
    blocks.progress = (
      <div className="hidden lg:block lg:max-w-md xl:max-w-none">
        <ProgressAside week={week} />
      </div>
    )

  const present = new Set(BLOCK_IDS.filter((id) => blocks[id]))

  function move(id: BlockId, axis: 'v' | 'h', dir: -1 | 1) {
    const next = axis === 'v' ? moveVertical(layout, id, dir, present) : moveHorizontal(layout, id, dir)
    void saveLayout(next)
  }

  function reset() {
    void clearLayout()
  }

  // Phone: the columns are `contents`, so the blocks flow as one column in
  // layout order. From lg: 2 columns (xl: 3). Default: focus + trackers |
  // Things + check-ins + Sunday | budget + export + progress chart.
  const colClass = ['contents lg:block', 'contents lg:block', 'contents lg:col-span-2 lg:block xl:col-span-1']

  return (
    <>
      {/* The live week has its engines in the glance line on the Life page. */}
      {readOnly && <AttentionLine plan={plan} />}
      {editing && (
        <div className="mb-3 flex justify-end gap-2">
          <Button variant="ghost" onClick={reset}>
            Ripristina
          </Button>
          <Button onClick={() => onEditingDone?.()}>Fatto</Button>
        </div>
      )}
      <div className="flex flex-col lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-6 xl:grid-cols-3">
        {layout.map((col, c) => (
          <div key={c} className={colClass[c]}>
            {col.map((id) =>
              blocks[id] ? (
                <Movable key={id} editing={editing && !readOnly} onMove={(axis, dir) => move(id, axis, dir)}>
                  {blocks[id]}
                </Movable>
              ) : null,
            )}
          </div>
        ))}
        {!readOnly && pending && <Snackbar label={pending.label} onUndo={confirmUndo} />}
      </div>
    </>
  )
}
