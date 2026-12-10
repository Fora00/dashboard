import { describe, expect, it } from 'vitest'
import { OFFLINE_SINCE_AFTER_MS, PENDING_SINCE_KEY, offlineSinceLabel, trackPendingSince } from './offlineSince'

const DAY = 24 * 60 * 60_000

function memStore() {
  const m = new Map<string, string>()
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
    m,
  }
}

describe('offlineSinceLabel', () => {
  it('is quiet with nothing pending, no start time, or under a day', () => {
    expect(offlineSinceLabel(0, 0, 5 * DAY)).toBeNull()
    expect(offlineSinceLabel(3, null, 5 * DAY)).toBeNull()
    expect(offlineSinceLabel(3, 0, OFFLINE_SINCE_AFTER_MS - 1)).toBeNull()
  })
  it('counts changes and whole days', () => {
    expect(offlineSinceLabel(1, 0, DAY)).toBe('⏳ 1 modifica da sincronizzare · da 1 giorno')
    expect(offlineSinceLabel(12, 0, 3 * DAY + 5)).toBe('⏳ 12 modifiche da sincronizzare · da 3 giorni')
  })
})

describe('trackPendingSince', () => {
  it('starts the clock on the first pending change and keeps it', () => {
    const s = memStore()
    expect(trackPendingSince(2, 100, s)).toBe(100)
    expect(trackPendingSince(5, 900, s)).toBe(100)
    expect(s.m.get(PENDING_SINCE_KEY)).toBe('100')
  })
  it('clears it once everything is sent', () => {
    const s = memStore()
    trackPendingSince(2, 100, s)
    expect(trackPendingSince(0, 200, s)).toBeNull()
    expect(s.m.has(PENDING_SINCE_KEY)).toBe(false)
    expect(trackPendingSince(1, 300, s)).toBe(300)
  })
  it('ignores a corrupt stored value', () => {
    const s = memStore()
    s.setItem(PENDING_SINCE_KEY, 'x')
    expect(trackPendingSince(1, 400, s)).toBe(400)
  })
})
