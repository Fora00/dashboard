import { MONTHS_IT } from './moneyPeriod'

// Soldi (RV12): how far the imported data goes. The figures come from the Mac now and then, so everything that
// counts days (the forecast, the euros per day, the budget pace, "dati al …") starts from this day, never from
// today: the days between the last import and today are unknown, not free of spending. Pure.

/**
 * The day the data is known up to ('YYYY-MM-DD'): the newest transaction up to today or, when later, the day an
 * import last wrote one of these rows (some days without spending are not an old import). Never after today;
 * null without data.
 */
export function dataDate(
  tx: readonly { date: string }[],
  rows: readonly { updatedAt: number }[],
  today: string,
): string | null {
  const newest = tx.reduce((m, t) => (t.date <= today && t.date > m ? t.date : m), '')
  const stamp = rows.reduce((m, r) => Math.max(m, r.updatedAt), 0)
  if (stamp === 0) return newest || null
  const d = new Date(stamp)
  const pad = (n: number) => String(n).padStart(2, '0')
  const written = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
  const at = written < today ? written : today
  return at > newest ? at : newest
}

/** How many days of `month` the data covers (0 = it stops before the month, all of them = after it), and its length. */
export function coveredDays(asOf: string, month: string): { covered: number; days: number } {
  const days = new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0).getDate()
  const at = asOf.slice(0, 7)
  return { covered: at < month ? 0 : at > month ? days : Number(asOf.slice(8, 10)), days }
}

/** "26 dic", with the year when it is not today's. */
export function dayText(date: string, today: string): string {
  const year = date.slice(0, 4)
  return `${Number(date.slice(8, 10))} ${MONTHS_IT[Number(date.slice(5, 7)) - 1]}${year === today.slice(0, 4) ? '' : ` ${year}`}`
}

/** "dati al 26 dic". */
export const dataLabel = (asOf: string, today: string) => `dati al ${dayText(asOf, today)}`
