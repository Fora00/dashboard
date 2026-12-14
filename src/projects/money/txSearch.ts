import type { MoneyTransaction } from '../../lib/db'

// MO26: search the transactions. One field over all years: every word of the
// query must appear in the title, the note, the category or the account
// (accents and case ignored). Pure, tested on fakes.

/** Lowercase, accents stripped, spaces collapsed. */
export const foldText = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()

/** Shortest query that searches (shorter lists everything, which helps no one). */
export const MIN_QUERY = 2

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
  const list = tx
    .filter((t) => {
      const hay = foldText(`${t.title} ${t.note} ${t.category} ${t.account}`)
      return words.every((w) => hay.includes(w))
    })
    .sort((a, b) => (a.date === b.date ? b.id.localeCompare(a.id) : a.date < b.date ? 1 : -1))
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
