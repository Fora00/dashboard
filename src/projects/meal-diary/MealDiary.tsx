import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type MealEntry } from '../../lib/db'
import { dayKey } from '../../lib/dates'
import { useToday } from '../../lib/useToday'
import { deleteMeal, restoreMeal, sync } from '../../lib/mealDiarySync'
import { useUndoSnackbar } from '../../lib/useUndoSnackbar'
import { Card } from '../../components/Card'
import { CollapsibleSection } from '../../components/CollapsibleSection'
import { EmptyState } from '../../components/EmptyState'
import { FOCUS_RING } from '../../components/focus'
import { PageHeader } from '../../components/PageHeader'
import { Snackbar } from '../../components/Snackbar'
import { SkeletonList } from '../../components/Skeleton'
import { recipesInMeal } from '../cucina/recipes'
import { MealComposer } from './MealComposer'
import { mealCounts } from './mealCounts'
import { MealCounts } from './MealCountsCard'
import { DayTotalsLine } from './MealParts'
import { MealRow } from './MealRow'
import { dayLabel, groupByDay } from './model'
import { averageOfFullDays, lastDays } from './nutrition'
import { NutritionTrends } from './NutritionTrends'

// Meal Diary: one line of text per entry; calories and macros come later from /meal-reconcile. UR1 (2026-12-23):
// today and yesterday are open, older days are closed rows with their total; counts and chart share one Andamento card.

export function MealDiary() {
  const today = useToday()
  // Day-granular: local noon of today, so memos keyed on it only change at midnight.
  const now = useMemo(() => new Date(`${today}T12:00:00`), [today])
  const entries = useLiveQuery(() => db.meals.toArray())
  const recipes = useLiveQuery(() => db.cucinaRecipes.toArray())
  const { pending, trigger, confirmUndo } = useUndoSnackbar()
  const groups = useMemo(() => groupByDay(entries ?? []), [entries])
  const { toEstimate, toEstimateDays } = useMemo(() => mealCounts(entries ?? [], today), [entries, today])

  // Days whose state the user flipped from the default (open since yesterday, closed before).
  const [flipped, setFlipped] = useState<ReadonlySet<string>>(new Set())
  const yesterday = dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1))
  const isOpen = (d: string) => d >= yesterday !== flipped.has(d)
  const toggleDay = (d: string) =>
    setFlipped((prev) => {
      const next = new Set(prev)
      if (!next.delete(d)) next.add(d)
      return next
    })

  // Opens every day with an entry still without calories and goes to the newest one.
  function showToEstimate() {
    setFlipped((prev) => {
      const next = new Set(prev)
      for (const d of toEstimateDays) {
        if (d >= yesterday) next.delete(d)
        else next.add(d)
      }
      return next
    })
    const first = toEstimateDays[0]
    if (first) document.getElementById(`day-${first}`)?.scrollIntoView({ block: 'start' })
  }

  async function remove(entry: MealEntry) {
    await deleteMeal(entry.id)
    trigger(`"${entry.text}" eliminato`, () => restoreMeal(entry))
  }

  return (
    <div>
      <PageHeader sync={sync} emoji="🍽️" title="Meal Diary" />
      <MealComposer today={today} now={now} entries={entries ?? []} recipes={recipes ?? []} />

      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-6 xl:grid-cols-[minmax(0,1fr)_26rem]">
        <div className="min-w-0">
          {toEstimate > 0 && (
            <button
              type="button"
              onClick={showToEstimate}
              data-testid="meals-to-estimate"
              className={`mb-1 min-h-10 rounded text-left text-xs font-medium text-amber-700 underline underline-offset-4 dark:text-amber-300 ${FOCUS_RING}`}
            >
              {toEstimate === 1 ? '1 voce senza calorie: mostrala' : `${toEstimate} voci senza calorie: mostrale`}
            </button>
          )}
          {entries === undefined ? (
            <SkeletonList rows={4} rowClassName="h-12" />
          ) : groups.length === 0 ? (
            <EmptyState emoji="🍽️" title="Ancora niente" hint="Scrivi cosa hai mangiato e tocca Aggiungi." />
          ) : (
            <div className="space-y-3">
              {groups.map((g) => {
                const open = isOpen(g.day)
                return (
                  <section key={g.day} id={`day-${g.day}`} className="scroll-mt-20" aria-label={dayLabel(g.day, now)}>
                    <div className="flex flex-wrap items-center justify-between gap-x-3">
                      <h2 className="text-sm font-medium text-slate-600 dark:text-slate-300">
                        <button
                          type="button"
                          onClick={() => toggleDay(g.day)}
                          aria-expanded={open}
                          className="flex min-h-10 min-w-10 items-center gap-1.5"
                        >
                          <span aria-hidden="true" className="text-xs">
                            {open ? '▾' : '▸'}
                          </span>
                          {dayLabel(g.day, now)}
                        </button>
                      </h2>
                      <DayTotalsLine entries={g.entries} />
                    </div>
                    {open && (
                      <Card className="!p-0">
                        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                          {g.entries.map((entry) => (
                            <MealRow
                              key={entry.id}
                              entry={entry}
                              recipes={recipesInMeal(entry.text, recipes ?? [])}
                              onDelete={(e) => void remove(e)}
                            />
                          ))}
                        </ul>
                      </Card>
                    )}
                  </section>
                )
              })}
            </div>
          )}
        </div>
        {entries !== undefined && entries.length > 0 && (
          <div className="mt-6 lg:sticky lg:top-6 lg:mt-0">
            <Trends entries={entries} now={now} />
          </div>
        )}
      </div>

      {pending && <Snackbar label={pending.label} onUndo={confirmUndo} />}
    </div>
  )
}

/** Andamento: chart and counts in one card, closed on the phone and open where there is room beside the list. */
function Trends({ entries, now }: { entries: MealEntry[]; now: Date }) {
  const [open, setOpen] = useState(() => window.matchMedia('(min-width: 1024px)').matches)
  const avg = useMemo(() => averageOfFullDays(lastDays(entries, now, 7, dayKey), dayKey(now)), [entries, now])
  return (
    <CollapsibleSection
      title="Andamento"
      summary={avg ? `media 7 giorni: ${avg.kcal} kcal` : ''}
      open={open}
      onToggle={() => setOpen(!open)}
      readOnly={false}
    >
      <div className="space-y-5">
        <NutritionTrends entries={entries} now={now} />
        <MealCounts entries={entries} now={now} />
      </div>
    </CollapsibleSection>
  )
}
