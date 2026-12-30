import { beforeEach, describe, expect, it, vi } from 'vitest'
import { carryEngineFlags } from './engineFlags'

const store = new Map<string, string>()
beforeEach(() => {
  store.clear()
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  })
})

describe('carryEngineFlags', () => {
  it('moves a pending union and the holds to the merged engine, once', () => {
    store.set('dashboard.sync-seed.p.b', '1')
    store.set('dashboard.sync-seed.p.c', '0')
    store.set('dashboard.sync-empty.p.a', JSON.stringify({ rows: 30, pushed: ['a x'] }))
    store.set('dashboard.sync-empty.p.b', JSON.stringify({ rows: 25, pushed: ['b y'] }))
    carryEngineFlags('p', ['b', 'c'], 'a')
    carryEngineFlags('p', ['b', 'c'], 'a')
    expect([...store.keys()].sort()).toEqual(['dashboard.sync-empty.p.a', 'dashboard.sync-seed.p.a'])
    expect(store.get('dashboard.sync-seed.p.a')).toBe('1')
    expect(JSON.parse(store.get('dashboard.sync-empty.p.a')!)).toEqual({ rows: 55, pushed: ['a x', 'b y'] })
  })
  it('writes nothing when there is nothing to carry', () => {
    carryEngineFlags('p', ['b'], 'a')
    expect(store.size).toBe(0)
  })
})
