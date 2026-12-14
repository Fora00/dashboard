import type { MoneyKind, MoneyTransaction } from '../../lib/db'
import { addMonths } from './moneyPeriod'
import { normalizeTitle, type Recurring } from './recurring'

// MO27: the month in progress at its end. Spend = spent so far (the month's
// totals, as the Uscite tile) + the recurring payments (MO22) whose next
// payment falls in this month and has not come yet + the usual rest: the mean
// spend of the last FORECAST_MONTHS months on the days after today's day,
// leaving out recurring payments (already counted) and one-off categories.
// Income = so far, or the median of the same months when that is more (the
// salary may not have come yet). Kept = income − spend. Pure; cents.

/** Past months the usual rest and income come from (owner's choice, 2026-12-14). */
export const FORECAST_MONTHS = 6

export interface ForecastDue {
  key: string
  name: string
  /** The expected day (may be before today: expected, not arrived yet). */
  next: string
  amount: number
}

export interface Forecast {
  /** Today's day of month and the days after it in the month. */
  day: number
  daysLeft: number
  spent: number
  due: ForecastDue[]
  dueTotal: number
  usualRest: number
  /** Past months the usual rest was measured on (0 = none with transactions). */
  restMonths: number
  spendEnd: number
  incomeSoFar: number
  /** Median income of the past months, null when there are none. */
  incomeUsual: number | null
  incomeEnd: number
  keptEnd: number
}

export interface ForecastInput {
  /** 'YYYY-MM-DD', in the month forecast. */
  today: string
  /** Money out so far this month (spend + one-off, the Uscite tile), cents positive. */
  spent: number
  incomeSoFar: number
  /** Income of each of the past FORECAST_MONTHS months that has data. */
  pastIncome: readonly number[]
  /** Spend transactions (findRecurring.ts spendOf) of at least the past FORECAST_MONTHS months. */
  spend: readonly MoneyTransaction[]
  /** The recurring payments not hidden by the owner. */
  recurring: readonly Recurring[]
  kinds: ReadonlyMap<string, MoneyKind>
}

const median = (v: readonly number[]) => {
  const s = [...v].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2
}

export function monthForecast(input: ForecastInput): Forecast {
  const { today, spend, recurring, kinds } = input
  const month = today.slice(0, 7)
  const day = Number(today.slice(8, 10))
  const len = new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0).getDate()

  const due = recurring
    .filter((r) => r.status !== 'sparito' && r.next.startsWith(`${month}-`))
    .map((r) => ({ key: r.key, name: r.name, next: r.next, amount: r.amount }))
    .sort((a, b) => a.next.localeCompare(b.next) || a.key.localeCompare(b.key))
  const dueTotal = due.reduce((s, d) => s + d.amount, 0)

  const keys = new Set(recurring.map((r) => r.key))
  const past = Array.from({ length: FORECAST_MONTHS }, (_, k) => addMonths(month, -1 - k))
  const rest = new Map<string, number>()
  const seen = new Set<string>()
  for (const t of spend) {
    if (t.amount >= 0 || !past.includes(t.month)) continue
    seen.add(t.month)
    if (Number(t.date.slice(8, 10)) <= day) continue
    if (kinds.get(t.category) === 'oneoff' || keys.has(normalizeTitle(t.title))) continue
    rest.set(t.month, (rest.get(t.month) ?? 0) - t.amount)
  }
  const restMonths = seen.size
  const usualRest = restMonths ? Math.round([...seen].reduce((s, m) => s + (rest.get(m) ?? 0), 0) / restMonths) : 0

  const spendEnd = input.spent + dueTotal + usualRest
  const incomeUsual = input.pastIncome.length ? Math.round(median(input.pastIncome)) : null
  const incomeEnd = Math.max(input.incomeSoFar, incomeUsual ?? 0)
  return {
    day,
    daysLeft: len - day,
    spent: input.spent,
    due,
    dueTotal,
    usualRest,
    restMonths,
    spendEnd,
    incomeSoFar: input.incomeSoFar,
    incomeUsual,
    incomeEnd,
    keptEnd: incomeEnd - spendEnd,
  }
}
