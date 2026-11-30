import type { Session } from '@supabase/supabase-js'
import { describe, expect, it } from 'vitest'
import { createAuthStore } from './authStore'
import type { OwnerResult } from './ownerCache'

const sess = (userId: string, token = 't1') =>
  ({ access_token: token, user: { id: userId, email: `${userId}@x.it` } }) as unknown as Session

const tick = () => new Promise((r) => setTimeout(r, 0))

function setup(opts: { initial?: Session | null; rpc?: (n: number) => OwnerResult | Error } = {}) {
  const cache = new Map<string, boolean>()
  let emit: (s: Session | null) => void = () => {}
  let listenersAttached = 0
  let rpcCalls = 0
  const store = createAuthStore({
    getSession: async () => opts.initial ?? null,
    onAuthChange: (cb) => {
      listenersAttached++
      emit = cb
      return () => {}
    },
    isOwnerRpc: async () => {
      rpcCalls++
      const r = opts.rpc ? opts.rpc(rpcCalls) : { data: true, error: null }
      if (r instanceof Error) throw r
      return r
    },
    readCachedOwner: (id) => cache.get(id),
    resolveOwner: (id, res) => {
      if (res && !res.error) {
        cache.set(id, Boolean(res.data))
        return Boolean(res.data)
      }
      return cache.get(id) ?? false
    },
  })
  return {
    store,
    cache,
    emit: (s: Session | null) => emit(s),
    rpcCalls: () => rpcCalls,
    listenersAttached: () => listenersAttached,
  }
}

describe('authStore', () => {
  it('starts loading, then holds the stored session; many subscribers share one listener', async () => {
    const t = setup({ initial: sess('u1') })
    expect(t.store.getSession()).toBeUndefined()
    expect(t.store.getOwner()).toBeUndefined()
    let notified = 0
    for (let i = 0; i < 26; i++) t.store.subscribe(() => notified++)
    await tick()
    expect(t.listenersAttached()).toBe(1)
    expect(t.store.getSession()?.user.id).toBe('u1')
    expect(notified).toBeGreaterThan(0)
    expect(t.store.getOwner()).toBe(true)
    expect(t.rpcCalls()).toBe(1)
  })

  it('a token refresh for the same user does not refire is_owner', async () => {
    const t = setup({ initial: sess('u1') })
    t.store.subscribe(() => {})
    await tick()
    t.emit(sess('u1', 't2'))
    t.emit(sess('u1', 't3'))
    await tick()
    expect(t.rpcCalls()).toBe(1)
    expect(t.store.getSession()?.access_token).toBe('t3')
    expect(t.store.getOwner()).toBe(true)
  })

  it('asks again once per user change, never returning the previous user answer', async () => {
    const t = setup({
      initial: sess('owner'),
      rpc: (n) => ({ data: n === 1, error: null }),
    })
    t.store.subscribe(() => {})
    await tick()
    expect(t.store.getOwner()).toBe(true)
    t.emit(sess('guest'))
    // Nothing cached for the guest yet: loading, not the owner's true.
    expect(t.store.getOwner()).toBeUndefined()
    await tick()
    expect(t.store.getOwner()).toBe(false)
    expect(t.rpcCalls()).toBe(2)
    t.emit(null)
    expect(t.store.getSession()).toBeNull()
    expect(t.store.getOwner()).toBe(false)
  })

  it('offline: falls back to the cached answer, retries on the next auth event only', async () => {
    const t = setup({
      initial: sess('u1'),
      rpc: (n) => (n === 1 ? new Error('Failed to fetch') : { data: true, error: null }),
    })
    t.cache.set('u1', true)
    t.store.subscribe(() => {})
    await tick()
    expect(t.store.getOwner()).toBe(true)
    expect(t.rpcCalls()).toBe(1)
    // Back online, the next refresh retries once; later refreshes do not.
    t.emit(sess('u1', 't2'))
    await tick()
    t.emit(sess('u1', 't3'))
    await tick()
    expect(t.rpcCalls()).toBe(2)
  })

  it('an rpc error with nothing cached reads as not-owner', async () => {
    const t = setup({ initial: sess('u1'), rpc: () => ({ data: null, error: { message: 'x' } }) })
    t.store.subscribe(() => {})
    await tick()
    expect(t.store.getOwner()).toBe(false)
    expect(t.cache.size).toBe(0)
  })

  it('without a client: signed out and not owner, nothing to load', () => {
    const store = createAuthStore(null)
    expect(store.getSession()).toBeNull()
    expect(store.getOwner()).toBe(false)
  })
})
