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
    const { plays } = parseBgStats(JSON.stringify(file))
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

  it('keeps the titles: only a copy owned now is owned, since the last time it came in', () => {
    const copies = (statusOwned: number, paid = {}) => [{ statusOwned, metaData: JSON.stringify(paid) }]
    const metaData = (h: object) => JSON.stringify({ CollectionHistory: h })
    const { games } = parseBgStats(
      JSON.stringify({
        ...file,
        games: [
          {
            ...file.games[0],
            copies: copies(1, { PricePaid: '12.5', PricePaidCurrency: 'USD' }),
            metaData: metaData({ 20200103: 1, 20210203: 128, 20220303: 65 }),
          },
          { ...file.games[1], copies: copies(0), metaData: metaData({ 20200103: 1, 20210203: 128 }) },
          { id: 9, name: 'Wished', copies: [{ wishlistStatus: 1 }] },
        ],
      }),
    )
    expect(games.map((g) => [g.id, g.owned, g.since, g.price])).toEqual([
      ['162886', true, '2022-03-03', { amount: 12.5, currency: 'USD' }],
      ['Homemade', false, '', null],
      ['Wished', false, '', null],
    ])
  })

  it('has no solo place without a second player: a game at home with friends is not a solo one', () => {
    const plays = [
      { ...at, uuid: 'a', gameRefId: 5, locationRefId: 7, playerScores: [seat(1)] },
      { ...at, uuid: 'b', gameRefId: 5, locationRefId: 7, playerScores: [seat(1), seat(3)] },
    ]
    const read = parseBgStats(JSON.stringify({ ...file, plays, userInfo: { meRefId: 1, bggUsername: 'owner' } }))
    expect(read.plays.map((p) => p.alone)).toEqual([true, false])
  })

  it('gives each title one status: what is here first, and for trade only when it is here', () => {
    const status = (...copies: object[]) => {
      const { games } = parseBgStats(JSON.stringify({ ...file, games: [{ ...file.games[0], copies }, file.games[1]] }))
      return [games[0]!.status, games[0]!.forTrade]
    }
    expect(status({ statusOwned: 1, statusForTrade: 1, statusPrevOwned: 1 })).toEqual(['owned', true])
    expect(status({ statusPrevOwned: 1, statusForTrade: 1 }, { statusOwned: 1 })).toEqual(['owned', false])
    expect(status({ statusPrevOwned: 1 }, { statusPreordered: 1 })).toEqual(['coming', false])
    expect(status({ statusOwned: 0, statusPrevOwned: 1, wishlistStatus: 3, statusForTrade: 1 })).toEqual([
      'past',
      false,
    ])
    expect(status({ statusOwned: 0, wishlistStatus: 3, statusWantInTrade: 1 })).toEqual(['other', false])
    expect(status()).toEqual(['other', false])
  })

  it('refuses a file without games', () => {
    expect(() => parseBgStats('{"games":[],"players":[],"plays":[]}')).toThrow('non ci sono partite')
    expect(() => parseBgStats('x')).toThrow('non si legge')
  })
})
