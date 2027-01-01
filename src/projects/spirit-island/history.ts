import type { SpiritPlay } from '../../lib/db'
import { SPIRITS } from './spiritNames'

// What the history says. Pure; every list of plays is newest first.

export interface Tally {
  plays: number
  won: number
  best: number | null
}

export function tally(plays: readonly SpiritPlay[]): Tally {
  const scores = plays.flatMap((p) => p.score ?? [])
  return {
    plays: plays.length,
    won: plays.filter((p) => p.won).length,
    best: scores.length > 0 ? Math.max(...scores) : null,
  }
}

/** '' = every game, 'solo' = alone (with one spirit or more), 'group' = with other people. */
export type Company = '' | 'solo' | 'group'

export interface Filter {
  company: Company
  adversary: string
  level: string
  spirit: string
  player: string
}

export function filterPlays(plays: readonly SpiritPlay[], f: Partial<Filter>): SpiritPlay[] {
  return plays.filter(
    (p) =>
      (!f.company || (p.seats.length === 1) === (f.company === 'solo')) &&
      (!f.adversary || p.adversary === f.adversary) &&
      (!f.level || String(p.level) === f.level) &&
      (!f.spirit || p.seats.some((s) => s.spirits.includes(f.spirit!))) &&
      (!f.player || p.seats.some((s) => s.player === f.player)),
  )
}

/** Levels 0 to 6 against one adversary, and the highest one beaten. */
export function ladder(plays: readonly SpiritPlay[], adversary: string) {
  const levels = Array.from({ length: 7 }, (_, l) => tally(filterPlays(plays, { adversary, level: String(l) })))
  const beaten = levels.findLastIndex((t) => t.won > 0)
  return { levels, beaten: beaten < 0 ? null : beaten }
}

export interface SpiritRow extends Tally {
  name: string
  /** The hardest game won with it. */
  hardest: SpiritPlay | null
}

/** The spirits played, most played first, and the ones never on the table. */
export function spiritRows(plays: readonly SpiritPlay[]): { rows: SpiritRow[]; never: string[] } {
  const names = new Set(plays.flatMap((p) => p.seats.flatMap((s) => s.spirits)))
  const rows = [...names].map((name) => {
    const mine = filterPlays(plays, { spirit: name })
    const won = mine.filter((p) => p.won && p.difficulty !== null)
    const hardest = won.reduce<SpiritPlay | null>((a, p) => (a && a.difficulty! >= p.difficulty! ? a : p), null)
    return { name, ...tally(mine), hardest }
  })
  return {
    rows: rows.sort((a, b) => b.plays - a.plays || a.name.localeCompare(b.name)),
    never: SPIRITS.filter((s) => !names.has(s)),
  }
}

/** Everyone at the table, most games first. */
export function playerNames(plays: readonly SpiritPlay[]): string[] {
  const count = new Map<string, number>()
  for (const p of plays)
    for (const name of new Set(p.seats.map((s) => s.player))) count.set(name, (count.get(name) ?? 0) + 1)
  return [...count].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([name]) => name)
}

/** The spirits that shared a table with this one, most games first. */
export function companions(plays: readonly SpiritPlay[], spirit: string): SpiritRow[] {
  return spiritRows(filterPlays(plays, { spirit })).rows.filter((r) => r.name !== spirit)
}
