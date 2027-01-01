import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useSearchParams } from 'react-router-dom'
import { db } from '../../../lib/db'
import { useToday } from '../../../lib/useToday'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { EmptyState } from '../../../components/EmptyState'
import { PageHeader } from '../../../components/PageHeader'
import { SegmentedTabs } from '../../../components/SegmentedTabs'
import { SkeletonList } from '../../../components/Skeleton'
import { FOCUS_RING } from '../../../components/focus'
import { MUTED } from '../../../components/text'
import type { HabitDaysData } from '../../habits/habitDaysData'
import { useHabitDays } from '../../habits/useHabitDays'
import { readMoods } from '../insieme/loadInsieme'
import { ATTENTION_COLOR, ATTENTION_SHORT, monthOf, parseDayKey, weekKey } from '../model'
import { buildTimeline, monthAttention } from '../timeline/timeline'
import { buildChartPoints } from '../week/chartPoints'
import { habitWeekRows, liveHabitRatiosByWeek } from '../week/liveHabitRatios'
import { habitTallies, means, periodOf, periodRows, type Means, type PeriodKind } from './periods'

// Month, quarter and year in numbers (owner, 2027-01-01): progress, mood, areas and habits over the period,
// against the one before. Read from Dexie with the same readers as the Timeline and the month review.

const KINDS: { id: PeriodKind; label: string }[] = [
  { id: 'mese', label: 'Mese' },
  { id: 'trimestre', label: 'Trimestre' },
  { id: 'anno', label: 'Anno' },
]
const LINES: { key: keyof Means; label: string }[] = [
  { key: 'focus', label: 'Focus' },
  { key: 'habits', label: 'Abitudini' },
  { key: 'oggi', label: 'Oggi' },
  { key: 'mood', label: 'Umore' },
]
const it = (n: number) => String(n).replace('.', ',')
const show = (key: keyof Means, v: number | null) => (v === null ? '–' : key === 'mood' ? it(v) : `${v}%`)
const TITLE = 'text-sm font-medium text-slate-800 dark:text-slate-100'
const COLUMNS = 'grid grid-cols-[4rem_repeat(4,1fr)] items-center gap-1'

async function readStored() {
  const [weeks, entries, dayFocus, history, moods] = await Promise.all([
    db.lifeWeeks.toArray(),
    db.lifeEntries.toArray(),
    db.lifeDayFocus.toArray(),
    db.lifeEngineWeeks.toArray(),
    readMoods(),
  ])
  return { weeks, entries, dayFocus, history, moods: new Map(moods.map((m) => [m.week, m.mood])) }
}

/** Every week's numbers, whatever the period shown. */
function derive(
  { weeks, entries, dayFocus, history, moods }: Awaited<ReturnType<typeof readStored>>,
  { habits, checks, appsByWeek }: HabitDaysData,
  currentWeek: string,
  today: string,
) {
  const timeline = buildTimeline({ weeks, entries, leads: new Map(), currentWeek, history }).flatMap((m) => m.weeks)
  const mondays = timeline.map((w) => w.week).filter((w) => w <= currentWeek)
  const ratios = liveHabitRatiosByWeek(habits, checks, mondays, today, appsByWeek)
  return {
    timeline,
    first: mondays.at(-1),
    points: buildChartPoints(weeks, entries, currentWeek, weeks.length, dayFocus, ratios),
    habitRows: habitWeekRows(habits, checks, mondays, today, appsByWeek),
    moods,
  }
}

export function LifePeriods() {
  const today = useToday()
  const currentWeek = weekKey(parseDayKey(today))
  const [params, setParams] = useSearchParams()
  const vista = params.get('vista')
  const kind = KINDS.find((k) => k.id === vista)?.id ?? 'mese'
  const da = params.get('da')
  const current = monthOf(currentWeek)
  const month = da && /^\d{4}-(0[1-9]|1[0-2])$/.test(da) && da <= current ? da : current
  const go = (next: PeriodKind, m: string) => setParams({ vista: next, da: m }, { replace: true })

  const habitData = useHabitDays(today)
  const stored = useLiveQuery(readStored, [])
  const all = stored && habitData ? derive(stored, habitData, currentWeek, today) : undefined

  const period = periodOf(kind, month)
  const before = periodOf(kind, month, -1)
  const after = periodOf(kind, month, 1)
  const rows = periodRows(period, currentWeek)
  const weeksIn = new Set(rows.flatMap((r) => [...r.weeks]))

  const view = all && {
    now: means(all.points, all.moods, weeksIn),
    prev: means(all.points, all.moods, new Set(periodRows(before, currentWeek).flatMap((r) => [...r.weeks]))),
    rows: rows
      .map((r) => ({ ...r, means: means(all.points, all.moods, r.weeks) }))
      .filter((r) => LINES.some((l) => r.means[l.key] !== null)),
    areas: monthAttention(all.timeline.filter((w) => weeksIn.has(w.week))),
    habits: habitTallies(all.habitRows, weeksIn, currentWeek),
  }
  const empty = view && !view.areas && !view.habits.length && LINES.every((l) => view.now[l.key] === null)

  return (
    <div>
      <PageHeader
        emoji="📊"
        title="Mese, trimestre, anno"
        subtitle="Conta le settimane che iniziano di lunedì nel periodo."
        back={{ to: '/life', label: 'Life' }}
      />
      <div className="max-w-xl space-y-4">
        <SegmentedTabs label="Periodo" options={KINDS} value={kind} onChange={(k) => go(k, month)} />
        <div className="flex items-center justify-between gap-2">
          <Button
            variant="ghost"
            aria-label="Periodo precedente"
            disabled={!all?.first || monthOf(all.first) > before.months.at(-1)!}
            onClick={() => go(kind, before.months.at(-1)!)}
          >
            ‹
          </Button>
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">{period.label}</p>
          <Button
            variant="ghost"
            aria-label="Periodo successivo"
            disabled={after.months[0]! > current}
            onClick={() => go(kind, after.months[0]!)}
          >
            ›
          </Button>
        </div>
        {!view ? (
          <SkeletonList rows={3} rowClassName="h-24" />
        ) : empty ? (
          <EmptyState emoji="📊" title="Ancora nessun numero" hint="Arrivano da settimane, abitudini e Oggi." />
        ) : (
          <>
            <Card className="space-y-2">
              <p className={TITLE}>In breve</p>
              <div className="grid grid-cols-4 gap-2 text-center">
                {LINES.map(({ key, label }) => {
                  const now = view.now[key]
                  const prev = view.prev[key]
                  const d = now === null || prev === null ? null : Math.round((now - prev) * 10) / 10
                  return (
                    <div key={key}>
                      <p className="text-lg font-semibold text-slate-800 tabular-nums dark:text-slate-100">
                        {show(key, now)}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-300">{label}</p>
                      <p className={MUTED}>{d === null ? '' : d === 0 ? 'uguale' : `${d > 0 ? '+' : ''}${it(d)}`}</p>
                    </div>
                  )
                })}
              </div>
              <p className={MUTED}>
                Medie delle settimane con dati. In piccolo, la differenza con {before.label.toLowerCase()}. Umore da 1 a
                5.
              </p>
            </Card>

            <Card className="space-y-1">
              <p className={TITLE}>{kind === 'mese' ? 'Settimana per settimana' : 'Mese per mese'}</p>
              <div className={`${COLUMNS} text-center ${MUTED}`} aria-hidden>
                <span />
                {LINES.map((l) => (
                  <span key={l.key}>{l.label}</span>
                ))}
              </div>
              <ul>
                {view.rows.map((r) => (
                  <li key={r.key}>
                    <Link
                      to={kind === 'mese' ? `/life/timeline?week=${r.key}` : `/life/periodi?vista=mese&da=${r.key}`}
                      aria-label={`${r.label}: ${LINES.map((l) => `${l.label} ${show(l.key, r.means[l.key])}`).join(', ')}`}
                      className={`${COLUMNS} min-h-10 rounded-lg text-center text-sm text-slate-700 tabular-nums hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800 ${FOCUS_RING}`}
                    >
                      <span className="pl-1 text-left text-slate-500 dark:text-slate-400">{r.label}</span>
                      {LINES.map((l) => (
                        <span key={l.key}>{show(l.key, r.means[l.key])}</span>
                      ))}
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>

            {view.areas && (
              <Card className="space-y-2">
                <p className={TITLE}>Aree</p>
                <div className="flex h-4 overflow-hidden rounded bg-slate-200 dark:bg-slate-700" aria-hidden>
                  {view.areas.segments.map((s) => (
                    <span key={s.key} style={{ width: `${s.width}%` }} className={ATTENTION_COLOR[s.key]} />
                  ))}
                </div>
                <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                  {[...view.areas.segments]
                    .sort((a, b) => b.share - a.share)
                    .map((s) => (
                      <li key={s.key} className="flex items-center gap-1">
                        <span className={`inline-block size-2.5 rounded-sm ${ATTENTION_COLOR[s.key]}`} />
                        {ATTENTION_SHORT[s.key]} {s.share}%
                      </li>
                    ))}
                </ul>
                <p className={MUTED}>Dove è andata l’attenzione, media di {view.areas.weeks} settimane misurate.</p>
              </Card>
            )}

            {view.habits.length > 0 && (
              <Card className="space-y-1">
                <p className={TITLE}>Abitudini: settimane tenute</p>
                <ul>
                  {view.habits.map((h) => (
                    <li key={h.id}>
                      <Link
                        to={`/habits/${h.id}`}
                        className={`flex min-h-10 items-center gap-2 rounded-lg text-sm text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800 ${FOCUS_RING}`}
                      >
                        <span aria-hidden>{h.emoji}</span>
                        <span className="min-w-0 flex-1 break-words">{h.name}</span>
                        <span className="h-2 w-20 overflow-hidden rounded bg-slate-200 dark:bg-slate-700" aria-hidden>
                          <span
                            className="block h-full bg-(color:--accent-selected)"
                            style={{ width: `${(h.held / h.judged) * 100}%` }}
                          />
                        </span>
                        <span className="w-10 text-right tabular-nums">
                          {h.held}/{h.judged}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <p className={MUTED}>Solo settimane finite e con dati; quelle tenute al Minimo contano.</p>
              </Card>
            )}
          </>
        )}
      </div>
    </div>
  )
}
