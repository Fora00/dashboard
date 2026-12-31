import { describe, expect, it } from 'vitest'
import type { LifeDayFocus, LifeEntry, LifeWeek } from '../../../lib/db'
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

const on = (lines: LifeDayFocus[], weeks: LifeWeek[] = [], entries: LifeEntry[] = []) => ({ lines, weeks, entries })

describe('planTicks', () => {
  it("closes the week's ⭐ still open with that title, and no other", () => {
    const WEEK = '2026-10-19'
    const focus = ['a', 'b', 'c', 'd'].map((id) => ({ id, title: `Stella ${id}` }))
    const week = { id: WEEK, week: WEEK, plan: { week: WEEK, focus } } as unknown as LifeWeek
    const star = (id: string, over: Partial<Tick> = {}): Tick => ({
      id: `${WEEK}:focus:${id}`,
      title: `Stella ${id}`,
      state: 'done',
      ...over,
    })
    const entry = (ref: string, value: object, createdAt: number) =>
      ({ id: `${WEEK}:focus:${ref}`, week: WEEK, kind: 'focus', ref, value, createdAt }) as unknown as LifeEntry
    const p = planTicks(
      [star('a'), star('b', { state: 'cancelled' }), star('c'), star('d', { title: 'Altro' }), star('gone')],
      on([], [week], [entry('b', { done: false }, 3), entry('c', { done: true }, 3)]),
      9,
      DAY,
    )
    expect(p.stars.map((s) => [s.entry.ref, s.entry.value, s.entry.createdAt, s.entry.day])).toEqual([
      ['a', { done: true }, 9, DAY],
      ['b', { done: false, cancelled: true }, 3, DAY],
    ])
    expect(p.skipped).toBe(3)
  })

  it('ticks and cancels open lines', () => {
    const p = planTicks([tick(0), tick(1, { state: 'cancelled' })], on([row(0), row(1), row(2)]), 9, DAY)
    expect(p.upserts).toEqual([
      row(0, { done: true, updatedAt: 9 }),
      row(1, { cancelled: true, done: false, updatedAt: 9 }),
    ])
    expect(p.skipped).toBe(0)
  })

  it('never touches a line that is gone, renamed, done or cancelled', () => {
    const stored = [row(1, { title: 'Altro' }), row(2, { done: true }), row(3, { cancelled: true })]
    expect(planTicks([tick(0), tick(1), tick(2, { state: 'cancelled' }), tick(3)], on(stored), 9, DAY)).toEqual({
      upserts: [],
      stars: [],
      skipped: 4,
    })
  })
})

describe('ticks link', () => {
  it('goes there and back', async () => {
    const ticks = [tick(0), tick(12, { state: 'cancelled', title: '🗓️ È così' }), tick(0, { id: `${DAY}:focus:a-1` })]
    expect(await decodeTicksParam(await encodeTicksParam(ticks))).toEqual({ ok: true, ticks })
  })

  it('refuses a damaged link and bad rows', async () => {
    expect((await decodeTicksParam('not-a-link')).ok).toBe(false)
    const bad = (rows: unknown) => parseTicksJson(JSON.stringify({ version: 1, rows })).ok
    expect(bad([tick(0), tick(0)])).toBe(false)
    expect(bad([{ ...tick(0), id: `${DAY}:sunday:a` }])).toBe(false)
    expect(bad([{ ...tick(0), title: '' }])).toBe(false)
    expect(bad([{ ...tick(0), state: 'open' }])).toBe(false)
    expect(bad([])).toBe(true)
    expect(parseTicksJson('{"version":2,"rows":[]}').ok).toBe(false)
  })
})
