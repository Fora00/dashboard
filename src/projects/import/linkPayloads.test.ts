import { describe, expect, it } from 'vitest'
import { encodeHabitsLink } from '../habits/habitsPlan'
import { encodeDayFocusLink, encodeImportLink } from '../life/model'
import type { LifePlan } from '../../lib/db'
import { decodeHabitsPayload, decodeOggiPayload, decodeWeekPayload } from './linkPayloads'

// Hub decoders of the plain-JSON links (IM3-IM5): the `d` of each kind's own
// link decodes to the same payload its page validates. Made-up content only.

const d = (link: string) => link.slice(link.indexOf('?d=') + 3)
const b64 = (json: unknown) => Buffer.from(JSON.stringify(json), 'utf8').toString('base64url')

describe('decodeOggiPayload', () => {
  it('round-trips the /oggi link', () => {
    const plan = { day: '2026-12-02', lines: ['Esempio A', '! Esempio U', '~ Esempio L'] }
    expect(decodeOggiPayload(d(encodeDayFocusLink(plan)))).toEqual({ ok: true, payload: plan })
  })

  it('refuses a damaged param, bad JSON and an invalid day', () => {
    expect(decodeOggiPayload('a&b').ok).toBe(false)
    expect(decodeOggiPayload(Buffer.from('{nope', 'utf8').toString('base64url'))).toEqual({
      ok: false,
      errors: ['Not valid JSON'],
    })
    const r = decodeOggiPayload(b64({ day: 'oggi', lines: ['x'] }))
    expect(r.ok).toBe(false)
  })

  it('refuses more than 3 plain lines', () => {
    expect(decodeOggiPayload(b64({ day: '2026-12-02', lines: ['a', 'b', 'c', 'd'] })).ok).toBe(false)
  })
})

describe('decodeWeekPayload', () => {
  const plan = {
    version: 1,
    week: '2026-11-30',
    focus: [{ id: 'f1', title: 'Focus test' }],
    rules: [],
    tasks: [],
    trackers: [],
    sundayCheck: [],
    checkins: [],
  } as unknown as LifePlan

  it('round-trips the /settimana link', () => {
    const r = decodeWeekPayload(d(encodeImportLink(plan)))
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(r.payload.plan.week).toBe('2026-11-30')
      expect(r.payload.plan.focus.map((f) => f.title)).toEqual(['Focus test'])
      expect(Array.isArray(r.payload.warnings)).toBe(true)
    }
  })

  it('refuses a week that does not validate', () => {
    expect(decodeWeekPayload(b64({ version: 1, week: 'not-a-week' })).ok).toBe(false)
    expect(decodeWeekPayload('').ok).toBe(false)
  })
})

describe('decodeHabitsPayload', () => {
  it('round-trips the habits link', () => {
    const plan = { asOf: '2026-11-02', habits: [{ name: 'Habit test A', engine: 'mind' as const }] }
    const r = decodeHabitsPayload(d(encodeHabitsLink(plan)))
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.payload.habits.map((h) => h.name)).toEqual(['Habit test A'])
  })

  it('refuses a plan without habits', () => {
    expect(decodeHabitsPayload(b64({ asOf: '2026-11-02' })).ok).toBe(false)
  })
})
