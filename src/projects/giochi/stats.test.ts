import { expect, it } from 'vitest'
import type { BoardPlay } from '../../lib/db'
import { byPractice, summary, wins } from './stats'

const play = (id: string, winners: string, change: Partial<BoardPlay> = {}): BoardPlay => ({
  ...{ id, game: 'g', name: 'G', at: `2026-01-0${id} 21:00`, minutes: 30, place: '', variant: '', comment: '' },
  ...{ coop: false, alone: false },
  seats: ['Io', 'A', 'B', 'C'].map((player) => ({ player, role: '', score: '', winner: winners.includes(player) })),
  ...change,
})
// Newest first.
const plays = [
  play('5', 'Io A B C', { coop: true, game: 'c' }),
  play('4', 'Io', { alone: true }),
  play('3', 'A'),
  play('2', 'Io'),
  play('1', 'A'),
]

it('wins: solo games stay out, competitive ones are compared with chance', () => {
  const w = wins(plays)
  expect(w.coop).toEqual({ plays: 1, won: 1 })
  expect(w.versus).toMatchObject({ plays: 3, won: 1, expected: 0.75, luck: true })
  expect(byPractice(plays).map((v) => [v.plays, v.won])).toEqual([
    [1, 0],
    [2, 1],
  ])
})

it('summary: a game is new only in the period of its first play', () => {
  expect(summary(plays, plays)).toMatchObject({ plays: 5, games: 2, fresh: 2, days: 5, h: 1 })
  expect(summary(plays.slice(0, 2), plays)).toMatchObject({ games: 2, fresh: 1 })
})
