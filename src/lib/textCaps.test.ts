import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { db, resetDb } from '../test/fakeDb'
import { drain } from '../test/drain'
import { addHabit, clipEmoji, MAX_EMOJI_LENGTH, MAX_NAME_LENGTH } from './habitSync'

beforeEach(resetDb)
// Let the engine's background flush go quiet before the next resetDb closes the db.
afterEach(() => drain(async () => String(await db.outbox.count())))

const long = (n: number) => 'x'.repeat(n + 50)

describe('client text caps mirror the server CHECK constraints', () => {
  it('habit name and emoji are capped, empty emoji defaults', async () => {
    const h = await addHabit(long(MAX_NAME_LENGTH), '🙂'.repeat(10))
    expect(h.name).toHaveLength(MAX_NAME_LENGTH)
    expect(h.emoji.length).toBeLessThanOrEqual(MAX_EMOJI_LENGTH)
    expect(h.emoji).toBe('🙂'.repeat(4))
    expect((await addHabit('y', '')).emoji).toBe('✅')
  })

  it('clipEmoji never leaves half a surrogate pair', () => {
    expect(clipEmoji('a'.repeat(7) + '🙂')).toBe('a'.repeat(7))
    expect(clipEmoji(' ✅ ')).toBe('✅')
  })
})
