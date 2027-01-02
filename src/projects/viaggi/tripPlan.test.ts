import { deflateRawSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { parseTripPlan, unpackTripPlan } from './tripPlan'

const FILE = {
  version: 1,
  trip: 'ferrara',
  date: '2030-05-20',
  plan: [{ time: '09:30', title: 'Prova', note: 'una nota', link: 'https://example.com/a' }, { title: 'Senza ora' }],
  notes: ['acqua', ' '],
}
const read = (patch: object) => parseTripPlan(JSON.stringify({ ...FILE, ...patch }), 'ferrara')
const step = (patch: object) => () => read({ plan: [{ title: 'Prova', ...patch }] })

describe('parseTripPlan', () => {
  it('reads a file; the optional fields may be missing', () => {
    expect(read({})).toEqual({ id: 'ferrara', date: '2030-05-20', plan: FILE.plan, notes: ['acqua'] })
    expect(read({ notes: undefined }).notes).toEqual([])
  })

  it('refuses a wrong file, in words', () => {
    expect(() => parseTripPlan('{', 'ferrara')).toThrow('non è un JSON')
    expect(() => parseTripPlan('[]', 'ferrara')).toThrow('non contiene un programma')
    expect(() => read({ version: 2 })).toThrow('versione 1')
    expect(() => read({ trip: 'altrove' })).toThrow('non è per questo viaggio')
    expect(() => read({ date: '2030-02-31' })).toThrow('La data')
    expect(() => read({ plan: 'x' })).toThrow('“plan” deve essere un elenco')
    expect(step({ title: ' ' })).toThrow('voce 1: manca il titolo')
    expect(step({ time: '9.30' })).toThrow('09:30')
  })

  it('only http(s) links', () => {
    for (const link of ['javascript:alert(1)', ' JavaScript:alert(1)', 'data:text/html,x', 'example.com', 'http://'])
      expect(step({ link }), link).toThrow('http:// o https://')
  })
})

describe('unpackTripPlan', () => {
  it('reads the plan in a link; a cut link is refused, in words', async () => {
    const text = JSON.stringify({ ...FILE, notes: ['perché 🚆 è così'] })
    const packed = deflateRawSync(text).toString('base64url')
    expect(await unpackTripPlan(packed)).toBe(text)
    await expect(unpackTripPlan(packed.slice(0, -20))).rejects.toThrow('non si legge')
  })
})
