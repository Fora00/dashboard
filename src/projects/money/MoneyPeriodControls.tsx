import { Children, cloneElement, isValidElement, useId, type ReactElement, type ReactNode } from 'react'
import { SELECT } from '../../components/field'
import {
  LAST_OPTIONS,
  addMonths,
  monthLabel,
  monthsIn,
  type CompareMode,
  type LastN,
  type PeriodMode,
  type Selection,
} from './moneyPeriod'
import { MUTED } from '../../components/text'

// Period and comparison selects of the period views (MoneyPeriods.tsx).

const PERIOD_MODES: { id: PeriodMode; label: string }[] = [
  { id: 'year', label: 'Anno' },
  { id: 'range', label: 'Intervallo di mesi' },
  { id: 'last', label: 'Ultimi mesi' },
  { id: 'month', label: 'Un mese' },
]

const COMPARE_MODES: { id: CompareMode; label: string }[] = [
  { id: 'yoy', label: 'stesso periodo, anno prima' },
  { id: 'prev', label: 'periodo precedente' },
  { id: 'custom', label: 'scelgo io' },
  { id: 'avg', label: 'media mensile storica' },
  { id: 'none', label: 'nessuno' },
]

/**
 * A caption above a select, tied by id (not by wrapping, which would put every
 * option's text into the select's accessible name). Children: the caption
 * text, then the <select>.
 */
function Field({ children }: { children: ReactNode }) {
  const id = useId()
  const parts = Children.toArray(children)
  const control = parts.find(isValidElement) as ReactElement<{ id?: string }> | undefined
  const caption = parts.filter((p) => !isValidElement(p))
  return (
    <div className={MUTED}>
      <label htmlFor={id}>{caption}</label>
      {control && cloneElement(control, { id })}
    </div>
  )
}

function MonthSelect(props: {
  label: string
  value: string
  options: readonly string[]
  onChange: (m: string) => void
}) {
  return (
    <Field>
      {props.label}
      <select
        className={`${SELECT} mt-1 block w-36`}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
      >
        {[...props.options].reverse().map((m) => (
          <option key={m} value={m}>
            {monthLabel(m)}
          </option>
        ))}
      </select>
    </Field>
  )
}

export function Controls(props: {
  sel: Selection
  set: (patch: Partial<Selection>) => void
  months: string[]
  period: { from: string; to: string }
}) {
  const { sel, set, months, period } = props
  const years = [...new Set(months.map((m) => Number(m.slice(0, 4))))].sort((a, b) => b - a)
  const len = monthsIn(period).length
  // Custom compare: any start that keeps the whole compare period before the newest month.
  const starts = months.filter((m) => addMonths(m, len - 1) <= months[months.length - 1]!)
  const startYears = years.filter((y) => y !== Number(period.from.slice(0, 4)))
  const pickCompare = (mode: CompareMode) => {
    if (mode !== 'custom') return set({ compare: mode })
    // Start from the year before: the same as "stesso periodo" until changed.
    const guess = addMonths(period.from, -12)
    set({ compare: mode, compareStart: guess < months[0]! ? months[0]! : guess })
  }
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <Field>
          Periodo
          <select
            className={`${SELECT} mt-1 block w-44`}
            value={sel.mode}
            onChange={(e) => set({ mode: e.target.value as PeriodMode })}
          >
            {PERIOD_MODES.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </Field>
        {sel.mode === 'year' && (
          <Field>
            Anno
            <select
              className={`${SELECT} mt-1 block w-32`}
              value={Number(period.from.slice(0, 4))}
              onChange={(e) => set({ year: Number(e.target.value) })}
            >
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </Field>
        )}
        {sel.mode === 'range' && (
          <>
            <MonthSelect
              label="Da"
              value={period.from}
              options={months}
              onChange={(m) => set({ from: m, to: period.to })}
            />
            <MonthSelect
              label="A"
              value={period.to}
              options={months}
              onChange={(m) => set({ from: period.from, to: m })}
            />
          </>
        )}
        {sel.mode === 'last' && (
          <Field>
            Quanti
            <select
              className={`${SELECT} mt-1 block w-32`}
              value={sel.last}
              onChange={(e) => set({ last: Number(e.target.value) as LastN })}
            >
              {LAST_OPTIONS.map((n) => (
                <option key={n} value={n}>
                  ultimi {n}
                </option>
              ))}
            </select>
          </Field>
        )}
        {sel.mode === 'month' && (
          <MonthSelect label="Mese" value={period.from} options={months} onChange={(m) => set({ month: m })} />
        )}
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <Field>
          Confronta con
          <select
            className={`${SELECT} mt-1 block w-56`}
            value={sel.compare}
            onChange={(e) => pickCompare(e.target.value as CompareMode)}
          >
            {COMPARE_MODES.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </Field>
        {sel.compare === 'custom' &&
          (sel.mode === 'year' ? (
            <Field>
              Anno di confronto
              <select
                className={`${SELECT} mt-1 block w-32`}
                value={Number(sel.compareStart.slice(0, 4))}
                onChange={(e) => set({ compareStart: `${e.target.value}-01` })}
              >
                {!startYears.includes(Number(sel.compareStart.slice(0, 4))) && (
                  <option value={Number(sel.compareStart.slice(0, 4))}>{sel.compareStart.slice(0, 4)}</option>
                )}
                {startYears.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </Field>
          ) : (
            <MonthSelect
              label={len === 1 ? 'Mese di confronto' : `Dal mese (${len} mesi)`}
              value={starts.includes(sel.compareStart) ? sel.compareStart : (starts[0] ?? months[0]!)}
              options={starts.length ? starts : [months[0]!]}
              onChange={(m) => set({ compareStart: m })}
            />
          ))}
      </div>
    </div>
  )
}
