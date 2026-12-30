import { describe, expect, it } from 'vitest'
import type { LifeDayFocus } from '../../../lib/db'
import { decodeTicksParam, encodeTicksParam, parseTicksJson, planTicks, type Tick } from './ticks'

const DAY = '2026-10-21'
const row = (slot: number, over: Partial<LifeDayFocus> = {}): LifeDayFocus => ({
  id: `${DAY}:${slot}`,
  day: DAY,
  slot,
  title: `Esempio ${slot}`,
  done: false,
  createdAt: 1,
  updatedAt: 1,
  ...over,
})
const tick = (slot: number, over: Partial<Tick> = {}): Tick => ({
  id: `${DAY}:${slot}`,
  title: `Esempio ${slot}`,
  state: 'done',
  ...over,
})

describe('planTicks', () => {
  it('ticks and cancels open lines', () => {
    const p = planTicks([tick(0), tick(1, { state: 'cancelled' })], [row(0), row(1), row(2)], 9)
    expect(p.upserts).toEqual([
      row(0, { done: true, updatedAt: 9 }),
      row(1, { cancelled: true, done: false, updatedAt: 9 }),
    ])
    expect(p.skipped).toBe(0)
  })

  it('never touches a line that is gone, renamed, done or cancelled', () => {
    const stored = [row(1, { title: 'Altro' }), row(2, { done: true }), row(3, { cancelled: true })]
    expect(planTicks([tick(0), tick(1), tick(2, { state: 'cancelled' }), tick(3)], stored, 9)).toEqual({
      upserts: [],
      skipped: 4,
    })
  })
})

describe('ticks link', () => {
  it('goes there and back', async () => {
    const ticks = [tick(0), tick(12, { state: 'cancelled', title: '🗓️ È così' })]
    expect(await decodeTicksParam(await encodeTicksParam(ticks))).toEqual({ ok: true, ticks })
  })

  it('refuses a damaged link and bad rows', async () => {
    expect((await decodeTicksParam('not-a-link')).ok).toBe(false)
    const bad = (rows: unknown) => parseTicksJson(JSON.stringify({ version: 1, rows })).ok
    expect(bad([tick(0), tick(0)])).toBe(false)
    expect(bad([{ ...tick(0), id: 'x' }])).toBe(false)
    expect(bad([{ ...tick(0), title: '' }])).toBe(false)
    expect(bad([{ ...tick(0), state: 'open' }])).toBe(false)
    expect(bad([])).toBe(true)
    expect(parseTicksJson('{"version":2,"rows":[]}').ok).toBe(false)
  })
})
