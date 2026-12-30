import { describe, expect, it } from 'vitest'
import { sanitizeVotes, toggleVote } from './votes'

describe('votes', () => {
  it('votes, changes and takes back', () => {
    expect(toggleVote({}, 'squat', 'down')).toEqual({ squat: 'down' })
    expect(toggleVote({ squat: 'down', plank: 'up' }, 'squat', 'up')).toEqual({ squat: 'up', plank: 'up' })
    expect(toggleVote({ squat: 'down', plank: 'up' }, 'squat', 'down')).toEqual({ plank: 'up' })
  })
  it('drops what is not a vote', () => {
    expect(sanitizeVotes({ squat: 'up', plank: 'x', pike: 1 })).toEqual({ squat: 'up' })
    expect(sanitizeVotes(null)).toEqual({})
    expect(sanitizeVotes(['up'])).toEqual({})
  })
})
