import { describe, expect, it } from 'vitest'
import { parseBgStats } from './bgstats'

const seat = (playerRefId: number) => ({ playerRefId, score: '42', winner: true, teamRole: 'Role' })
const at = { playDate: '2026-01-02 21:00:00' }
const file = {
  games: [
    { id: 5, name: 'Spirit Island', bggId: 162886, cooperative: true },
    { id: 6, name: 'Homemade ' },
  ],
  players: [
    { id: 1, name: 'Owner' },
    { id: 2, name: 'Nick' },
    { id: 3, name: 'Friend' },
  ],
  locations: [
    { id: 7, name: 'Alone' },
    { id: 8, name: 'Club' },
  ],
  userInfo: { meRefId: 1, bggUsername: 'nick' },
  plays: [
    { ...at, uuid: 'a', gameRefId: 5, locationRefId: 7, playerScores: [seat(2)] },
    { ...at, uuid: 'b', gameRefId: 6, locationRefId: 7, playerScores: [seat(2), seat(3)] },
    { ...at, uuid: 'c', gameRefId: 5, locationRefId: 8, durationMin: 40, board: 'V', playerScores: [seat(1), seat(3)] },
    { ...at, uuid: 'd', gameRefId: 5, ignored: true, playerScores: [seat(1)] },
  ],
}

describe('BG Stats import', () => {
  it('keeps every game as logged, the second name of the owner and the solo place included', () => {
    const plays = parseBgStats(JSON.stringify(file))
    expect(plays.map((p) => [p.id, p.game, p.alone, p.seats.map((s) => s.player)])).toEqual([
      ['a', '162886', true, ['Io']],
      ['b', 'Homemade', true, ['Io', 'Friend']],
      ['c', '162886', false, ['Io', 'Friend']],
    ])
    expect(plays[2]).toMatchObject({
      at: '2026-01-02 21:00',
      minutes: 40,
      place: 'Club',
      coop: true,
      variant: 'V',
      comment: '',
      seats: [{ role: 'Role', score: '42', winner: true }, {}],
    })
  })

  it('refuses a file without games', () => {
    expect(() => parseBgStats('{"games":[],"players":[],"plays":[]}')).toThrow('non ci sono partite')
    expect(() => parseBgStats('x')).toThrow('non si legge')
  })
})
