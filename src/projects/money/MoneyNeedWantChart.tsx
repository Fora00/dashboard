import { useEffect, useMemo, useRef, useState } from 'react'
import type { BudgetedLine } from './moneyBudgets'
import { UBER_LABEL, type Group } from './moneyGroups'
import { monthLabel, shortMonth } from './moneyPeriod'
import { euro } from './moneyStats'
import { needWantBars } from './yearView'
import { MUTED } from '../../components/text'

// Andamento tab: Need / Want bars, month by month. Drawn at the width it has on the page (RV13), so the text keeps
// its size on a phone; every month reads its figures to VoiceOver.

export function NeedWantChart({
  lines,
  groups,
  months,
  title,
  testId,
  onPick,
  canPick,
}: {
  lines: readonly BudgetedLine[]
  groups: ReadonlyMap<string, Group>
  months: readonly string[]
  title: string
  testId: string
  /** MO21: tapping a bar (a month with data, see canPick) opens that month. */
  onPick?: (month: string) => void
  canPick?: (month: string) => boolean
}) {
  const [withOneoff, setWithOneoff] = useState(false)
  const data = useMemo(
    () => needWantBars(lines, groups, months, withOneoff).map((b) => ({ ...b, m: b.month, inc: b.income })),
    [lines, groups, months, withOneoff],
  )
  const box = useRef<HTMLDivElement>(null)
  const [W, setW] = useState(700)
  useEffect(() => {
    if (!box.current) return
    const seen = new ResizeObserver(([e]) => {
      if (e && e.contentRect.width > 0) setW(Math.round(e.contentRect.width))
    })
    seen.observe(box.current)
    return () => seen.disconnect()
  }, [])
  const figures = (d: (typeof data)[number]) =>
    [
      `Need ${euro(d.need)}`,
      `Want ${euro(d.want)}`,
      d.none > 0 && `fuori da Need/Want ${euro(d.none)}`,
      d.one > 0 && `una tantum ${euro(d.one)}`,
      `entrate ${euro(d.inc)}`,
    ]
      .filter(Boolean)
      .join(', ')
  const H = 240
  const L = 44
  const B = 24
  const T = 8
  const max = Math.max(1, ...data.map((d) => Math.max(d.need + d.want + d.none + d.one, d.inc)))
  const mag = Math.pow(10, Math.floor(Math.log10(max)))
  const step = max / mag > 5 ? 2 * mag : max / mag > 2 ? mag : mag / 2
  const top = Math.ceil(max / step) * step
  const y = (v: number) => T + (H - T - B) * (1 - v / top)
  const bw = (W - L) / data.length
  const barW = Math.min(30, bw * 0.6)
  const ticks: number[] = []
  for (let v = 0; v <= top + 1; v += step) ticks.push(v)
  const KEYS = [
    ['need', 'var(--s1)', UBER_LABEL.need],
    ['want', 'var(--s2)', UBER_LABEL.want],
    ['none', 'var(--sx)', 'Fuori da Need/Want'],
    ['one', 'url(#money-hatch)', 'Una tantum'],
  ] as const
  return (
    <div ref={box} data-testid={testId}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">{title}</h2>
        <label className="flex min-h-10 items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
          <input
            type="checkbox"
            className="size-5"
            checked={withOneoff}
            onChange={(e) => setWithOneoff(e.target.checked)}
          />
          Includi le una tantum
        </label>
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="mt-1 block h-auto w-full"
        role="group"
        aria-label={`Uscite Need e Want ed entrate, ${title.toLowerCase()}`}
      >
        <defs>
          <pattern id="money-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="6" stroke="var(--sx)" strokeWidth="3" />
          </pattern>
        </defs>
        {ticks.map((v) => (
          <g key={v}>
            <line x1={L} x2={W} y1={y(v)} y2={y(v)} className="stroke-slate-200 dark:stroke-slate-700" />
            <text x={L - 6} y={y(v) + 4} textAnchor="end" className="fill-slate-500 text-[11px] dark:fill-slate-400">
              {v / 100 >= 1000 ? `${v / 100000}k` : Math.round(v / 100)}
            </text>
          </g>
        ))}
        {data.map((d, i) => {
          const x = L + i * bw + (bw - barW) / 2
          let base = 0
          return (
            <g key={d.m} {...(onPick ? {} : { role: 'img', 'aria-label': `${monthLabel(d.m)}: ${figures(d)}` })}>
              {KEYS.map(([k, fill, name]) => {
                const v = d[k]
                if (v <= 0) return null
                const y1 = y(base + v)
                const h = y(base) - y1
                base += v
                return (
                  <rect key={k} x={x} y={y1 + 1} width={barW} height={Math.max(0, h - 2)} fill={fill} rx={1}>
                    <title>{`${monthLabel(d.m)} · ${name}: ${euro(v)}`}</title>
                  </rect>
                )
              })}
              <line
                x1={x - 4}
                x2={x + barW + 4}
                y1={y(d.inc)}
                y2={y(d.inc)}
                strokeWidth={2}
                className="stroke-slate-900 dark:stroke-slate-100"
              >
                <title>{`${monthLabel(d.m)} · entrate: ${euro(d.inc)}`}</title>
              </line>
              <text
                x={x + barW / 2}
                y={H - 6}
                textAnchor="middle"
                className="fill-slate-500 text-[11px] dark:fill-slate-400"
              >
                {shortMonth(d.m)}
              </text>
              {onPick && (canPick?.(d.m) ?? true) && (
                <rect
                  x={L + i * bw}
                  y={T}
                  width={bw}
                  height={H - T}
                  fill="transparent"
                  role="button"
                  tabIndex={0}
                  aria-label={`Apri ${monthLabel(d.m)}: ${figures(d)}`}
                  className="cursor-pointer outline-none hover:fill-slate-500/10 focus-visible:fill-slate-500/15"
                  onClick={() => onPick(d.m)}
                  onKeyDown={(e) => {
                    if (e.key !== 'Enter' && e.key !== ' ') return
                    e.preventDefault()
                    onPick(d.m)
                  }}
                >
                  <title>{`${monthLabel(d.m)}: ${figures(d)}`}</title>
                </rect>
              )}
            </g>
          )
        })}
      </svg>
      <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm" style={{ background: 'var(--s1)' }} /> {UBER_LABEL.need}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm" style={{ background: 'var(--s2)' }} /> {UBER_LABEL.want}
        </span>
        {data.some((d) => d.none > 0) && (
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm" style={{ background: 'var(--sx)' }} /> Fuori da Need/Want
          </span>
        )}
        {withOneoff && (
          <span className="flex items-center gap-1.5">
            <span
              className="size-2.5 rounded-sm border border-slate-400"
              style={{
                background: 'repeating-linear-gradient(45deg, var(--sx) 0 2px, transparent 2px 4px)',
              }}
            />{' '}
            Una tantum
          </span>
        )}
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-3 bg-slate-900 dark:bg-slate-100" /> Entrate
        </span>
      </div>
      {onPick && (
        // MO31: on an iPhone a bar is ~27px wide; the chips are the 40px way to open a month.
        <nav aria-label="Apri un mese" className="mt-3 grid grid-cols-6 gap-1" data-testid={`${testId}-chips`}>
          {data.map((d) =>
            (canPick?.(d.m) ?? true) ? (
              <button
                key={d.m}
                type="button"
                className="min-h-10 rounded-lg bg-slate-100 text-sm font-medium hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700"
                aria-label={monthLabel(d.m)}
                onClick={() => onPick(d.m)}
              >
                {shortMonth(d.m)}
              </button>
            ) : (
              <span
                key={d.m}
                className="flex min-h-10 items-center justify-center text-sm text-slate-400 dark:text-slate-600"
              >
                {shortMonth(d.m)}
              </span>
            ),
          )}
        </nav>
      )}
      {onPick && <p className={`mt-2 ${MUTED}`}>Tocca una barra o un mese per aprirlo.</p>}
    </div>
  )
}
