import { describe, expect, it } from 'vitest'
import type { BoardPlay } from '../../lib/db'
import { readAdversary, readSpiritPlay, SPIRIT_ISLAND } from './reader'
import { spiritName } from './spiritNames'

describe('Spirit Island games', () => {
  it.each([
    ['Prussia 3 (6)', 'prussia', 3, false],
    ['Hasburg mining B (1)', 'mining', 0, false],
    ['Hasburg 3 -> lvl 6', 'habsburg', 3, false],
    ['Lvl 7 F3 pt22', 'france', 3, false],
    ['Diff 7  I lvl 4', 'england', 4, false],
    ['Lvl 1 PB 9pt', 'prussia', 0, false],
    ['Prussia 3T -> 7', 'prussia', 3, true],
  ])('reads "%s"', (text, adversary, level, thematic) => {
    expect(readAdversary(text)).toEqual({ adversary, level, thematic })
  })

  it.each(['Lv 2', 'B', '', 'Bella partita'])('does not guess from "%s"', (text) => {
    expect(readAdversary(text)).toBeNull()
  })

  it('knows a spirit typed with mistakes, and keeps a name it does not know', () => {
    expect(spiritName('Hearth Of The Wildfire')).toBe('Heart of the Wildfire')
    expect(spiritName('Hearth vigil')).toBe('Hearth-Vigil')
    expect(spiritName('Something Else')).toBe('Something Else')
  })

  const seat = (player: string, role = '') => ({ player, role, score: '42', winner: true })
  const play: BoardPlay = {
    id: 'a',
    game: SPIRIT_ISLAND,
    name: 'Spirit Island',
    at: '2026-01-02 21:00',
    minutes: 40,
    place: '',
    coop: true,
    alone: false,
    seats: [seat('Io', 'Thunderspeaker／River surges in sunlight'), seat('Friend')],
    variant: 'England 2 (4)',
    comment: '',
  }

  it('reads a game in company', () => {
    expect(readSpiritPlay(play)).toEqual({
      id: 'a',
      at: '2026-01-02 21:00',
      won: true,
      adversary: 'england',
      level: 2,
      difficulty: 4,
      thematic: false,
      score: 42,
      minutes: 40,
      seats: [
        { player: 'Io', spirits: ['Thunderspeaker', 'River Surges in Sunlight'] },
        { player: 'Friend', spirits: [] },
      ],
      place: '',
      note: 'England 2 (4)',
    })
  })

  it('alone, every spirit on the table is the owner’s', () => {
    const seats = [seat('Left hand', 'Thunderspeaker'), seat('Right hand', 'Hearth vigil')]
    expect(readSpiritPlay({ ...play, alone: true, seats }).seats).toEqual([
      { player: 'Io', spirits: ['Thunderspeaker', 'Hearth-Vigil'] },
    ])
  })
})
