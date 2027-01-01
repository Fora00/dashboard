import { expect, it } from 'vitest'
import type { SpiritPlay } from '../../lib/db'
import { byDifficulty, byYear } from './insights'

const play = (year: number, difficulty: number | null, won: boolean): SpiritPlay => ({
  ...{ id: '', at: `${year}-01-01 21:00`, won, adversary: '', level: null, difficulty, thematic: false },
  ...{ score: null, minutes: null, seats: [], place: '', note: '' },
})

it('a year of hard games is compared with hard games', () => {
  const plays = [
    ...[play(2024, 1, true), play(2024, 2, true), play(2024, 9, false), play(2024, null, true)],
    ...[play(2025, 9, true), play(2025, 10, false), play(2025, 8, false)],
  ]
  expect(byDifficulty(plays).map((b) => [b.won, b.plays])).toEqual([
    [2, 2],
    [0, 0],
    [0, 0],
    [1, 4],
  ])
  expect(byYear(plays)).toEqual([
    { name: '2024', plays: 3, won: 2, expected: 2.25 },
    { name: '2025', plays: 3, won: 1, expected: 0.75 },
  ])
})
