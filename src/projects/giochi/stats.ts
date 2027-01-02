import { addDays, parseDayKey } from '../../lib/dates'
import type { BoardPlay } from '../../lib/db'
import { ME } from './bgstats'

// Statistics over the whole board games history. Pure; plays come newest first. Wins are counted only in company: who
// won a solo game only the game's own reader can tell. In a competitive game they are compared with chance (one in four
// at a table of four), so big tables and small ones can be added up.

export type Company = '' | 'solo' | 'group'

export function pick(plays: readonly BoardPlay[], f: { year: string; company: Company }): BoardPlay[] {
  return plays.filter((p) => p.at.startsWith(f.year) && (!f.company || p.alone === (f.company === 'solo')))
}

export const years = (plays: readonly BoardPlay[]) => [...new Set(plays.map((p) => p.at.slice(0, 4)))].sort()

export const groupBy = <T>(items: readonly T[], keys: (item: T) => readonly string[]) => {
  const groups = new Map<string, T[]>()
  for (const item of items)
    for (const key of keys(item)) {
      const group = groups.get(key)
      if (group) group.push(item)
      else groups.set(key, [item])
    }
  return groups
}

export function median(values: readonly number[]): number | null {
  const v = [...values].sort((a, b) => a - b)
  const mid = Math.floor(v.length / 2)
  if (v.length === 0) return null
  return v.length % 2 === 1 ? v[mid]! : (v[mid - 1]! + v[mid]!) / 2
}

/** `all` is the whole history: it tells which games were new in the plays given. */
export function summary(plays: readonly BoardPlay[], all: readonly BoardPlay[]) {
  const first = new Map(all.map((p) => [p.game, p.id])) // newest first: the oldest play stays
  const firsts = new Set(first.values())
  const counts = [...groupBy(plays, (p) => [p.game]).values()].map((g) => g.length).sort((a, b) => b - a)
  return {
    plays: plays.length,
    minutes: plays.reduce((sum, p) => sum + (p.minutes ?? 0), 0),
    games: counts.length,
    fresh: plays.filter((p) => firsts.has(p.id)).length,
    days: new Set(plays.map((p) => p.at.slice(0, 10))).size,
    /** h games played at least h times each. */
    h: counts.filter((n, i) => n > i).length,
  }
}

/** Games played in each period, oldest first: the years, or the twelve months of one year. */
export function timeline(plays: readonly BoardPlay[], year: string): { key: string; plays: number }[] {
  const keys = year ? Array.from({ length: 12 }, (_, m) => `${year}-${String(m + 1).padStart(2, '0')}`) : years(plays)
  return keys.map((key) => ({ key, plays: plays.filter((p) => p.at.startsWith(key)).length }))
}

export const wonByMe = (p: BoardPlay) => p.seats.some((s) => s.player === ME && s.winner)
const inCompany = (p: BoardPlay) => !p.alone && p.seats.some((s) => s.player === ME)
/** Not one person: BG Stats' own name for any stranger, and the bots. */
const NOBODY = /^Anonymous player$|^Bot\b|🤖/u
/** The other people at the table, each once. */
export const others = (p: BoardPlay) =>
  p.alone ? [] : [...new Set(p.seats.map((s) => s.player))].filter((name) => name !== ME && !NOBODY.test(name))

export function people(plays: readonly BoardPlay[]): { name: string; plays: number }[] {
  return [...groupBy(plays, others)]
    .map(([name, mine]) => ({ name, plays: mine.length }))
    .sort((a, b) => b.plays - a.plays || a.name.localeCompare(b.name))
}

export interface Versus {
  name: string
  plays: number
  won: number
  expected: number
  /** The difference is small enough to be luck alone. */
  luck?: boolean
}

export const competitive = (plays: readonly BoardPlay[]) => plays.filter((p) => !p.coop && inCompany(p))

export function versus(name: string, plays: readonly BoardPlay[]): Versus {
  const chances = plays.map((p) => p.seats.filter((s) => s.winner).length / p.seats.length)
  const won = plays.filter(wonByMe).length
  const expected = chances.reduce((sum, q) => sum + q, 0)
  const spread = Math.sqrt(chances.reduce((sum, q) => sum + q * (1 - q), 0))
  return { name, plays: plays.length, won, expected, luck: Math.abs(won - expected) < 2 * spread }
}

/** The games in company: won together, and won against the others. */
export function wins(plays: readonly BoardPlay[]) {
  const coop = plays.filter((p) => p.coop && inCompany(p))
  return { coop: { plays: coop.length, won: coop.filter(wonByMe).length }, versus: versus('', competitive(plays)) }
}

/** Fewer games than this say nothing. */
export const ENOUGH = 20

const margin = (v: Versus) => (v.won - v.expected) / v.plays
const ranked = (groups: Map<string, BoardPlay[]>, name: (key: string, plays: BoardPlay[]) => string) =>
  [...groups]
    .filter(([, mine]) => mine.length >= ENOUGH)
    .map(([key, mine]) => versus(name(key, mine), mine))
    .sort((a, b) => margin(b) - margin(a))

export const byPerson = (plays: readonly BoardPlay[]) => ranked(groupBy(competitive(plays), others), (name) => name)
export const byGame = (plays: readonly BoardPlay[]) =>
  ranked(
    groupBy(competitive(plays), (p) => [p.game]),
    (_, mine) => mine[0]!.name,
  )

const WEEK = ['Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato', 'Domenica']

/** Monday first. A game after midnight belongs to the evening before. */
export function byWeekday(plays: readonly BoardPlay[]): Versus[] {
  const groups = groupBy(competitive(plays), (p) => {
    const day = p.at.slice(0, 10)
    const evening = p.at.slice(11, 13) < '05' ? addDays(day, -1) : day
    return [WEEK[(parseDayKey(evening).getDay() + 6) % 7]!]
  })
  return WEEK.flatMap((name) => (groups.has(name) ? [versus(name, groups.get(name)!)] : []))
}

/** Which time it was for its game, 1 = the first, by play id. Solo games count as practice. */
function experience(plays: readonly BoardPlay[]): Map<string, number> {
  const seen = new Map<string, number>()
  return new Map(
    plays.toReversed().map((p) => {
      const n = (seen.get(p.game) ?? 0) + 1
      seen.set(p.game, n)
      return [p.id, n]
    }),
  )
}

const PRACTICE = [
  { name: 'Prima partita', max: 1 },
  { name: 'Seconda e terza', max: 3 },
  { name: 'Dalla quarta alla nona', max: 9 },
  { name: 'Dalla decima in poi', max: Infinity },
] as const

export function byPractice(plays: readonly BoardPlay[]): Versus[] {
  const nth = experience(plays)
  const groups = groupBy(competitive(plays), (p) => [PRACTICE.find((b) => nth.get(p.id)! <= b.max)!.name])
  return PRACTICE.flatMap(({ name }) => (groups.has(name) ? [versus(name, groups.get(name)!)] : []))
}

/** How much longer than usual the first and the second game of a title are: 0.27 = 27% more. Usual = the middle length
 *  of that title with as many seats, when it was timed at least five times. */
export function slowStart(plays: readonly BoardPlay[]): { first: number; second: number } | null {
  const nth = experience(plays)
  const timed = plays.filter((p) => p.minutes !== null)
  const ratios: [number[], number[]] = [[], []]
  for (const mine of groupBy(timed, (p) => [`${p.game} ${p.seats.length}`]).values()) {
    if (mine.length < 5) continue
    const usual = median(mine.map((p) => p.minutes!))!
    for (const p of mine) ratios[nth.get(p.id)! - 1]?.push(p.minutes! / usual)
  }
  if (ratios.some((r) => r.length < ENOUGH)) return null
  return { first: median(ratios[0])! - 1, second: median(ratios[1])! - 1 }
}

/** Played a lot, then not for a year before `today` (YYYY-MM-DD); most played first. */
export function forgotten(plays: readonly BoardPlay[], today: string) {
  const since = addDays(today, -365)
  return [...groupBy(plays, (p) => [p.game])]
    .map(([game, mine]) => ({ game, name: mine[0]!.name, plays: mine.length, last: mine[0]!.at.slice(0, 10) }))
    .filter((g) => g.plays >= 10 && g.last < since)
    .sort((a, b) => b.plays - a.plays)
}

/** The middle length of one title for each number of seats, 1 = alone (whatever the seats logged). */
export function lengths(plays: readonly BoardPlay[]): { seats: number; minutes: number; plays: number }[] {
  const timed = plays.filter((p) => p.minutes !== null)
  return [...groupBy(timed, (p) => [String(p.alone ? 1 : p.seats.length)])]
    .map(([seats, mine]) => ({
      seats: Number(seats),
      minutes: Math.round(median(mine.map((p) => p.minutes!))!),
      plays: mine.length,
    }))
    .sort((a, b) => a.seats - b.seats)
}
