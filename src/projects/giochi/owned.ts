import type { BoardGame, BoardGameStatus, BoardPlay, MoneyTransaction } from '../../lib/db'
import { groupBy } from './stats'

// The titles by status, with their games, and what the owned ones cost. Pure.

export interface ShelfRow {
  game: BoardGame
  plays: number
  /** Day of the latest game, '' = never played. */
  last: string
  /** How many were at the table, each size once, smallest first; 1 = alone. */
  sizes: number[]
}

export type ShelfOrder = 'plays' | 'rest' | 'new' | 'name'

/** Titles imported before the status was read only say whether they are owned: undefined = not known. */
export const statusOf = (g: BoardGame): BoardGameStatus | undefined => g.status ?? (g.owned ? 'owned' : undefined)

/** The titles in one status with their games. Plays come newest first. */
export function shelf(
  games: readonly BoardGame[],
  plays: readonly BoardPlay[],
  status: BoardGameStatus = 'owned',
): ShelfRow[] {
  const by = groupBy(plays, (p) => [p.game])
  return games
    .filter((g) => statusOf(g) === status)
    .map((game) => {
      const mine = by.get(game.id) ?? []
      const sizes = [...new Set(mine.map((p) => (p.alone ? 1 : p.seats.length)))].sort((a, b) => a - b)
      return { game, plays: mine.length, last: mine[0]?.at.slice(0, 10) ?? '', sizes }
    })
}

/** Plays that make "often" (the owner, 2027-01-02: "about 15"). */
export const ESSENTIAL_PLAYS = 15

/** The owner's rule: a game he plays often and that works in more than one setup, here sizes of the table. */
export const isEssential = (r: ShelfRow) => !r.game.expansion && r.plays >= ESSENTIAL_PLAYS && r.sizes.length > 1

export function seatsFit(g: BoardGame, seats: number): boolean {
  return (
    seats === 0 || (g.minPlayers !== null && g.maxPlayers !== null && g.minPlayers <= seats && seats <= g.maxPlayers)
  )
}

const ORDER: Record<ShelfOrder, (a: ShelfRow, b: ShelfRow) => number> = {
  plays: (a, b) => b.plays - a.plays,
  // Never played first, then the ones untouched for longest.
  rest: (a, b) => a.last.localeCompare(b.last),
  new: (a, b) => b.game.since.localeCompare(a.game.since),
  name: () => 0,
}

export const sortShelf = (rows: readonly ShelfRow[], order: ShelfOrder): ShelfRow[] =>
  rows.toSorted((a, b) => ORDER[order](a, b) || a.game.name.localeCompare(b.game.name))

/** The category of the board games in Soldi. */
const CATEGORY = 'gdt'

export interface GamesYear {
  year: string
  /** Cents, both positive. */
  bought: number
  sold: number
  /** Titles that entered the list and are still in it, expansions included. */
  arrived: number
}

/** The day of the first import: every title owned until then has it, so it says nothing about when it arrived. */
export const firstImport = (games: readonly BoardGame[]) =>
  games.reduce((day, g) => (g.since && (!day || g.since < day) ? g.since : day), '')

/** Year by year, newest first: money from Soldi, arrivals from BG Stats. */
export function gameYears(tx: readonly MoneyTransaction[], games: readonly BoardGame[]): GamesYear[] {
  const first = firstImport(games)
  const rows = new Map<string, GamesYear>()
  const row = (year: string) => {
    const r = rows.get(year) ?? { year, bought: 0, sold: 0, arrived: 0 }
    rows.set(year, r)
    return r
  }
  for (const t of tx) {
    if (t.category.trim().toLowerCase() !== CATEGORY) continue
    if (t.amount < 0) row(t.date.slice(0, 4)).bought -= t.amount
    else row(t.date.slice(0, 4)).sold += t.amount
  }
  for (const g of games) if (g.owned && g.since > first) row(g.since.slice(0, 4)).arrived++
  return [...rows.values()].sort((a, b) => b.year.localeCompare(a.year))
}
