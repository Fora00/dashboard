// SY1 sync switch (src/lib/syncSwitch.ts): default by role, stored choice,
// fail closed, no answer until this session's prefs pull, delete scope.
import { describe, expect, it, vi } from 'vitest'
import '../test/fakeDb'
import type { FakeSupabase } from '../test/fakeSupabase'

const fake = await vi.hoisted(async () => {
  const { createFakeSupabase } = await import('../test/fakeSupabase')
  return createFakeSupabase() as FakeSupabase
})
vi.mock('./sync', () => ({
  get supabase() {
    return fake.client
  },
  syncEnabled: true,
}))

const { cloudDeleteAllowed, createSyncSwitch, effectiveSync } = await import('./syncSwitch')
type SwitchDeps = Parameters<typeof createSyncSwitch>[0]

const tick = () => new Promise<void>((r) => setTimeout(r, 0))

function setup(over: Partial<SwitchDeps> = {}) {
  const choices: Record<string, boolean | null | undefined> = {}
  let owner: boolean | Error = false
  let offline = false
  let onChoices: (() => void) | null = null
  const sw = createSyncSwitch({
    readChoice: async (id) => choices[id],
    isOwner: async () => {
      if (owner instanceof Error) throw owner
      return owner
    },
    offline: () => offline,
    watchChoices: (cb) => {
      onChoices = cb
      return () => (onChoices = null)
    },
    freshTimeoutMs: 1000,
    ...over,
  })
  return {
    sw,
    choices,
    setOwner: (v: boolean | Error) => (owner = v),
    setOffline: (v: boolean) => (offline = v),
    changeChoices: () => onChoices?.(),
    watching: () => onChoices !== null,
  }
}

/** Settled state of a promise right now: 'pending' or its value / 'error'. */
async function peek<T>(p: Promise<T>): Promise<T | 'pending' | 'error'> {
  let out: T | 'pending' | 'error' = 'pending'
  p.then(
    (v) => (out = v),
    () => (out = 'error'),
  )
  await tick()
  return out
}

describe('isOn', () => {
  it('defaults by role: owner on, guest off', async () => {
    const t = setup()
    t.sw.prefsPulled('u', true)
    expect(await t.sw.isOn('todo', 'u')).toBe(false)
    t.setOwner(true)
    expect(await t.sw.isOn('todo', 'u')).toBe(true)
  })

  it('a stored choice beats the default, both ways', async () => {
    const t = setup()
    t.sw.prefsPulled('u', true)
    t.choices.todo = true
    expect(await t.sw.isOn('todo', 'u')).toBe(true)
    t.setOwner(true)
    t.choices.life = false
    expect(await t.sw.isOn('life', 'u')).toBe(false)
    t.choices.life = null
    expect(await t.sw.isOn('life', 'u')).toBe(true)
  })

  it('fails closed: an owner check that cannot answer is an error, not a guess', async () => {
    const t = setup()
    t.sw.prefsPulled('u', true)
    t.setOwner(new Error('rpc down'))
    await expect(t.sw.isOn('todo', 'u')).rejects.toThrow()
    // A stored choice needs no owner check.
    t.choices.todo = true
    expect(await t.sw.isOn('todo', 'u')).toBe(true)
  })

  it("waits for this session's prefs pull for this user before answering", async () => {
    const t = setup()
    t.choices.todo = true
    const answer = t.sw.isOn('todo', 'u')
    expect(await peek(answer)).toBe('pending')
    t.sw.prefsPulled('someone-else', true)
    expect(await peek(answer)).toBe('pending')
    t.sw.prefsPulled('u', true)
    expect(await answer).toBe(true)
  })

  it('a failed prefs pull or being offline falls back to the stored choice', async () => {
    const t = setup()
    t.choices.todo = true
    const a = t.sw.isOn('todo', 'u')
    t.sw.prefsPulled('u', false)
    expect(await a).toBe(true)

    const t2 = setup()
    t2.choices.todo = false
    t2.setOffline(true)
    expect(await t2.sw.isOn('todo', 'u')).toBe(false)
  })

  it('stale again after markStale (app hidden / offline): needs a new pull', async () => {
    const t = setup()
    t.sw.prefsPulled('u', true)
    t.sw.markStale()
    const answer = t.sw.isOn('todo', 'u')
    expect(await peek(answer)).toBe('pending')
    t.sw.prefsPulled('u', true)
    expect(await answer).toBe(false)
  })

  it('no fresh prefs within the timeout: an error (closed), never a stale answer', async () => {
    const t = setup({ freshTimeoutMs: 5 })
    t.choices.todo = true
    await expect(t.sw.isOn('todo', 'u')).rejects.toThrow(/not pulled/)
  })
})

describe('subscribe', () => {
  it('fires on a choice change and on a prefs pull; watches only while subscribed', async () => {
    const t = setup()
    const fn = vi.fn()
    expect(t.watching()).toBe(false)
    const off = t.sw.subscribe(fn)
    expect(t.watching()).toBe(true)
    t.changeChoices()
    t.sw.prefsPulled('u', true)
    expect(fn).toHaveBeenCalledTimes(2)
    off()
    expect(t.watching()).toBe(false)
  })
})

describe('union on resume and delete scope', () => {
  it('resumeAsUnion only where the cloud copy can be deleted', () => {
    const t = setup()
    expect(t.sw.resumeAsUnion?.('learning')).toBe(true)
    expect(t.sw.resumeAsUnion?.('life')).toBe(true)
    expect(t.sw.resumeAsUnion?.('shop-list')).toBe(false)
    expect(t.sw.resumeAsUnion?.('todo')).toBe(false)
  })

  it('cloudDeleteAllowed mirrors delete_my_cloud_copy', () => {
    for (const id of ['climb-wishlist', 'events', 'gift-ideas', 'life', 'meal-diary', 'money', 'siti', 'tarocchi']) {
      expect(cloudDeleteAllowed(id, true)).toBe(true)
      expect(cloudDeleteAllowed(id, false)).toBe(false)
    }
    expect(cloudDeleteAllowed('learning', false)).toBe(true)
    expect(cloudDeleteAllowed('learning', true)).toBe(true)
    for (const id of [
      'shop-list',
      'todo',
      'climbing',
      'habits',
      'book-ideas',
      'boardgame-ideas',
      'links',
      'trips',
      'places',
    ]) {
      expect(cloudDeleteAllowed(id, true)).toBe(false)
      expect(cloudDeleteAllowed(id, false)).toBe(false)
    }
  })

  it('effectiveSync reports the default', () => {
    expect(effectiveSync(undefined, true)).toEqual({ on: true, isDefault: true })
    expect(effectiveSync(null, false)).toEqual({ on: false, isDefault: true })
    expect(effectiveSync(false, true)).toEqual({ on: false, isDefault: false })
  })
})
