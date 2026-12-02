import { describe, expect, it } from 'vitest'
import type { LifeWeek } from '../../../lib/db'
import { LIFE_CAPS, diffPlans, parseWeekJson, validatePlan, weekEngines } from './index'

const base = { version: 1, week: '2026-01-05' }
// The shape ~/life/_sync/engine-attention.py --json prints (sum 99, rounding).
const engines = {
  attention: {
    'physical-health': 0,
    emotions: 0,
    mind: 33,
    relationships: 40,
    career: 3,
    money: 7,
    environment: 8,
    me: 0,
    system: 8,
  },
  lens: 'physical-health',
  lensNote: '  Climbing twice a week  ',
}
const parse = (e: unknown) => parseWeekJson(JSON.stringify({ ...base, engines: e }))
const errorsOf = (e: unknown) => {
  const r = parse(e)
  return r.ok ? [] : r.errors
}

describe('week engines: validation', () => {
  it('accepts the Mac shape, trims the note, keeps canonical key order', () => {
    const r = parse({ ...engines, attention: Object.fromEntries(Object.entries(engines.attention).reverse()) })
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.plan.engines).toEqual({ ...engines, lensNote: 'Climbing twice a week' })
    expect(Object.keys(r.plan.engines!.attention)).toEqual(Object.keys(engines.attention))
  })

  it('is absent from old plans, which still validate exactly as before', () => {
    const r = parseWeekJson(JSON.stringify(base))
    expect(r.ok).toBe(true)
    expect(r.ok && 'engines' in r.plan).toBe(false)
    const n = parse(null)
    expect(n.ok && 'engines' in n.plan).toBe(false)
  })

  it('accepts partial attention, a null lens and a missing note', () => {
    const r = parse({ attention: { mind: 50 }, lens: null })
    expect(r.ok && r.plan.engines).toEqual({ attention: { mind: 50 }, lens: null, lensNote: '' })
    expect(parse({ attention: { mind: 60, me: 42 } }).ok).toBe(true) // 102: rounding
  })

  it('re-validates a normalized plan (importWeek path)', () => {
    const r = parse(engines)
    expect(r.ok && validatePlan(r.plan).ok).toBe(true)
  })

  it('refuses an unknown key', () => {
    expect(errorsOf({ ...engines, attention: { health: 10 } })).toEqual([expect.stringContaining('attention.health')])
    expect(errorsOf({ ...engines, extra: 1 })).toEqual(['engines.extra is not a known field'])
  })

  it('refuses shares out of range or not integers', () => {
    expect(parse({ attention: { mind: 101 } }).ok).toBe(false)
    expect(parse({ attention: { mind: -1 } }).ok).toBe(false)
    expect(parse({ attention: { mind: 12.5 } }).ok).toBe(false)
    expect(parse({ attention: { mind: '12' } }).ok).toBe(false)
    expect(parse({ attention: [] }).ok).toBe(false)
    expect(parse({ lens: null }).ok).toBe(false)
  })

  it('refuses a sum over 100 plus rounding', () => {
    expect(errorsOf({ attention: { mind: 60, me: 43 } })).toEqual([expect.stringContaining('adds up to 103%')])
  })

  it('refuses a note too long or on several lines', () => {
    expect(parse({ ...engines, lensNote: 'x'.repeat(LIFE_CAPS.engineLensNote) }).ok).toBe(true)
    expect(parse({ ...engines, lensNote: 'x'.repeat(LIFE_CAPS.engineLensNote + 1) }).ok).toBe(false)
    expect(parse({ ...engines, lensNote: 'a\nb' }).ok).toBe(false)
  })

  it('refuses a lens that is not an engine key', () => {
    expect(parse({ ...engines, lens: 'me' }).ok).toBe(false)
    expect(parse({ ...engines, lens: 'Health' }).ok).toBe(false)
  })
})

describe('week engines: diff and accessor', () => {
  const plan = (e: unknown) => {
    const r = parse(e)
    if (!r.ok) throw new Error(r.errors.join('; '))
    return r.plan
  }
  const old = plan(undefined)
  const withE = plan(engines)

  it('says "Engine: aggiunti/cambiati/rimossi" and nothing when equal', () => {
    expect(diffPlans(old, withE).summary).toEqual(['Engine: aggiunti'])
    expect(diffPlans(withE, plan({ ...engines, lens: 'mind' })).summary).toEqual(['Engine: cambiati'])
    expect(diffPlans(withE, plan({ ...engines, attention: { ...engines.attention, mind: 34 } })).engines).toBe(
      'changed',
    )
    expect(diffPlans(withE, old).summary).toEqual(['Engine: rimossi'])
    const same = diffPlans(withE, plan(engines))
    expect(same.unchanged).toBe(true)
    expect(same.engines).toBeNull()
    expect(diffPlans(old, plan(undefined)).engines).toBeNull()
  })

  it('weekEngines reads a week or a plan, null when absent or malformed', () => {
    const week: LifeWeek = { id: base.week, week: base.week, plan: withE, importedAt: 0, updatedAt: 0 }
    expect(weekEngines(week)).toEqual(withE.engines)
    expect(weekEngines(withE)).toEqual(withE.engines)
    expect(weekEngines(old)).toBeNull()
    expect(weekEngines(null)).toBeNull()
    const bad = (e: unknown) => weekEngines({ ...old, engines: e } as never)
    expect(bad({ attention: { nope: 1 }, lens: null, lensNote: '' })).toBeNull()
    expect(bad({ attention: { mind: 200 }, lens: null, lensNote: '' })).toBeNull()
    expect(bad({ attention: { mind: 1 }, lens: 'x', lensNote: '' })).toBeNull()
    expect(bad('x')).toBeNull()
  })
})
