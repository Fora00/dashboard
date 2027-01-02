import { groupBy, median, type Versus } from '../giochi/stats'
import type { SpiritPlay } from './reader'
import { spiritRows } from './history'
import { ADVERSARIES } from './score'
import { SPIRIT_INFO } from './spiritNames'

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

/** Expected: from the win rate at each difficulty, over all the plays given. */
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
  const m = median(plays.flatMap((p) => (p.won === won && p.minutes !== null ? p.minutes : [])))
  return m === null ? null : Math.round(m)
}

/** Wins against the expected ones for any way of splitting the games, in the order the names first come up. */
function split(plays: readonly SpiritPlay[], names: (p: SpiritPlay) => readonly string[]): Versus[] {
  const rates = ratesOf(plays)
  return [...groupBy(plays, names)].map(([name, mine]) => versus(name, mine, rates)).filter((v) => v.plays > 0)
}

/** Each adversary met, in the order of the boxes. */
export function byAdversary(plays: readonly SpiritPlay[]): Versus[] {
  const rows = split(plays, (p) => (p.adversary ? [p.adversary] : []))
  return ADVERSARIES.flatMap((a) => rows.filter((r) => r.name === a.id).map((r) => ({ ...r, name: a.name })))
}

/** Alone with one spirit, alone with more, then each size of the table. */
export function byTable(plays: readonly SpiritPlay[]): Versus[] {
  const name = (p: SpiritPlay) => {
    if (p.seats.length > 1) return `In ${p.seats.length}`
    const n = p.seats[0]?.spirits.length ?? 0
    return n > 1 ? `Da solo, ${n} spiriti` : 'Da solo, uno spirito'
  }
  return split(plays, (p) => [name(p)]).sort((a, b) => a.name.localeCompare(b.name))
}

const COMPLEXITY = ['bassa', 'media', 'alta', 'molto alta'] as const

/** By the complexity printed on the boards; a game with two kinds counts in both. */
export function byComplexity(plays: readonly SpiritPlay[]): Versus[] {
  const of = new Map(SPIRIT_INFO.map((s) => [s.name, s.complexity]))
  const rows = split(plays, (p) => [...new Set(p.seats.flatMap((s) => s.spirits.flatMap((n) => of.get(n) ?? [])))])
  return COMPLEXITY.flatMap((c) => rows.filter((r) => r.name === c).map((r) => ({ ...r, name: `Complessità ${c}` })))
}

export const byMap = (plays: readonly SpiritPlay[]) =>
  split(plays, (p) => [p.thematic ? 'Mappa tematica' : 'Mappa normale']).sort((a, b) => b.plays - a.plays)

/** Two spirits at the same table at least this many times. */
export const PAIR = 3

/** The pairs of spirits seen together most often. */
export function pairs(plays: readonly SpiritPlay[]): { name: string; plays: number; won: number }[] {
  const groups = groupBy(plays, (p) => {
    const here = [...new Set(p.seats.flatMap((s) => s.spirits))].sort((a, b) => a.localeCompare(b))
    return here.flatMap((a, i) => here.slice(i + 1).map((b) => `${a} + ${b}`))
  })
  return [...groups]
    .map(([name, mine]) => ({ name, plays: mine.length, won: wins(mine) }))
    .filter((r) => r.plays >= PAIR)
    .sort((a, b) => b.plays - a.plays || b.won - a.won || a.name.localeCompare(b.name))
}

/** The middle score and the best one at each difficulty, of the games won. */
export function scoreBands(
  plays: readonly SpiritPlay[],
): { label: string; plays: number; usual: number; best: number }[] {
  const scored = known(plays).filter((p) => p.won && p.score !== null)
  return BANDS.flatMap(({ label }, i) => {
    const mine = scored.filter((p) => bandOf(p) === i).map((p) => p.score!)
    return mine.length === 0 ? [] : [{ label, plays: mine.length, usual: median(mine)!, best: Math.max(...mine) }]
  })
}

/** Wins in a row: the longest run ever, and the one going on. */
export function streaks(plays: readonly SpiritPlay[]): { longest: number; now: number } {
  let longest = 0
  let run = 0
  for (const p of plays) {
    run = p.won ? run + 1 : 0
    longest = Math.max(longest, run)
  }
  const lost = plays.findIndex((p) => !p.won)
  return { longest, now: lost < 0 ? plays.length : lost }
}

/** The middle length for each number of players. */
export function minutesByTable(plays: readonly SpiritPlay[]): { seats: number; minutes: number; plays: number }[] {
  return [
    ...groupBy(
      plays.filter((p) => p.minutes !== null),
      (p) => [String(p.seats.length)],
    ),
  ]
    .map(([n, mine]) => ({
      seats: Number(n),
      minutes: Math.round(median(mine.map((p) => p.minutes!))!),
      plays: mine.length,
    }))
    .sort((a, b) => a.seats - b.seats)
}

/** Who played one spirit, most games first. */
export function playersOf(
  plays: readonly SpiritPlay[],
  spirit: string,
): { name: string; plays: number; won: number }[] {
  return [
    ...groupBy(plays, (p) => [...new Set(p.seats.flatMap((s) => (s.spirits.includes(spirit) ? [s.player] : [])))]),
  ]
    .map(([name, mine]) => ({ name, plays: mine.length, won: wins(mine) }))
    .sort((a, b) => b.plays - a.plays || a.name.localeCompare(b.name))
}
