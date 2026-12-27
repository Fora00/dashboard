import { useMemo, useState } from 'react'
import type { MealEntry } from '../../lib/db'
import { dayKey } from '../../lib/dates'
import { dayLabel } from './model'
import { MACRO_EMOJI, averageOfFullDays, lastDays, macroSplit } from './nutrition'

const RANGES = [7, 14, 30] as const
const W = 320
const H = 120
const SEG = { protein: 'fill-rose-500', carbs: 'fill-amber-400', fat: 'fill-sky-500' } as const

/** Calories per day as stacked bars (protein / carbs / fat by calorie share), plus the average macro split. Plain SVG, no library. */
export function NutritionTrends({ entries, now }: { entries: MealEntry[]; now: Date }) {
  const [range, setRange] = useState<(typeof RANGES)[number]>(7)
  const [active, setActive] = useState<string | null>(null)
  const label = (day: string) => dayLabel(day, now)
  const points = useMemo(() => lastDays(entries, now, range, dayKey), [entries, now, range])
  const avg = averageOfFullDays(points, dayKey(now))
  if (!points.some((p) => p.counted > 0)) return null

  const max = Math.max(...points.map((p) => p.kcal), avg?.kcal ?? 0, 1)
  const slot = W / points.length
  const bar = Math.max(2, slot * 0.7)
  const y = (kcal: number) => (kcal / max) * (H - 16)
  const split = avg && macroSplit(avg)
  const showTotals = points.length <= 14
  const detail = (p: (typeof points)[number]) =>
    p.counted === 0
      ? `${label(p.day)}: niente`
      : `${label(p.day)}: ${p.approximate ? '≈ ' : ''}${p.kcal} kcal · ${MACRO_EMOJI.proteinG} ${p.proteinG} g (${Math.round(p.proteinG * 4)} kcal) · ${MACRO_EMOJI.carbsG} ${p.carbsG} g (${Math.round(p.carbsG * 4)} kcal) · ${MACRO_EMOJI.fatG} ${p.fatG} g (${Math.round(p.fatG * 9)} kcal)`
  const activePoint = points.find((p) => p.day === active)

  return (
    <div className="space-y-3">
      <div className="flex gap-1" role="group" aria-label="Periodo">
        {RANGES.map((r) => (
          <button
            key={r}
            type="button"
            aria-pressed={range === r}
            title={`Ultimi ${r} giorni`}
            onClick={() => setRange(r)}
            className={`min-h-10 min-w-10 rounded-lg px-2 text-xs ${range === r ? 'bg-(color:--accent-selected) text-(color:--accent-fg)' : 'text-slate-600 dark:text-slate-300'}`}
          >
            {r} gg
          </button>
        ))}
      </div>
      <p
        className="text-xs text-slate-500 dark:text-slate-400"
        title="Contano i giorni finiti in cui ogni voce ha le calorie: oggi e i giorni con voci vuote restano fuori"
      >
        {avg ? (
          <>
            {MACRO_EMOJI.kcal} media {avg.kcal} kcal · {MACRO_EMOJI.proteinG} {avg.proteinG} g · {MACRO_EMOJI.carbsG}{' '}
            {avg.carbsG} g · {MACRO_EMOJI.fatG} {avg.fatG} g · su {avg.days} {avg.days === 1 ? 'giorno' : 'giorni'}
          </>
        ) : (
          'Ancora nessun giorno completo per la media'
        )}
      </p>

      <svg
        viewBox={`0 0 ${W} ${H + 14}`}
        className="w-full"
        role="img"
        aria-label={`Calorie al giorno negli ultimi ${range} giorni${avg ? `, media ${avg.kcal} kcal` : ''}`}
      >
        {avg && (
          <line
            x1="0"
            x2={W}
            y1={H - y(avg.kcal)}
            y2={H - y(avg.kcal)}
            className="stroke-slate-400"
            strokeDasharray="3 3"
            strokeWidth="1"
          >
            <title>{`Media ${avg.kcal} kcal`}</title>
          </line>
        )}
        {points.map((p, i) => {
          const x = i * slot + (slot - bar) / 2
          const macroKcal = p.proteinG * 4 + p.carbsG * 4 + p.fatG * 9
          const h = y(p.kcal)
          const parts = [
            ['protein', p.proteinG * 4],
            ['carbs', p.carbsG * 4],
            ['fat', p.fatG * 9],
          ] as const
          let top = H
          return (
            <g key={p.day} onPointerEnter={() => setActive(p.day)} onClick={() => setActive(p.day)}>
              <title>{detail(p)}</title>
              {/* hit area so empty/short days are still hoverable */}
              <rect x={i * slot} y={0} width={slot} height={H} className="fill-transparent" />
              {p.counted > 0 &&
                parts.map(([k, kc]) => {
                  const sh = macroKcal > 0 ? h * (kc / macroKcal) : 0
                  top -= sh
                  return sh > 0 ? <rect key={k} x={x} y={top} width={bar} height={sh} className={SEG[k]} /> : null
                })}
              {p.counted > 0 && macroKcal === 0 && (
                <rect x={x} y={H - h} width={bar} height={h} className="fill-slate-400" />
              )}
              {showTotals && p.counted > 0 && (
                <text
                  x={i * slot + slot / 2}
                  y={Math.max(9, H - h - 3)}
                  textAnchor="middle"
                  className="fill-slate-600 text-[9px] dark:fill-slate-300"
                >
                  {p.kcal}
                </text>
              )}
            </g>
          )
        })}
        <line x1="0" x2={W} y1={H} y2={H} className="stroke-slate-300 dark:stroke-slate-700" strokeWidth="1" />
        <text x="0" y={H + 11} className="fill-slate-500 text-[9px]">
          {label(points[0]!.day)}
        </text>
        <text x={W} y={H + 11} textAnchor="end" className="fill-slate-500 text-[9px]">
          {label(points[points.length - 1]!.day)}
        </text>
      </svg>
      <p className="min-h-4 text-xs text-slate-600 dark:text-slate-300">
        {activePoint ? detail(activePoint) : 'Tocca un giorno per i suoi numeri'}
      </p>

      {split && (
        <div title="Calorie da proteine / carboidrati / grassi nel giorno medio">
          <div
            className="flex h-2.5 overflow-hidden rounded-full"
            role="img"
            aria-label={`In media: proteine ${split.protein}%, carboidrati ${split.carbs}%, grassi ${split.fat}%`}
          >
            <div className="bg-rose-500" style={{ width: `${split.protein}%` }} />
            <div className="bg-amber-400" style={{ width: `${split.carbs}%` }} />
            <div className="bg-sky-500" style={{ width: `${split.fat}%` }} />
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {MACRO_EMOJI.proteinG} Proteine {split.protein}% · {MACRO_EMOJI.carbsG} Carbo {split.carbs}% ·{' '}
            {MACRO_EMOJI.fatG} Grassi {split.fat}%
          </p>
        </div>
      )}
    </div>
  )
}
