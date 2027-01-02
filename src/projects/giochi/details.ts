import type { BoardPlay } from '../../lib/db'
import { ME } from './bgstats'
import { competitive, groupBy, median, others, versus, wonByMe, type Versus } from './stats'

// The finer figures: one title, one person, or how the tables were. Pure; plays come newest first.

/** A score as BG Stats writes it: a number, or a sum typed while counting ("12+5-3"). null = not a number. */
export function points(score: string): number | null {
  const s = score.replaceAll(' ', '').replaceAll(',', '.')
  if (!/^[-+]?\d+(\.\d+)?([-+]\d+(\.\d+)?)*$/.test(s)) return null
  return s.match(/[-+]?\d+(\.\d+)?/g)!.reduce((sum, n) => sum + Number(n), 0)
}

export interface Scores {
  plays: number
  best: number
  bestAt: string
  usual: number
  /** The middle score of whoever won, in the competitive games only. */
  winning: number | null
}

/** The owner's scores. Solo games with more than one seat are left out: whose score would it be? */
export function scores(plays: readonly BoardPlay[], lowWins: boolean): Scores | null {
  const mine = plays.flatMap((p) => {
    const seat = p.alone && p.seats.length > 1 ? undefined : p.seats.find((s) => s.player === ME)
    const value = seat ? points(seat.score) : null
    return value === null ? [] : [{ value, at: p.at }]
  })
  if (mine.length === 0) return null
  const best = mine.reduce((a, b) => ((lowWins ? b.value < a.value : b.value > a.value) ? b : a))
  const winners = competitive(plays).flatMap((p) => points(p.seats.find((s) => s.winner)?.score ?? '') ?? [])
  return {
    plays: mine.length,
    best: best.value,
    bestAt: best.at,
    usual: median(mine.map((m) => m.value))!,
    winning: median(winners),
  }
}

/** Wins against chance for each size of the table, smallest first. */
export function byTable(plays: readonly BoardPlay[]): Versus[] {
  return [...groupBy(competitive(plays), (p) => [String(p.seats.length)])]
    .sort((a, b) => Number(a[0]) - Number(b[0]))
    .map(([seats, mine]) => versus(`In ${seats}`, mine))
}

/** Wins against chance with each person at the table, most games first. */
export function byOpponent(plays: readonly BoardPlay[], least: number): Versus[] {
  return [...groupBy(competitive(plays), others)]
    .filter(([, mine]) => mine.length >= least)
    .map(([name, mine]) => versus(name, mine))
    .sort((a, b) => b.plays - a.plays || a.name.localeCompare(b.name))
}

export interface Used {
  name: string
  plays: number
  /** Games in company, where a win can be told. */
  company: number
  won: number
}

function used(plays: readonly BoardPlay[], names: (p: BoardPlay) => readonly string[]): Used[] {
  return [...groupBy(plays, names)]
    .map(([name, mine]) => {
      const company = mine.filter((p) => !p.alone)
      return { name, plays: mine.length, company: company.length, won: company.filter(wonByMe).length }
    })
    .sort((a, b) => b.plays - a.plays || a.name.localeCompare(b.name))
}

/** What the owner played with (faction, colour, character), as typed. */
export const byRole = (plays: readonly BoardPlay[]) =>
  used(plays, (p) => [...new Set(p.seats.flatMap((s) => (s.player === ME && s.role ? [s.role] : [])))])

/** The variant, map or scenario, as typed. */
export const byVariant = (plays: readonly BoardPlay[]) => used(plays, (p) => (p.variant ? [p.variant] : []))

/** The titles of the games in company given, with the wins. */
export const titlesOf = (plays: readonly BoardPlay[]) =>
  [...groupBy(plays, (p) => [p.game])]
    .map(([game, mine]) => ({ game, name: mine[0]!.name, plays: mine.length, won: mine.filter(wonByMe).length }))
    .sort((a, b) => b.plays - a.plays || a.name.localeCompare(b.name))

export interface Count {
  label: string
  plays: number
}

/** How many games at a table of each size, 1 = alone. */
export function tableSizes(plays: readonly BoardPlay[]): Count[] {
  return [...groupBy(plays, (p) => [String(p.alone ? 1 : p.seats.length)])]
    .sort((a, b) => Number(a[0]) - Number(b[0]))
    .map(([n, mine]) => ({ label: n === '1' ? 'Da solo' : `In ${n}`, plays: mine.length }))
}

export function places(plays: readonly BoardPlay[]): Count[] {
  return [...groupBy(plays, (p) => (p.place ? [p.place] : []))]
    .map(([label, mine]) => ({ label, plays: mine.length }))
    .sort((a, b) => b.plays - a.plays)
}

const LENGTHS = [
  { label: 'Fino a mezz’ora', max: 30 },
  { label: 'Fino a un’ora', max: 60 },
  { label: 'Fino a due ore', max: 120 },
  { label: 'Oltre due ore', max: Infinity },
] as const

/** The timed games by length. */
export function lengthBands(plays: readonly BoardPlay[]): Count[] {
  const groups = groupBy(
    plays.filter((p) => p.minutes !== null),
    (p) => [LENGTHS.find((l) => p.minutes! <= l.max)!.label],
  )
  return LENGTHS.map(({ label }) => ({ label, plays: groups.get(label)?.length ?? 0 }))
}

/** One person: the games together, and who won the competitive ones. */
export function person(plays: readonly BoardPlay[], name: string) {
  const together = plays.filter((p) => others(p).includes(name))
  const against = competitive(together)
  return {
    together,
    mine: versus(name, against),
    theirs: against.filter((p) => p.seats.some((s) => s.player === name && s.winner)).length,
    coop: together.filter((p) => p.coop),
  }
}
