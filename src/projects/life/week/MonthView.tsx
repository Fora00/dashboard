import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type LifeEntry, type LifeWeek } from '../../../lib/db'
import { Button } from '../../../components/Button'
import { useFlash } from '../../../lib/useFlash'
import { Card } from '../../../components/Card'
import { Fold, FOLD_CARD } from '../../../components/Fold'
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
import {
  addDays,
  monthExportFileName,
  monthProposals,
  mondaysOf,
  notesMarkdown,
  proposalsMarkdown,
  VERDICT_IT,
  type MonthHabit,
  type MonthHabitWeek,
} from '../model'
import { saveTextFile } from '../../../lib/share'
import { useUndoSnackbar } from '../../../lib/useUndoSnackbar'
import { Snackbar } from '../../../components/Snackbar'
import { NotesForLater } from './NotesForLater'
import { loadInsieme } from '../insieme/loadInsieme'
import { insiemeMarkdown } from '../insieme/insiemeData'
import { Link } from 'react-router-dom'
import { lifeHabitsFor } from './lifeHabits'
import { buildChartPoints } from './chartPoints'
import { liveHabitRatiosByWeek } from './liveHabitRatios'
import { recapMonths } from './monthRecap'
import { RecapItems } from './RecapSection'
import { EnginesSection } from './EnginesSection'
import { ScreenTimeChart } from './ScreenTimeChart'
import { ScreenMeasuredView } from '../screen/ScreenMeasuredView'
import { screenDaysIn, screenExportLines } from '../model/screenDays'
import { appLimitsOf } from '../../habits/habitMeasure'
import { dayLabelIt, monthLabelIt } from '../timeline/timeline'
import { HabitRecap } from '../../habits/HabitRecap'
import { recapPeriod } from '../../habits/habitRecapData'
import type { HabitDaysData } from '../../habits/habitDaysData'
import { HabitSheets } from '../../habits/HabitSheets'
import { useHabitSheets } from '../../habits/useHabitSheets'
import { useHabitDays } from '../../habits/useHabitDays'

const monthName = monthLabelIt
/** '2026-10-29' → '29 ott'. */
const shortDay = dayLabelIt

// `label` is also the line's name in the /month export: kept as it was.
const LINES = [
  { key: 'focus', label: 'Focus', it: 'Focus' },
  { key: 'habits', label: 'Habits', it: 'Abitudini' },
  { key: 'oggi', label: 'Oggi', it: 'Oggi' },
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
    <>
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
    </>
  )
}

/** Month check ("Rivedi il mese", opened from the Timeline): what the month
 * said per habit (the Habits page), the progress lines against last month,
 * screen time, the Life Engines audit and the monthly question. Read-only
 * except the Engines (scores, lead, iceberg: lifeEngines); the go up / stay /
 * go down decision is not stored here (it lives in ~/life and Things, taken
 * with `/month`). The month's attention bars are in the Timeline itself. */
export function MonthView({
  weeks,
  today,
  initialMonth,
  onBack,
  backLabel = '← Timeline',
}: {
  weeks: LifeWeek[] | undefined
  today: string
  /** 'YYYY-MM' shown first; the current month when absent. */
  initialMonth?: string
  onBack: () => void
  backLabel?: string
}) {
  const entries = useLiveQuery<LifeEntry[]>(() => db.lifeEntries.toArray(), [])
  const dayFocus = useLiveQuery(() => db.lifeDayFocus.toArray(), [])
  const habitData = useHabitDays(today)
  const { pending: undoPending, trigger, confirmUndo } = useUndoSnackbar()
  const liveHabits = habitData?.active.length ?? 0
  const [picked, setPicked] = useState<string | null>(initialMonth ?? null)
  const [copied, flashCopied] = useFlash(2000)
  const [saved, flashSaved] = useFlash(2000)
  const [copyFailed, setCopyFailed] = useState(false)

  const loading = weeks === undefined || entries === undefined
  // The export needs all of it: until then its buttons wait, so no section is missing without a word.
  const exportReady = !loading && dayFocus !== undefined && habitData !== undefined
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
  const weekOfToday = weekKey(parseDayKey(today))
  const recap = loading ? undefined : recapMonths(weeks).find((m) => m.month === month)
  const criteria = (recap?.items ?? []).filter((i) => i.criterion && !i.closed)
  const hasLines = LINES.some((l) => lineMean(points, month, l.key) !== null)

  // OF6: the draft per habit (complete weeks of this month vs their weekly target), shown below and exported.
  function draft(): ReturnType<typeof monthProposals> {
    if (!habitData) return []
    const habits = lifeHabitsFor(habitData, recapPeriod('month', `${month}-01`), today)
    const weeksOf = mondaysOf(month, today).map((week) => ({
      week,
      partial: addDays(week, 6) > today,
      habits: lifeHabitsFor(habitData, recapPeriod('week', week), today),
    }))
    return monthProposals(habits, weeksOf, lifeHabitsFor(habitData, recapPeriod('month', `${prev}-01`), today))
  }
  const proposals = report ? draft() : []

  async function buildMonthExport(): Promise<string | null> {
    if (!report || !exportReady) return null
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
    const [screenRows, allHabits] = await Promise.all([db.lifeScreenDays.toArray(), db.habits.toArray()])
    const last = new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0).getDate()
    const screenMd = screenExportLines(
      screenDaysIn(screenRows, `${month}-01`, `${month}-${String(last).padStart(2, '0')}`),
      appLimitsOf(allHabits),
    ).join('\n')
    const notesMd = notesMarkdown(await db.lifeEntries.filter((e) => e.kind === 'note').toArray(), 'mese')
    const ins = await loadInsieme(today, report.upTo)
    const insMd = insiemeMarkdown(ins.pairings, `${ins.from} to ${report.upTo}`)
    const props = proposalsMarkdown(
      monthProposals(habits, habitWeeks, lifeHabitsFor(habitData, recapPeriod('month', `${prev}-01`), today)),
    )
    return `${buildMonthMarkdown(report, lines, habits, habitWeeks)}${props ? `\n${props}` : ''}${screenMd ? `\n${screenMd}` : ''}${notesMd ? `\n${notesMd}` : ''}${insMd ? `\n${insMd}` : ''}\n${buildEnginesMarkdown(month, engineRows, prevEngineRows, live)}`
  }

  async function exportMonth() {
    const md = await buildMonthExport()
    if (md === null) return
    try {
      await navigator.clipboard.writeText(md)
      setCopyFailed(false)
      flashCopied()
    } catch {
      // Clipboard unavailable (iOS may refuse it after the wait): "Salva come file" still works.
      setCopyFailed(true)
    }
  }

  // OF3: the month as a file (iPhone: AirDrop / Save to Files; desktop: download).
  async function saveMonthFile() {
    const md = await buildMonthExport()
    if (md === null) return
    try {
      const outcome = await saveTextFile(md, monthExportFileName(month), { title: `Life month ${month}` })
      if (outcome !== 'cancelled') flashSaved()
    } catch {
      // nothing more to do: the copy button still works
    }
  }

  return (
    <div>
      <PageHeader emoji="🧭" title="Mese">
        <Button variant="ghost" onClick={onBack}>
          {backLabel}
        </Button>
      </PageHeader>
      {loading || !report ? (
        <SkeletonList rows={3} rowClassName="h-24" />
      ) : (
        <div className="max-w-xl space-y-4">
          <div className="flex items-center justify-between gap-2">
            <Button
              variant="ghost"
              aria-label="Mese precedente"
              disabled={at <= 0}
              onClick={() => setPicked(months[at - 1]!)}
            >
              ‹
            </Button>
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">{monthName(month)}</p>
            <Button
              variant="ghost"
              aria-label="Mese successivo"
              disabled={at >= months.length - 1}
              onClick={() => setPicked(months[at + 1]!)}
            >
              ›
            </Button>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {report.partial ? `1–${shortDay(report.upTo)}, il mese non è finito.` : `Tutto ${monthName(month)}.`} Le
            abitudini sono quelle della pagina Abitudini
            {month >= '2027-01' ? ', e contano le settimane che iniziano di lunedì in questo mese' : ''}.
          </p>

          {hasLines && (
            <Card className="space-y-2">
              <p className="text-sm font-medium text-slate-800 dark:text-slate-100">In breve</p>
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
                      <p className="text-xs text-slate-600 dark:text-slate-300">{l.it}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {delta === null
                          ? ''
                          : delta === 0
                            ? 'come ' + shortDay(`${prev}-01`).slice(-3)
                            : `${delta > 0 ? '+' : ''}${delta} vs ${shortDay(`${prev}-01`).slice(-3)}`}
                      </p>
                    </div>
                  )
                })}
              </div>
            </Card>
          )}

          <div className={FOLD_CARD}>
            {liveHabits > 0 && (
              <Fold title="✅ Abitudini, giorno per giorno" summary={String(liveHabits)}>
                <HabitsMonthCard month={month} today={today} data={habitData} />
              </Fold>
            )}
            <Fold title="📱 Tempo schermo">
              <div className="space-y-3">
                {weeks && entries && (
                  <ScreenTimeChart weeks={weeks} entries={entries} currentWeek={weekKey(parseDayKey(today))} />
                )}
                <ScreenMeasuredView mode="month" month={month} />
              </div>
            </Fold>
          </div>

          {liveHabits ? null : (
            <EmptyState
              emoji="🔎"
              title="Nessun dato sulle abitudini questo mese"
              hint="Lo riempiono le abitudini (la pagina Abitudini)."
            />
          )}

          <EnginesSection month={month} prevMonth={prev} prevLabel={shortDay(`${prev}-01`).slice(-3)} />

          {criteria.length > 0 && <RecapItems week={recap!.week} items={criteria} />}

          <Card className="space-y-2 text-sm">
            <p className="font-medium text-slate-800 dark:text-slate-100">📝 Note per il mese</p>
            <NotesForLater week={weekOfToday} target="mese" trigger={trigger} />
          </Card>

          <Card className="space-y-1 text-sm">
            <p className="font-medium text-slate-800 dark:text-slate-100">Salire, restare o scendere?</p>
            <p className="text-slate-600 dark:text-slate-300">
              {criteria.length > 0 ? 'Guarda i criteri qui sopra, poi decidi.' : 'Nessun criterio scritto questo mese.'}{' '}
              Lancia <span className="font-medium">/month</span> in Claude Code per passare ogni abitudine con i numeri.
              La decisione non si salva qui.
            </p>
            {proposals.length > 0 && (
              <div className="space-y-1 pt-1">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Bozza, decidi tu</p>
                <ul className="space-y-1">
                  {proposals.map((p) => (
                    <li key={p.key} className="text-slate-700 dark:text-slate-200">
                      <span>
                        {p.emoji} {p.name}:{' '}
                      </span>
                      <span className="font-medium">
                        {VERDICT_IT[p.verdict]}
                        {p.hint ? ' (indizio)' : ''}
                      </span>
                      <span className="block text-xs text-slate-500 dark:text-slate-400">{p.why}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Cosa va insieme nei tuoi dati:{' '}
              <Link to="/life/insieme" className="underline underline-offset-2">
                🔗 Insieme
              </Link>
            </p>
            <div className="flex flex-wrap gap-2">
              <Button variant="ghost" disabled={!exportReady} onClick={exportMonth}>
                {copied ? 'Copiato ✓' : 'Esporta il mese per /month'}
              </Button>
              <Button variant="ghost" disabled={!exportReady} onClick={saveMonthFile}>
                {saved ? 'Salvato ✓' : '💾 Salva come file'}
              </Button>
            </div>
            {copyFailed && (
              <p role="status" className="text-xs text-amber-700 dark:text-amber-300">
                Copia non riuscita: usa «Salva come file».
              </p>
            )}
          </Card>
        </div>
      )}
      {undoPending && <Snackbar label={undoPending.label} onUndo={confirmUndo} />}
    </div>
  )
}
