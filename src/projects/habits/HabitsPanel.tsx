import { confirm } from '../../lib/confirm'
import { SectionTitle } from '../../components/SectionTitle'
import type { ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import type { Habit } from '../../lib/db'
import { Button } from '../../components/Button'
import { SkeletonList } from '../../components/Skeleton'
import { deleteHabit, setArchived, setDayCount, setDayLevel, setSlipCount } from '../../lib/habitSync'
import { runSafe } from '../../lib/runSafe'
import type { HabitDaysData } from './habitDaysData'
import { HabitLegend } from './HabitLegend'
import { HabitRecap } from './HabitRecap'
import { HabitSheets } from './HabitSheets'
import { habitPath } from './habitRoute'
import { useHabitSheets } from './useHabitSheets'
import { MAX_OPEN } from './habitStates'
import { tapHabit } from './habitTap'
import { HabitTodayTiles } from './HabitTodayTiles'
import { dayLevelOfState } from './habitLevelOptions'
import { Lifeboard } from './Lifeboard'
import { SegmentedTabs } from '../../components/SegmentedTabs'
import { HabitExpiring } from './HabitExpiring'
import { HabitCategories } from './HabitCategories'
import { expiringHabits } from './habitExpiry'
import { levelsProblem, toForm } from './habitFormDefaults'
import { HABIT_VIEWS, PAGE_TABS, VIEW_LABEL, type HabitView } from './habitViews'
import { HABIT_SORTS, useHabitSort } from './habitSort'

interface Props {
  /** From useHabitDays(today); undefined while loading. */
  data: HabitDaysData | undefined
  today: string
  /** From useHabitView, held by the caller. */
  view: HabitView
  /** Absent: one fixed view, just its tiles or recap, no tabs and no page extras (Life's Oggi and Settimana). */
  onView?: (next: HabitView) => void
  /** UR1: three tabs, the other views from the Habits page's ⋯ menu, even tiles. */
  compact?: boolean
  /** Shown instead of the tiles when there is no habit at all. */
  empty?: ReactNode
  /** What the Week / Month recap's “Open” does: go to the habit page (/habits) or open the quick sheet in place (Life). */
  recapOpens?: 'page' | 'sheet'
}

/** The Habits project's body: the views, the tiles, the legend, old habits and
 *  every sheet. Shared by the Habits page (`compact`) and Life. */
export function HabitsPanel({ data, today, view, onView, compact = false, empty, recapOpens = 'sheet' }: Props) {
  const [sheet, dispatch] = useHabitSheets()
  const location = useLocation()
  const navigate = useNavigate()

  const tap = (habit: Habit) =>
    void runSafe(async () => {
      if (!data) return
      const next = await tapHabit(habit, {
        state: data.states.get(habit.id)?.get(today) ?? 'open',
        count: data.counts.get(habit.id)?.get(today) ?? 0,
        slips: data.slips.get(habit.id)?.get(today) ?? 0,
        today,
      })
      if (next === 'sheet') dispatch({ kind: 'slip', id: habit.id }) // a slip needs its reason
      if (next === 'detail') dispatch({ kind: 'detail', id: habit.id }) // automatic: nothing to tap
    }, 'Salvataggio non riuscito')()

  async function removeHabit(habit: Habit) {
    const ok = await confirm({
      title: `Eliminare “${habit.name}”?`,
      body: 'Si cancella anche tutta la sua storia.',
      confirmLabel: 'Elimina',
      danger: true,
    })
    if (ok) void runSafe(deleteHabit, 'Eliminazione non riuscita')(habit)
  }

  const [sort, setSort] = useHabitSort()
  const active = data?.active ?? []
  const archived = data?.archived ?? []
  const expiringCount = expiringHabits(active, today).length
  const openHabit = (id: string) =>
    recapOpens === 'page'
      ? navigate(habitPath(id), { state: { from: `${location.pathname}${location.search}` } })
      : dispatch({ kind: 'detail', id })

  return (
    <div>
      {!onView ? null : compact && !PAGE_TABS.includes(view) ? (
        // A view from the ⋯ menu: its name and the way back, instead of tabs with none selected.
        <div className="mb-4 flex items-center gap-2">
          <Button variant="ghost" onClick={() => onView('today')}>
            ← Oggi
          </Button>
          <h2 className="text-lg font-semibold">{VIEW_LABEL[view]}</h2>
        </div>
      ) : (
        <SegmentedTabs
          label="Vista"
          options={(compact ? PAGE_TABS : HABIT_VIEWS).map((v) => ({
            id: v,
            label: (
              <span>
                {VIEW_LABEL[v]}
                {v === 'expiring' && expiringCount > 0 && (
                  <span className="ml-1 rounded-full bg-amber-200 px-1.5 text-xs text-amber-900 dark:bg-amber-800 dark:text-amber-100">
                    {expiringCount}
                  </span>
                )}
              </span>
            ),
          }))}
          value={view}
          onChange={onView}
          className="mb-6 flex gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1 dark:bg-slate-800"
        />
      )}

      {onView &&
        view === 'today' &&
        (() => {
          const missing = active.filter((h) => levelsProblem(toForm(h)) !== null)
          if (missing.length === 0) return null
          return (
            <details
              open={!compact}
              className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-3 text-sm dark:border-amber-800 dark:bg-amber-900/20"
              data-testid="levels-missing"
            >
              <summary className="cursor-pointer py-2.5 font-medium text-amber-900 dark:text-amber-200">
                {missing.length === 1 ? '1 abitudine' : `${missing.length} abitudini`} senza Minimo e Pieno precisi
              </summary>
              <div className="flex flex-wrap gap-x-3 pb-2">
                {missing.map((h) => (
                  <Link
                    key={h.id}
                    to={habitPath(h.id)}
                    state={{ from: `${location.pathname}${location.search}` }}
                    className="inline-flex min-h-10 items-center text-amber-800 underline decoration-dotted dark:text-amber-300"
                  >
                    {h.emoji} {h.name}
                  </Link>
                ))}
              </div>
            </details>
          )
        })()}

      {data === undefined ? (
        <SkeletonList rows={3} rowClassName="h-16" />
      ) : view === 'board' ? (
        <Lifeboard habits={data.habits} data={data.boardData} />
      ) : view === 'expiring' ? (
        <HabitExpiring habits={active} states={data.states} today={today} onOpen={openHabit} />
      ) : view === 'categories' ? (
        <HabitCategories habits={data.habits} states={data.states} today={today} onOpen={openHabit} />
      ) : view !== 'today' && active.length > 0 ? (
        <HabitRecap
          key={view}
          kind={view === 'month' ? 'month' : 'week'}
          habits={active}
          states={data.states}
          notes={data.notes}
          counts={data.counts}
          slips={data.slips}
          apps={data.appsByWeek}
          today={today}
          onOpen={openHabit}
          onTapToday={tap}
          onSetCount={(habit, day, n) => void runSafe(setDayCount, 'Salvataggio non riuscito')(habit.id, day, n)}
          onSetSlips={(habit, day, n) => void runSafe(setSlipCount, 'Salvataggio non riuscito')(habit.id, day, n)}
          onSetDay={(habit, day, state, reason) =>
            void runSafe(setDayLevel, 'Salvataggio non riuscito')(
              habit.id,
              day,
              dayLevelOfState(state),
              undefined,
              reason,
            )
          }
        />
      ) : active.length === 0 && archived.length === 0 ? (
        empty
      ) : (
        <div className="space-y-6">
          {active.length > 0 && (
            <section>
              {onView && (
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <SectionTitle>
                    Oggi · {data.doneToday}/{active.length} fatte
                  </SectionTitle>
                  {!compact && (
                    <SegmentedTabs
                      label="Ordina"
                      kind="choice"
                      variant="joined"
                      className="flex w-44"
                      options={HABIT_SORTS.map((o) => ({ id: o.key, label: <span title={o.hint}>{o.label}</span> }))}
                      value={sort}
                      onChange={setSort}
                    />
                  )}
                </div>
              )}
              <HabitTodayTiles
                data={data}
                today={today}
                habits={active}
                dispatch={dispatch}
                sort={compact ? 'alpha' : sort}
                compact={compact}
              />
              {onView && (
                <>
                  <p className="mt-2 text-xs text-slate-500">
                    Tocca = Pieno. Tieni premuto = Minimo, Over, riposo o saltato. ⋯ = scheda rapida e “Apri dettaglio”.
                    {active.length > MAX_OPEN &&
                      ` ${active.length} aperte: oltre ${MAX_OPEN} non se ne finisce nessuna. Ne chiudi una?`}
                  </p>
                  <HabitLegend />
                </>
              )}
            </section>
          )}

          {onView && archived.length > 0 && (
            <details className="rounded-xl border border-dashed border-slate-300 p-3 dark:border-slate-700">
              <summary className="cursor-pointer text-sm font-medium text-slate-500 dark:text-slate-400">
                Abitudini archiviate · {archived.length} (la storia resta sulla Board)
              </summary>
              <ul className="mt-3 space-y-2">
                {archived.map((habit) => (
                  <li
                    key={habit.id}
                    className="flex min-h-12 items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 dark:border-slate-800 dark:bg-slate-800/30"
                  >
                    <Link
                      to={habitPath(habit.id)}
                      state={{ from: `${location.pathname}${location.search}` }}
                      className="flex min-h-10 min-w-0 flex-1 items-center truncate text-slate-500 hover:underline dark:text-slate-400"
                    >
                      <span className="mr-2">{habit.emoji}</span>
                      {habit.name}
                    </Link>
                    <Button
                      variant="ghost"
                      onClick={() => void runSafe(setArchived, 'Ripristino non riuscito')(habit, false)}
                    >
                      Ripristina
                    </Button>
                    <Button variant="danger" onClick={() => removeHabit(habit)}>
                      Elimina
                    </Button>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      )}

      {data && <HabitSheets data={data} today={today} sheet={sheet} dispatch={dispatch} />}
    </div>
  )
}
