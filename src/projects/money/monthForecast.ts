import type { MoneyKind, MoneyTransaction } from '../../lib/db'
import { coveredDays } from './dataDate'
import { addMonths } from './moneyPeriod'
import { median } from './moneyStats'
import { normalizeTitle, type Recurring } from './recurring'

// MO27: the month in progress at its end. Spend = spent so far (the month's
// totals, as the Uscite tile) + the recurring payments (MO22) whose next
// payment falls in this month and has not come yet + the usual rest: the median
// spend of the last FORECAST_MONTHS months on the days after the data's day,
// leaving out recurring payments (already counted) and one-off categories.
// Income = so far, or the median of the same months when that is more (the
// salary may not have come yet). Kept = income − spend. Pure; cents.
// RV12: the days count from the data's date, not today (what happened since the last import is unknown, so it is
// still estimated); the median, because one big payment months ago pulled the mean up; shown rounded (roughEuro) and
// not at all in the month's last days, when "already spent" alone is closer (replayed on 14 months, 2026-12-27).

/** Past months the usual rest and income come from (owner's choice, 2026-12-14). */
export const FORECAST_MONTHS = 6

/** No forecast when this many days or fewer are left after today. */
export const FORECAST_LAST_DAYS = 5

export function forecastShown(today: string): boolean {
  const { covered, days } = coveredDays(today, today.slice(0, 7))
  return days - covered > FORECAST_LAST_DAYS
}

/** An estimate to the nearest 50 €, in cents: it is not known to the euro. */
export const roughEuro = (cents: number) => Math.round(cents / 5000) * 5000 || 0

export interface ForecastDue {
  key: string
  name: string
  /** The expected day (may be before today: expected, not arrived yet). */
  next: string
  amount: number
}

export interface Forecast {
  /** Days of the month the data covers (0 = it stops before the month) and the days after them. */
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
  /** The month forecast, 'YYYY-MM'. */
  month: string
  /** The day the data is known up to (dataDate.ts). */
  asOf: string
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
  /** Keys (normalizeTitle) with a payment already entered for a later day of this month (enteredLater). */
  entered?: ReadonlySet<string>
}

/**
 * The payees already entered with a day after today in this month: `spent` (the month's totals) has them, while
 * the recurring detector leaves out future payments and would still expect them, so they would count twice.
 */
export function enteredLater(
  tx: readonly Pick<MoneyTransaction, 'date' | 'month' | 'title' | 'amount'>[],
  month: string,
  today: string,
): Set<string> {
  return new Set(
    tx.filter((t) => t.month === month && t.date > today && t.amount < 0).map((t) => normalizeTitle(t.title)),
  )
}

export function monthForecast(input: ForecastInput): Forecast {
  const { month, spend, recurring, kinds } = input
  const { covered: day, days: len } = coveredDays(input.asOf, month)

  const due = recurring
    .filter((r) => r.status !== 'sparito' && r.next.startsWith(`${month}-`) && !input.entered?.has(r.key))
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
  const usualRest = Math.round(median([...seen].map((m) => rest.get(m) ?? 0)))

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
