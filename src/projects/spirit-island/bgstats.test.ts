import { describe, expect, it } from 'vitest'
import { parseBgStats, readAdversary } from './bgstats'
import { spiritName } from './spiritNames'

describe('BG Stats import', () => {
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

  it('takes only the Spirit Island games, the second name of the owner included', () => {
    const play = { uuid: 'a', gameRefId: 5, playDate: '2026-01-02 21:00:00', durationMin: 40, board: 'England 2 (4)' }
    const seat = { playerRefId: 2, score: '42', winner: true, teamRole: 'Thunderspeaker／River surges in sunlight' }
    const file = {
      games: [
        { id: 5, name: 'Spirit Island', bggId: 162886 },
        { id: 6, name: 'Other', bggId: 1 },
      ],
      players: [
        { id: 1, name: 'Owner' },
        { id: 2, name: 'Nick' },
        { id: 3, name: 'Friend' },
      ],
      locations: [],
      userInfo: { meRefId: 1, bggUsername: 'nick' },
      plays: [
        { ...play, playerScores: [seat, { playerRefId: 3, score: '42', winner: true }] },
        { ...play, uuid: 'b', gameRefId: 6, playerScores: [seat] },
        { ...play, uuid: 'c', ignored: true, playerScores: [seat] },
      ],
    }
    expect(parseBgStats(JSON.stringify(file))).toEqual([
      {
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
      },
    ])
    expect(() => parseBgStats('{"games":[],"players":[],"plays":[]}')).toThrow('Spirit Island')
  })

  it('at the place of the solo games every player is the owner', () => {
    const play = { gameRefId: 5, playDate: '2026-01-02 21:00:00' }
    const seat = (playerRefId: number, teamRole = '') => ({ playerRefId, teamRole })
    const file = {
      games: [{ id: 5, name: 'Spirit Island', bggId: 162886 }],
      players: [
        { id: 1, name: 'Owner' },
        { id: 2, name: 'Nick' },
        { id: 3, name: 'Left hand' },
        { id: 4, name: 'Right hand' },
      ],
      locations: [
        { id: 7, name: 'Alone' },
        { id: 8, name: 'Club' },
      ],
      userInfo: { meRefId: 1, bggUsername: 'Nick' },
      plays: [
        { ...play, uuid: 'a', locationRefId: 7, playerScores: [seat(2)] },
        { ...play, uuid: 'b', locationRefId: 7, playerScores: [seat(3, 'Thunderspeaker'), seat(4, 'Hearth vigil')] },
        { ...play, uuid: 'c', locationRefId: 8, playerScores: [seat(1), seat(3)] },
      ],
    }
    expect(parseBgStats(JSON.stringify(file)).map((p) => p.seats)).toEqual([
      [{ player: 'Io', spirits: [] }],
      [{ player: 'Io', spirits: ['Thunderspeaker', 'Hearth-Vigil'] }],
      [
        { player: 'Io', spirits: [] },
        { player: 'Left hand', spirits: [] },
      ],
    ])
  })
})
