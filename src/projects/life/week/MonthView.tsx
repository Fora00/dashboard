import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type LifeEntry, type LifeWeek } from '../../../lib/db'
import { Button } from '../../../components/Button'
import { useFlash } from '../../../lib/useFlash'
import { Card } from '../../../components/Card'
import { EmptyState } from '../../../components/EmptyState'
import { PageHeader } from '../../../components/PageHeader'
import { SkeletonList } from '../../../components/Skeleton'
import {
  addMonths,
  buildEnginesMarkdown,
  buildMonthMarkdown,
  buildMonthReport,
  monthOf,
  weekKey,
  parseDayKey,
} from '../model'
import { addDays, mondaysOf, type MonthHabit, type MonthHabitWeek } from '../model'
import { lifeHabitsFor } from './lifeHabits'
import { buildChartPoints } from './chartPoints'
import { liveHabitRatiosByWeek } from './liveHabitRatios'
import { recapMonths } from './monthRecap'
import { RecapItems } from './RecapSection'
import { AttentionCard } from './AttentionCard'
import { EnginesSection } from './EnginesSection'
import { HabitRecap } from '../../habits/HabitRecap'
import { recapPeriod } from '../../habits/habitRecapData'
import type { HabitDaysData } from '../../habits/habitDaysData'
import { HabitSheets } from '../../habits/HabitSheets'
import { useHabitSheets } from '../../habits/useHabitSheets'
import { useHabitDays } from '../../habits/useHabitDays'

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

function monthName(m: string): string {
  return `${MONTHS[Number(m.slice(5, 7)) - 1] ?? m} ${m.slice(0, 4)}`
}

/** '2026-10-29' → '29 Oct'. */
function shortDay(day: string): string {
  return `${Number(day.slice(8, 10))} ${(MONTHS[Number(day.slice(5, 7)) - 1] ?? '').slice(0, 3)}`
}

const LINES = [
  { key: 'focus', label: 'Focus' },
  { key: 'habits', label: 'Habits' },
  { key: 'oggi', label: 'Oggi' },
  { key: 'casa', label: 'Casa' },
] as const

/** Mean of a chart line over the weeks starting in the month; null with no value. */
function lineMean(
  points: ReturnType<typeof buildChartPoints>,
  month: string,
  key: (typeof LINES)[number]['key'],
): number | null {
  const vals = points.filter((p) => monthOf(p.week) === month).flatMap((p) => (p[key] === null ? [] : [p[key]!]))
  return vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : null
}

/** The live Habits project for the picked month, read-only: the same month
 *  recap as on the Habits page; Open shows the habit's detail in place.
 */
function HabitsMonthCard({ month, today, data }: { month: string; today: string; data: HabitDaysData | undefined }) {
  const [sheet, dispatch] = useHabitSheets()
  if (!data || data.active.length === 0) return null
  return (
    <Card>
      <HabitRecap
        kind="month"
        anchor={`${month}-01`}
        habits={data.active}
        states={data.states}
        notes={data.notes}
        counts={data.counts}
        slips={data.slips}
        apps={data.appsByWeek}
        today={today}
        onOpen={(id) => dispatch({ kind: 'detail', id })}
      />
      <HabitSheets data={data} today={today} sheet={sheet} dispatch={dispatch} />
    </Card>
  )
}

/** Month check: what the month said per habit (the Habits page), the
 * progress lines against last month, the Life Engines audit and the monthly
 * question. Read-only except the Engines (scores, lead, iceberg: lifeEngines);
 * the go up / stay / go down decision is not stored here (it lives in ~/life
 * and Things, taken with `/month`). */
export function MonthView({
  weeks,
  today,
  onBack,
}: {
  weeks: LifeWeek[] | undefined
  today: string
  onBack: () => void
}) {
  const entries = useLiveQuery<LifeEntry[]>(() => db.lifeEntries.toArray(), [])
  const dayFocus = useLiveQuery(() => db.lifeDayFocus.toArray(), [])
  const habitData = useHabitDays(today)
  const liveHabits = habitData?.active.length ?? 0
  const [picked, setPicked] = useState<string | null>(null)
  const [copied, flashCopied] = useFlash(2000)

  const loading = weeks === undefined || entries === undefined
  const thisMonth = monthOf(today)
  const months = loading
    ? []
    : [...new Set([thisMonth, ...weeks.map((w) => monthOf(w.week)), ...recapMonths(weeks).map((m) => m.month)])]
        .filter((m) => m <= thisMonth)
        .sort()
  const month = picked && months.includes(picked) ? picked : thisMonth
  const at = months.indexOf(month)

  const report = loading ? null : buildMonthReport(month, today)
  const points = loading
    ? []
    : buildChartPoints(
        weeks,
        entries,
        weekKey(parseDayKey(today)),
        60,
        dayFocus ?? [],
        liveHabitRatiosByWeek(
          habitData?.habits ?? [],
          habitData?.checks ?? [],
          weeks.map((w) => w.week),
          today,
          habitData?.appsByWeek,
        ),
      )
  const prev = addMonths(month, -1)
  const recap = loading ? undefined : recapMonths(weeks).find((m) => m.month === month)
  const criteria = (recap?.items ?? []).filter((i) => i.criterion && !i.closed)
  const hasLines = LINES.some((l) => lineMean(points, month, l.key) !== null)

  async function exportMonth() {
    if (!report) return
    const lines = LINES.map((l) => ({
      label: l.label,
      now: lineMean(points, month, l.key),
      before: lineMean(points, prev, l.key),
    }))
    const live = habitData?.active ?? []
    const habits: MonthHabit[] = lifeHabitsFor(habitData, recapPeriod('month', `${month}-01`), today)
    const habitWeeks: MonthHabitWeek[] = mondaysOf(month, today).map((week) => ({
      week,
      partial: addDays(week, 6) > today,
      habits: lifeHabitsFor(habitData, recapPeriod('week', week), today),
    }))
    const [engineRows, prevEngineRows] = await Promise.all([
      db.lifeEngines.where('month').equals(month).toArray(),
      db.lifeEngines.where('month').equals(prev).toArray(),
    ])
    const md = `${buildMonthMarkdown(report, lines, habits, habitWeeks)}\n${buildEnginesMarkdown(month, engineRows, prevEngineRows, live)}`
    try {
      await navigator.clipboard.writeText(md)
      flashCopied()
    } catch {
      // clipboard unavailable: nothing to fall back to here
    }
  }

  return (
    <div>
      <PageHeader emoji="🧭" title="Month" subtitle="How the month went, to decide go up, stay or go down.">
        <Button variant="ghost" onClick={onBack}>
          ← This week
        </Button>
      </PageHeader>
      {loading || !report ? (
        <SkeletonList rows={3} rowClassName="h-24" />
      ) : (
        <div className="max-w-xl space-y-4">
          <div className="flex items-center justify-between gap-2">
            <Button variant="ghost" disabled={at <= 0} onClick={() => setPicked(months[at - 1]!)}>
              ‹
            </Button>
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">{monthName(month)}</p>
            <Button variant="ghost" disabled={at >= months.length - 1} onClick={() => setPicked(months[at + 1]!)}>
              ›
            </Button>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {report.partial ? `1–${shortDay(report.upTo)}, month not over yet.` : `All of ${monthName(month)}.`} Habits
            are live from the Habits page.
          </p>

          {hasLines && (
            <Card className="space-y-2">
              <p className="text-sm font-medium text-slate-800 dark:text-slate-100">At a glance</p>
              <div className="grid grid-cols-4 gap-2 text-center">
                {LINES.map((l) => {
                  const now = lineMean(points, month, l.key)
                  const before = lineMean(points, prev, l.key)
                  const delta = now !== null && before !== null ? now - before : null
                  return (
                    <div key={l.key}>
                      <p className="text-lg font-semibold text-slate-800 dark:text-slate-100">
                        {now === null ? '–' : `${now}%`}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-300">{l.label}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {delta === null
                          ? ''
                          : delta === 0
                            ? 'as ' + shortDay(`${prev}-01`).slice(-3)
                            : `${delta > 0 ? '+' : ''}${delta} vs ${shortDay(`${prev}-01`).slice(-3)}`}
                      </p>
                    </div>
                  )
                })}
              </div>
            </Card>
          )}

          <HabitsMonthCard month={month} today={today} data={habitData} />

          {liveHabits ? null : (
            <EmptyState emoji="🔎" title="No habit data this month" hint="Habits (the Habits page) fill this in." />
          )}

          {weeks && <AttentionCard weeks={weeks} month={month} currentWeek={weekKey(parseDayKey(today))} />}

          <EnginesSection month={month} prevMonth={prev} prevLabel={shortDay(`${prev}-01`).slice(-3)} />

          {criteria.length > 0 && <RecapItems week={recap!.week} items={criteria} />}

          <Card className="space-y-1 text-sm">
            <p className="font-medium text-slate-800 dark:text-slate-100">Go up, stay, or go down?</p>
            <p className="text-slate-600 dark:text-slate-300">
              {criteria.length > 0 ? 'Look at the criteria above, then decide.' : 'No written criteria this month.'} Run{' '}
              <span className="font-medium">/month</span> in Claude Code to go through each habit with the numbers. The
              decision is not saved here.
            </p>
            <Button variant="ghost" onClick={exportMonth}>
              {copied ? 'Copied ✓' : 'Export month for /month'}
            </Button>
          </Card>
        </div>
      )}
    </div>
  )
}
