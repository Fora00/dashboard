import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type LifeEntry, type LifeWeek } from '../../../lib/db'
import { Card } from '../../../components/Card'
import { buildChartPoints } from './chartPoints'
import { liveHabitRatiosByWeek } from './liveHabitRatios'
import { useAppsByWeek } from '../../habits/useHabitDays'
import { readHabitChecks, readHabits } from '../../habits/readHabitChecks'
import { everHad } from '../../habits/habitVersions'
import { isSlipMeasure } from '../../habits/habitMealDiary'
import { useToday } from '../../../lib/useToday'

const W = 320
const H = 130
const PAD_L = 30
const PAD_T = 8
const MAX_WEEKS = 12
const SERIES = [
  { key: 'focus', label: 'Focus', stroke: 'stroke-sky-400', fill: 'fill-sky-400', text: 'text-sky-500' },
  { key: 'habits', label: 'Abitudini', stroke: 'stroke-violet-400', fill: 'fill-violet-400', text: 'text-violet-500' },
  { key: 'oggi', label: 'Oggi', stroke: 'stroke-amber-400', fill: 'fill-amber-400', text: 'text-amber-500' },
  { key: 'casa', label: 'Casa', stroke: 'stroke-emerald-400', fill: 'fill-emerald-400', text: 'text-emerald-500' },
] as const

/** Percent of focus and habits done per week, one line each, oldest to newest. The current week is the hollow dotted end point. Plain SVG. */
export function ProgressChart({
  weeks,
  entries,
  currentWeek,
}: {
  weeks: LifeWeek[]
  entries: LifeEntry[]
  currentWeek: string
}) {
  const [active, setActive] = useState<number | null>(null)
  const dayFocus = useLiveQuery(() => db.lifeDayFocus.toArray(), [])
  const today = useToday()
  // Habits with their versions (habitVersions.ts): each week judged by the rules valid on its Monday.
  const habitRows = useLiveQuery(readHabits, [])
  const habitChecks = useLiveQuery(async () => readHabitChecks(await readHabits(), today), [today])
  const apps = useAppsByWeek(!!habitRows?.some((h) => everHad(h, isSlipMeasure)))
  const points = buildChartPoints(
    weeks,
    entries,
    currentWeek,
    MAX_WEEKS,
    dayFocus ?? [],
    liveHabitRatiosByWeek(
      habitRows ?? [],
      habitChecks ?? [],
      weeks.map((w) => w.week),
      today,
      apps,
    ),
  )
  if (points.length < 2) return null

  const plotW = W - PAD_L - 6
  const plotH = H - PAD_T
  const x = (i: number) => PAD_L + points[i]!.at * plotW
  const y = (v: number) => PAD_T + plotH - (v / 100) * plotH
  const shown = active !== null ? points[active] : undefined

  return (
    <Card className="mb-4 space-y-2">
      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Andamento, % fatta per settimana</p>
      <p className="flex flex-wrap gap-x-3 text-xs text-slate-600 dark:text-slate-300">
        {SERIES.map((s) => (
          <span key={s.key}>
            <span className={s.text}>●</span> {s.label}
          </span>
        ))}
      </p>
      <svg
        viewBox={`0 0 ${W} ${H + 14}`}
        className="w-full"
        role="img"
        aria-label={`Percentuale fatta di focus, abitudini, Oggi e casa nelle ultime ${points.length} settimane`}
      >
        {[0, 50, 100].map((v) => (
          <g key={v}>
            <line
              x1={PAD_L}
              x2={W}
              y1={y(v)}
              y2={y(v)}
              className="stroke-slate-200 dark:stroke-slate-700"
              strokeDasharray="3 3"
            />
            <text x="0" y={y(v) + 3} className="fill-slate-500 text-[9px]">
              {v}%
            </text>
          </g>
        ))}
        {SERIES.map((s) => {
          const pts = points.map((p, i) => ({ i, v: p[s.key], current: p.current })).filter((p) => p.v !== null)
          return (
            <g key={s.key}>
              {pts.slice(1).map((p, j) => {
                const a = pts[j]!
                return (
                  <line
                    key={p.i}
                    x1={x(a.i)}
                    y1={y(a.v!)}
                    x2={x(p.i)}
                    y2={y(p.v!)}
                    className={s.stroke}
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeDasharray={p.current ? '2 3' : undefined}
                  />
                )
              })}
              {pts.map((p) => (
                <circle
                  key={p.i}
                  cx={x(p.i)}
                  cy={y(p.v!)}
                  r="3"
                  strokeWidth="1.5"
                  className={p.current ? `${s.stroke} fill-white dark:fill-slate-900` : `${s.fill} ${s.stroke}`}
                >
                  <title>{`${s.label} ${p.v}% · ${points[p.i]!.week}${p.current ? ' (in corso)' : ''}`}</title>
                </circle>
              ))}
              {active !== null && points[active]![s.key] !== null && (
                <text
                  x={x(active)}
                  y={y(points[active]![s.key]!) - 6}
                  textAnchor="middle"
                  className={`${s.fill} stroke-white text-[9px] font-medium dark:stroke-slate-900`}
                  strokeWidth="2.5"
                  paintOrder="stroke"
                >
                  {points[active]![s.key]}%
                </text>
              )}
            </g>
          )
        })}
        {active !== null && (
          <line
            x1={x(active)}
            x2={x(active)}
            y1={PAD_T}
            y2={H}
            className="stroke-slate-300 dark:stroke-slate-600"
            strokeWidth="1"
          />
        )}
        {points.map((p, i) => {
          const prevAt = points[i - 1]?.at
          const nextAt = points[i + 1]?.at
          // Hit area: half the gap to each neighbour (mirrored at the ends), so uneven spacing stays tappable.
          const left = ((prevAt === undefined ? nextAt! - p.at : p.at - prevAt) / 2) * plotW
          const right = ((nextAt === undefined ? p.at - prevAt! : nextAt - p.at) / 2) * plotW
          return (
            <rect
              key={p.week}
              x={x(i) - left}
              y={0}
              width={left + right}
              height={H}
              className="fill-transparent"
              onPointerEnter={() => setActive(i)}
              onClick={() => setActive(i)}
            >
              <title>{p.week}</title>
            </rect>
          )
        })}
        <text x={PAD_L} y={H + 11} className="fill-slate-500 text-[9px]">
          {points[0]!.week.slice(5)}
        </text>
        <text x={W} y={H + 11} textAnchor="end" className="fill-slate-500 text-[9px]">
          {points[points.length - 1]!.week.slice(5)}
        </text>
      </svg>
      <p className="flex min-h-4 flex-wrap gap-x-3 text-xs text-slate-600 dark:text-slate-300">
        {shown ? (
          <>
            <span>
              {shown.week}
              {shown.current ? ' (in corso)' : ''}
            </span>
            {SERIES.map((s) => (
              <span key={s.key}>
                <span className={s.text}>●</span> {s.label} {shown[s.key] === null ? '–' : `${shown[s.key]}%`}
              </span>
            ))}
          </>
        ) : (
          'Passa sopra o tocca una settimana per i numeri'
        )}
      </p>
    </Card>
  )
}
