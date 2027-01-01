import type { MoneyTransaction } from '../../lib/db'
import { normalize } from '../../lib/fuzzy'

// MO26: search the transactions. One field over all years: every word of the
// query must appear in the title, the note, the category or the account
// (accents and case ignored). Pure, tested on fakes.
// RV13: a word may also be the amount ("45" = 45 and some cents, "45,50" exact; the sign is ignored) or the date
// ("12/3", "12/3/2026", "3/2026", "2026", "marzo").

/** The app's matching form (lib/fuzzy), spaces collapsed. */
export const foldText = (s: string) => normalize(s).replace(/\s+/g, ' ').trim()

/** Shortest query that searches (shorter lists everything, which helps no one). */
export const MIN_QUERY = 2

const MONTH_NAMES = [
  'gennaio',
  'febbraio',
  'marzo',
  'aprile',
  'maggio',
  'giugno',
  'luglio',
  'agosto',
  'settembre',
  'ottobre',
  'novembre',
  'dicembre',
]
const two = (n: string) => n.padStart(2, '0')
const fullYear = (y: string) => (y.length === 2 ? `20${y}` : y)

/** What a word can mean besides text: a test on the row's date or amount; null when it is only text. */
function wordTest(word: string): ((t: MoneyTransaction) => boolean) | null {
  const month = MONTH_NAMES.indexOf(word) + 1
  if (month > 0) return (t) => t.date.slice(5, 7) === two(String(month))
  const date = /^(?:(\d{1,2})\/)?(\d{1,2})\/(\d{4}|\d{2})$/.exec(word)
  // "12/3" is a day and a month; "3/26" is a month and a year, since there is no 26th month.
  const dayMonth = /^(\d{1,2})\/(\d{1,2})$/.exec(word)
  if (dayMonth && Number(dayMonth[2]) <= 12) {
    const end = `-${two(dayMonth[2]!)}-${two(dayMonth[1]!)}`
    return (t) => t.date.endsWith(end)
  }
  if (date) {
    const start = `${fullYear(date[3]!)}-${two(date[2]!)}${date[1] ? `-${two(date[1])}` : ''}`
    return (t) => t.date.startsWith(start)
  }
  // 1.234,50 / 1234,50 / 1234.50 / 1234, with or without €.
  const amount = /^€?(\d{1,3}(?:\.\d{3})+|\d+)(?:[.,](\d{1,2}))?€?$/.exec(word)
  if (!amount) return null
  const euros = Number(amount[1]!.replaceAll('.', ''))
  const cents = amount[2]
  if (cents !== undefined) return (t) => Math.abs(t.amount) === euros * 100 + Number(cents.padEnd(2, '0'))
  return (t) => Math.floor(Math.abs(t.amount) / 100) === euros || t.date.startsWith(`${word}-`)
}

/** Newest first, the order of every list here. */
const newestFirst = (a: MoneyTransaction, b: MoneyTransaction) =>
  a.date === b.date ? b.id.localeCompare(a.id) : a.date < b.date ? 1 : -1

/** The newest `n` up to `today` (scheduled ones are not "last"). */
export const latestTx = (tx: readonly MoneyTransaction[], today: string, n: number) =>
  tx
    .filter((t) => t.date <= today)
    .sort(newestFirst)
    .slice(0, n)

export interface TxSearch {
  /** Matches, newest first. */
  list: MoneyTransaction[]
  /** Signed sum, cents. */
  total: number
  /** Per year, newest first: count and signed sum. */
  years: { year: number; count: number; total: number }[]
}

export function searchTx(tx: readonly MoneyTransaction[], query: string): TxSearch | null {
  const words = foldText(query).split(' ').filter(Boolean)
  if (words.join('').length < MIN_QUERY) return null
  const tests = words.map((w) => ({ w, test: wordTest(w) }))
  const list = tx
    .filter((t) => {
      const hay = foldText(`${t.title} ${t.note} ${t.category} ${t.account}`)
      return tests.every(({ w, test }) => hay.includes(w) || test?.(t))
    })
    .sort(newestFirst)
  const per = new Map<number, { count: number; total: number }>()
  let total = 0
  for (const t of list) {
    total += t.amount
    const y = Number(t.date.slice(0, 4))
    const r = per.get(y) ?? { count: 0, total: 0 }
    r.count++
    r.total += t.amount
    per.set(y, r)
  }
  return {
    list,
    total,
    years: [...per].sort((a, b) => b[0] - a[0]).map(([year, r]) => ({ year, ...r })),
  }
}
