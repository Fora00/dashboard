import type { SpiritPlay } from '../../lib/db'
import { spiritRows } from './history'

// What goes with winning. Pure. Difficulty explains most of it, so years and spirits are compared with the wins to
// expect at the difficulties they were played at, not with each other's plain win rate.

const BANDS = [
  { label: 'Fino a 2', max: 2 },
  { label: 'Da 3 a 5', max: 5 },
  { label: 'Da 6 a 7', max: 7 },
  { label: 'Da 8 in su', max: Infinity },
] as const

/** Fewer games than this say nothing about a spirit. */
export const ENOUGH = 8

type Known = SpiritPlay & { difficulty: number }
const known = (plays: readonly SpiritPlay[]) => plays.filter((p): p is Known => p.difficulty !== null)
const bandOf = (p: Known) => BANDS.findIndex((b) => p.difficulty <= b.max)
const wins = (plays: readonly SpiritPlay[]) => plays.filter((p) => p.won).length

export function byDifficulty(plays: readonly SpiritPlay[]) {
  const all = known(plays)
  return BANDS.map(({ label }, i) => {
    const mine = all.filter((p) => bandOf(p) === i)
    return { label, plays: mine.length, won: wins(mine) }
  })
}

export interface Versus {
  name: string
  plays: number
  won: number
  /** Wins to expect from the win rate at each difficulty, over all the plays given. */
  expected: number
}

function versus(name: string, some: readonly SpiritPlay[], rates: readonly number[]): Versus {
  const mine = known(some)
  return { name, plays: mine.length, won: wins(mine), expected: mine.reduce((sum, p) => sum + rates[bandOf(p)]!, 0) }
}

const ratesOf = (plays: readonly SpiritPlay[]) => byDifficulty(plays).map((b) => (b.plays > 0 ? b.won / b.plays : 0))

/** Year by year, oldest first. */
export function byYear(plays: readonly SpiritPlay[]): Versus[] {
  const rates = ratesOf(plays)
  const years = [...new Set(plays.map((p) => p.at.slice(0, 4)))].sort()
  return years
    .map((y) =>
      versus(
        y,
        plays.filter((p) => p.at.startsWith(y)),
        rates,
      ),
    )
    .filter((v) => v.plays > 0)
}

/** The spirits with enough games, from the one that wins most beyond what was expected. */
export function bySpirit(plays: readonly SpiritPlay[]): Versus[] {
  const rates = ratesOf(plays)
  return spiritRows(plays)
    .rows.map(({ name }) =>
      versus(
        name,
        plays.filter((p) => p.seats.some((s) => s.spirits.includes(name))),
        rates,
      ),
    )
    .filter((v) => v.plays >= ENOUGH)
    .sort((a, b) => (b.won - b.expected) / b.plays - (a.won - a.expected) / a.plays)
}

/** The middle length in minutes of the games won or lost; null without any. */
export function usualMinutes(plays: readonly SpiritPlay[], won: boolean): number | null {
  const m = plays.flatMap((p) => (p.won === won && p.minutes !== null ? p.minutes : [])).sort((a, b) => a - b)
  const mid = Math.floor(m.length / 2)
  if (m.length === 0) return null
  return m.length % 2 === 1 ? m[mid]! : Math.round((m[mid - 1]! + m[mid]!) / 2)
}
