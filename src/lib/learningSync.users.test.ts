// L23: Learning progress per user. A different account on the same device never pushes the previous user's rows
// as its own (claimLearningRows, run by the engine's beforeSync), realtime DELETEs only remove our own rows, and a
// guest's course grants are cached for offline. Dexie on fake-indexeddb; Supabase is the scriptable fake.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db, resetDb } from '../test/fakeDb'
import { drain } from '../test/drain'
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

const { claimLearningRows, cachedGrants, refreshGrants, writeGrants } = await import('./learningAccess')
const { answerQuiz, setCardKnown, sync, syncNow } = await import('./learningSync')
const { setSyncGate } = await import('./cloudSync')

const C = 'disegno'
const settle = () =>
  drain(async () => `${fake.calls.length}|${JSON.stringify(await db.outbox.toArray())}|${sync.getStatus().syncing}`)

beforeEach(async () => {
  await resetDb()
  fake.reset()
})
afterEach(settle)

const pushes = () => fake.calls.filter((c) => c.op !== 'select')

describe('claimLearningRows', () => {
  it('the first account adopts the rows on the device; the same account again is a no-op', async () => {
    await db.learningCards.put({ id: `${C}:m:c`, courseId: C, moduleId: 'm', itemId: 'c', updatedAt: 1 })
    expect(await claimLearningRows('alice')).toBe('adopted')
    expect(await claimLearningRows('alice')).toBe('same')
    expect(await db.learningCards.count()).toBe(1)
  })

  it('another account clears the learning rows and their outbox entries only', async () => {
    await claimLearningRows('alice')
    await db.learningCards.put({ id: `${C}:m:c`, courseId: C, moduleId: 'm', itemId: 'c', updatedAt: 1 })
    await db.learningPosition.put({ id: C, courseId: C, moduleId: 'm', tab: 'quiz', updatedAt: 1 })
    await db.outbox.add({ table: 'learning_cards', op: 'upsert', rowId: `${C}:m:c`, ts: 1 })
    await db.outbox.add({ table: 'links', op: 'delete', rowId: 't1', ts: 1 })
    await db.learningSketches.add({
      id: 's1',
      courseId: C,
      moduleId: 'm',
      itemId: 'p',
      photo: new Blob(['x']),
      note: '',
      createdAt: 1,
    })
    expect(await claimLearningRows('bob')).toBe('cleared')
    expect(await db.learningCards.count()).toBe(0)
    expect(await db.learningPosition.count()).toBe(0)
    expect((await db.outbox.toArray()).map((e) => e.table)).toEqual(['links'])
    expect(await db.learningSketches.count()).toBe(1) // device-only photo diary is kept
    expect(await claimLearningRows('bob')).toBe('same')
  })
})

describe('account switch through the engine', () => {
  it("bob signing in on alice's device never pushes alice's rows, and gets his own", async () => {
    fake.signIn('alice')
    await syncNow()
    await settle()
    // Alice answers offline: queued, not pushed.
    fake.setNetwork('down')
    await answerQuiz(C, 'm1', 'q1', 0, { answer: 0 })
    await setCardKnown(C, 'm1', 'c1', true)
    await settle()
    expect(await db.outbox.count()).toBe(2)

    // Bob signs in; the server shows Bob's own rows.
    fake.setNetwork('up')
    fake.calls.length = 0
    fake.signIn('bob')
    fake.remote.learning_cards = [
      { id: `${C}:m2:c9`, course_id: C, module_id: 'm2', item_id: 'c9', updated_at: 5 },
    ] as unknown as { id: string }[]
    await syncNow()
    await settle()

    expect(pushes()).toEqual([]) // nothing of Alice's went out as Bob's
    expect(await db.learningQuiz.count()).toBe(0)
    expect((await db.learningCards.toArray()).map((r) => r.id)).toEqual([`${C}:m2:c9`])
    expect(await db.outbox.count()).toBe(0)

    // Bob's own edits push normally.
    await setCardKnown(C, 'm2', 'c8', true)
    await settle()
    expect(pushes().map((c) => `${c.table} ${c.op}`)).toEqual(['learning_cards upsert'])
    // The client never sends user_id: it defaults to auth.uid() on the server.
    expect(pushes()[0]!.arg).not.toHaveProperty('user_id')
  })

  it('the same account signing in again keeps and pushes its offline edits', async () => {
    fake.signIn('alice')
    await syncNow()
    await settle()
    fake.setNetwork('down')
    await setCardKnown(C, 'm1', 'c1', true)
    await settle()
    fake.setNetwork('up')
    fake.calls.length = 0
    await syncNow()
    await settle()
    expect(pushes().map((c) => `${c.table} ${c.op}`)).toEqual(['learning_cards upsert'])
    expect(await db.learningCards.count()).toBe(1)
  })
})

describe('account switch with sync off', () => {
  it("bob signing in on alice's device does not find her rows, and nothing is sent", async () => {
    await claimLearningRows('alice')
    await setCardKnown(C, 'm1', 'c1', true)
    vi.stubGlobal('window', { addEventListener() {}, removeEventListener() {} })
    vi.stubGlobal('document', { addEventListener() {}, removeEventListener() {}, visibilityState: 'hidden' })
    setSyncGate({ isOn: async () => false, subscribe: () => () => {} })
    fake.signIn('bob')
    const { startLearningSync } = await import('./learningSync')
    const stop = startLearningSync()
    try {
      await drain(async () => String(await db.learningCards.count()))
      expect(await db.learningCards.count()).toBe(0)
      expect(await db.outbox.count()).toBe(0)
      expect(pushes()).toEqual([])
    } finally {
      stop()
      setSyncGate(null)
      vi.unstubAllGlobals()
    }
  })
})

describe('realtime DELETEs are applied only for our own rows', () => {
  let stop: () => void
  beforeEach(async () => {
    vi.stubGlobal('window', { addEventListener() {}, removeEventListener() {} })
    vi.stubGlobal('document', { addEventListener() {}, removeEventListener() {}, visibilityState: 'hidden' })
    fake.signIn('alice', 'alice@example.com')
    const row = { id: `${C}:m:c`, course_id: C, module_id: 'm', item_id: 'c', updated_at: 1 }
    fake.remote.learning_cards = [row] as unknown as { id: string }[]
    const { startLearningSync } = await import('./learningSync')
    stop = startLearningSync()
    await settle()
    expect(await db.learningCards.count()).toBe(1)
  })
  afterEach(() => {
    stop()
    vi.unstubAllGlobals()
  })

  const realtimeSettle = () => drain(async () => JSON.stringify(await db.learningCards.toArray()))

  it("another user's delete of the same id leaves our card known", async () => {
    fake.emit('learning_cards', { eventType: 'DELETE', new: null, old: { user_id: 'bob', id: `${C}:m:c` } })
    await realtimeSettle()
    expect(await db.learningCards.count()).toBe(1)
  })

  it('a delete without user_id is ignored (the next pull reconciles)', async () => {
    fake.emit('learning_cards', { eventType: 'DELETE', new: null, old: { id: `${C}:m:c` } })
    await realtimeSettle()
    expect(await db.learningCards.count()).toBe(1)
  })

  it('our own delete from another device (un-know the card) applies', async () => {
    fake.emit('learning_cards', { eventType: 'DELETE', new: null, old: { user_id: 'alice', id: `${C}:m:c` } })
    await realtimeSettle()
    expect(await db.learningCards.count()).toBe(0)
  })
})

describe('grants cache', () => {
  it('caches the signed-in guest’s grants (only hers) and reports a change once', async () => {
    fake.signIn('gina', 'Gina@Example.com')
    fake.remote.learning_course_grants = [
      { id: 'x1', email: 'gina@example.com', course_id: 'spagnolo' },
      { id: 'x2', email: 'gina@example.com', course_id: 'disegno' },
      { id: 'x3', email: 'other@example.com', course_id: 'python-path' },
    ] as unknown as { id: string }[]
    expect(await refreshGrants()).toBe(true)
    expect(await cachedGrants('gina')).toEqual(['disegno', 'spagnolo'])
    expect(await refreshGrants()).toBe(false)
  })

  it('a failed fetch (offline) keeps the cache', async () => {
    await writeGrants('gina', ['disegno'])
    fake.signIn('gina', 'gina@example.com')
    fake.setNetwork('down')
    expect(await refreshGrants()).toBe(false)
    expect(await cachedGrants('gina')).toEqual(['disegno'])
  })

  it('signed out: no request, nothing cached', async () => {
    fake.signOut()
    expect(await refreshGrants()).toBe(false)
    expect(fake.calls).toEqual([])
  })
})
