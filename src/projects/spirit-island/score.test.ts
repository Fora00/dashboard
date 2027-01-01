import { describe, expect, it } from 'vitest'
import { difficulty, NEW_GAME, score } from './score'

describe('Spirit Island score', () => {
  it('victory: 5 x difficulty + 10 + 2 per card left, whole groups of dahan and blight', () => {
    const g = {
      ...NEW_GAME,
      players: 3,
      adversary: 'england',
      level: 3,
      cardsLeft: 4,
      cardsOut: 9,
      dahan: 11,
      blight: 5,
    }
    expect(score(g)).toEqual({ difficulty: 30, win: 10, cards: 8, dahan: 3, blight: 1, total: 50 })
  })

  it('defeat: 2 x difficulty + 1 per card out of the deck, no bonus', () => {
    const g = { ...NEW_GAME, won: false, adversary: 'sweden', level: 6, cardsLeft: 4, cardsOut: 9, dahan: 3, blight: 8 }
    expect(score(g)).toEqual({ difficulty: 16, win: 0, cards: 9, dahan: 1, blight: 4, total: 22 })
  })

  it('difficulty adds adversary, scenario, map and the correction', () => {
    const g = { ...NEW_GAME, adversary: 'france', level: 2, scenario: 'terror', map: 'thematic', adjust: -1 } as const
    expect(difficulty(g)).toBe(10)
  })
})
