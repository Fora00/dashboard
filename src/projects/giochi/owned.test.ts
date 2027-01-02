import { expect, it } from 'vitest'
import type { BoardGame, MoneyTransaction } from '../../lib/db'
import { points } from './details'
import { ESSENTIAL_PLAYS, gameYears, isEssential, shelf } from './owned'

const game = (since: string, owned = true) => ({ owned, since }) as BoardGame
const tx = (date: string, amount: number, category = 'Gdt') => ({ date, amount, category }) as MoneyTransaction

it('years: money in and out apart, other categories out, the first import is not an arrival', () => {
  const money = [
    tx('2030-02-01', -3000),
    tx('2030-03-01', 1000),
    tx('2031-01-01', -500),
    tx('2031-01-01', -900, 'Cibo'),
  ]
  const games = [game('2029-05-05'), game('2030-01-01'), game('2031-01-01'), game('2031-02-02', false)]
  expect(gameYears(money, games)).toEqual([
    { year: '2031', bought: 500, sold: 0, arrived: 1 },
    { year: '2030', bought: 3000, sold: 1000, arrived: 1 },
  ])
})

it('scores: numbers and sums typed while counting', () => {
  expect(['42', '-3', '12+5-3', '1,5', '', 'vinto', '3-'].map(points)).toEqual([42, -3, 14, 1.5, null, null, null])
})

it('essential: played often and at more than one table size, never an expansion', () => {
  const row = (plays: number, sizes: number[], expansion = false) =>
    isEssential({ game: { expansion } as BoardGame, plays, last: '', sizes })
  expect(row(ESSENTIAL_PLAYS, [1, 2])).toBe(true)
  expect([row(ESSENTIAL_PLAYS - 1, [1, 2]), row(99, [2]), row(99, [1, 2], true)]).toEqual([false, false, false])
})

it('shelf: one status at a time; a title imported before the status existed only counts when owned', () => {
  const titles = [
    { id: 'old', owned: true },
    { id: 'old-not', owned: false },
    { id: 'new', owned: true, status: 'owned' },
    { id: 'sold', owned: false, status: 'past' },
  ] as BoardGame[]
  const ids = (...status: Parameters<typeof shelf>[2][]) =>
    status.map((s) => shelf(titles, [], s).map((r) => r.game.id))
  expect(ids('owned', 'past', 'other', 'coming')).toEqual([['old', 'new'], ['sold'], [], []])
})
