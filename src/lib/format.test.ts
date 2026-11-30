import { afterEach, describe, expect, it, vi } from 'vitest'
import { formatBytes, formatDateTime, relativeTimeIt } from './format'

describe('formatBytes', () => {
  it('uses bytes under 1 KB', () => {
    expect(formatBytes(0)).toBe('0 B')
    expect(formatBytes(1023)).toBe('1023 B')
  })
  it('scales to KB/MB/GB with one decimal under 100', () => {
    expect(formatBytes(1024)).toBe('1.0 KB')
    expect(formatBytes(1536)).toBe('1.5 KB')
    expect(formatBytes(1024 * 1024)).toBe('1.0 MB')
    expect(formatBytes(5 * 1024 ** 3)).toBe('5.0 GB')
  })
  it('drops decimals from 100 up', () => {
    expect(formatBytes(200 * 1024)).toBe('200 KB')
  })
  it('stays in GB beyond the largest unit', () => {
    expect(formatBytes(2048 * 1024 ** 3)).toBe('2048 GB')
  })
})

describe('formatDateTime', () => {
  it('renders something non-empty containing the day', () => {
    expect(formatDateTime(new Date(2026, 9, 5, 14, 30).getTime())).toContain('5')
  })
})

describe('relativeTimeIt', () => {
  afterEach(() => vi.useRealTimers())
  it('reads in Italian from seconds to days', () => {
    vi.useFakeTimers()
    const now = Date.now()
    const ago = (s: number) => relativeTimeIt(now - s * 1000)
    expect(ago(2)).toBe('adesso')
    expect(ago(30)).toBe('30 s fa')
    expect(ago(5 * 60)).toBe('5 min fa')
    expect(ago(3 * 3600)).toBe('3 h fa')
    expect(ago(30 * 3600)).toBe('ieri')
    expect(ago(3 * 86400)).toBe('3 giorni fa')
  })
})
