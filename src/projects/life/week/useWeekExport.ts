import { readHabits } from '../../habits/readHabitChecks'
import { useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type LifeEntry, type LifePlan } from '../../../lib/db'
import { addDays } from '../../../lib/dates'
import { useToday } from '../../../lib/useToday'
import { categoryLabel } from '../../events/model'
import { usePlannedEvents } from '../../events/usePlanned'
import { appLimitsOf, limitedApps } from '../../habits/habitMeasure'
import { recapPeriod } from '../../habits/habitRecapData'
import { useHabitDays } from '../../habits/useHabitDays'
import { buildExportMarkdown, exportEntries, SCREEN_IDS, summarizeWeek } from '../model'
import { screenDaysIn, screenExportLines } from '../model/screenDays'
import { lifeHabitsFor } from './lifeHabits'
import { weekScreen } from './screenTime'
import { useWeekLearning } from './useWeekLearning'

/** The week markdown with the measured screen block appended before the raw JSON block (or at the end). */
function withScreen(md: string, screen: string): string {
  if (!screen) return md
  const at = md.lastIndexOf('<details>\n<summary>JSON</summary>')
  return at >= 0 ? `${md.slice(0, at)}${screen}\n${md.slice(at)}` : `${md}\n${screen}`
}

/** Everything the week export takes straight from Dexie, in one read. */
async function readWeek(week: string, today: string) {
  const [all, meals, prefs, screen, habits, engineWeek] = await Promise.all([
    db.lifeEntries.toArray(),
    db.meals.where('day').between(week, addDays(week, 6), true, true).toArray(),
    db.eventPrefs.get('prefs'),
    db.lifeScreenDays.where('id').between(week, addDays(week, 6), true, true).toArray(),
    readHabits(today),
    db.lifeEngineWeeks.get(week),
  ])
  return { week, entries: exportEntries(all, week), meals, prefs, screen, habits, engineWeek: engineWeek ?? null }
}

/**
 * The week export (Markdown), ready before the tap: undefined until every part of it is loaded, so no section
 * is ever missing without a word, and the copy stays inside the tap (iOS refuses a clipboard write after a wait).
 */
export function useWeekExport(plan: LifePlan): string | undefined {
  const week = plan.week
  const today = useToday()
  const habitData = useHabitDays(today)
  // Next week's saved and "Ci vado" events (events' own reader).
  const events = usePlannedEvents(addDays(week, 7), addDays(week, 13))
  const learning = useWeekLearning(week, 'started')
  const rows = useLiveQuery(() => readWeek(week, today), [week, today])
  return useMemo(() => {
    if (!habitData || !events || !learning || !rows || rows.week !== week) return undefined
    const days = screenDaysIn(rows.screen, week, addDays(week, 6))
    // Where the week is measured the typed answers stay out: one number, the measured one.
    const typed = summarizeWeek(plan, rows.entries, today).screen
    const measured = weekScreen(typed, days, limitedApps(rows.habits)).source === 'measured'
    const entries: LifeEntry[] = measured
      ? rows.entries.filter((e) => !(e.kind === 'sunday' && SCREEN_IDS.has(e.ref)))
      : rows.entries
    const md = buildExportMarkdown(
      plan,
      entries,
      today,
      rows.meals,
      { events, favouriteCategories: (rows.prefs?.favouriteCategories ?? []).map(categoryLabel) },
      learning,
      lifeHabitsFor(habitData, recapPeriod('week', week), today),
      rows.engineWeek,
    )
    return withScreen(md, screenExportLines(days, appLimitsOf(rows.habits)).join('\n'))
  }, [plan, week, today, habitData, events, learning, rows])
}
