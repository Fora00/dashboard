// M6: Dexie upgrade paths. A device that last opened the app at an old schema
// version must reach the current one with every row intact, plus the upgrade
// callbacks' backfills. Each test writes the old database with a throwaway
// Dexie instance declaring only that old version, then opens the real `db`.
// Three starting points cover the upgrade callbacks that move real data: v2
// (v3 default shop area), v4 (v5 todos.updatedAt backfill) and v14 (v15
// queues existing event marks/prefs once; v16 adds the meals table) and v16
// (v17 moves starred/hidden from projectStats into the synced projectPrefs)
// and v17 (v18 adds the empty eventInterest table, nothing queued) and v18
// (v19 adds the empty eventInterestProfile table, nothing queued) and v21
// (v22 adds the empty lifeEngines table, nothing queued) and v22 (v23 adds the
// empty local-only learningChecks/learningSketches tables, nothing queued).
// 'current schema' (D4) pins the whole final schema, declared and on disk, so
// the per-version deltas in db.ts can't silently drift from it.
// fake-indexeddb must be installed before Dexie loads (Dexie captures
// indexedDB when its module initialises), so this side-effect import is first.
import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../test/fakeDb'

const V4_STORES = {
  files: 'id, name, createdAt, synced',
  shopItems: 'id, done, createdAt, areaId',
  shopAreas: 'id, createdAt',
  outbox: '++seq, rowId',
  climbSessions: 'id, date',
  climbs: 'id, sessionId, date',
  habits: 'id, createdAt',
  habitChecks: 'id, habitId, day, [habitId+day]',
  habitVersions: 'id, habitId, validFrom',
  todos: 'id, done, createdAt',
}

const V14_STORES = {
  ...V4_STORES,
  bookIdeas: 'id, createdAt',
  boardgameIdeas: 'id, createdAt',
  links: 'id, read, createdAt, *tags',
  projectStats: 'id, starred, opens',
  lifeWeeks: 'id, importedAt',
  lifeEntries: 'id, week, [week+kind]',
  eventsCache: 'id',
  eventMarks: 'id, state, updatedAt',
  eventPrefs: 'id',
  tripIdeas: 'id, done, createdAt, *companionIds',
  tripCompanions: 'id, createdAt',
  customEvents: 'id, start, updatedAt',
}

const V16_STORES = { ...V14_STORES, meals: 'id, day, createdAt' }

const V17_STORES = { ...V16_STORES, projectStats: 'id, opens', projectPrefs: 'id' }

const V18_STORES = { ...V17_STORES, eventInterest: 'id, value' }

const V21_STORES = {
  ...V18_STORES,
  eventInterestProfile: 'id',
  lifeDayFocus: 'id, day',
  learningQuiz: 'id, courseId, [courseId+moduleId]',
  learningCards: 'id, courseId, [courseId+moduleId]',
  learningPractice: 'id, courseId, [courseId+moduleId]',
}

const V22_STORES = { ...V21_STORES, lifeEngines: 'id, month' }

const CURRENT_VERSION = 55

/** The full current schema, written out (D4: db.ts lists only each version's
 *  changes, so this is the check that the sum of them is still this). */
const V45_STORES: Record<string, string> = {
  files: 'id, name, createdAt, synced',
  shopItems: 'id, done, createdAt, areaId',
  shopAreas: 'id, createdAt',
  outbox: '++seq, rowId',
  climbSessions: 'id, date',
  climbs: 'id, sessionId, date',
  habits: 'id, createdAt',
  habitChecks: 'id, habitId, day, [habitId+day]',
  habitVersions: 'id, habitId, validFrom',
  todos: 'id, done, createdAt',
  bookIdeas: 'id, createdAt',
  boardgameIdeas: 'id, createdAt',
  links: 'id, read, createdAt, *tags',
  projectStats: 'id, opens',
  lifeWeeks: 'id, importedAt',
  lifeEntries: 'id, week, [week+kind]',
  eventsCache: 'id',
  eventMarks: 'id, state, updatedAt',
  eventPrefs: 'id',
  tripIdeas: 'id, done, createdAt, *companionIds',
  tripCompanions: 'id, createdAt',
  customEvents: 'id, start, updatedAt',
  meals: 'id, day, createdAt',
  projectPrefs: 'id',
  eventInterest: 'id, value',
  eventInterestProfile: 'id',
  lifeDayFocus: 'id, day',
  learningQuiz: 'id, courseId, [courseId+moduleId]',
  learningCards: 'id, courseId, [courseId+moduleId]',
  learningPractice: 'id, courseId, [courseId+moduleId]',
  lifeEngines: 'id, month',
  learningChecks: 'id, courseId, [courseId+moduleId]',
  learningSketches: 'id, courseId, [courseId+moduleId+itemId], createdAt',
  learningPosition: 'id',
  learningReviews: 'id, courseId',
  moneyTotals: 'id, month',
  moneyBudgets: 'id, category',
  moneyBudgetChoices: 'id, month',
  moneyGoals: 'id',
  moneyBalances: 'id, month',
  sites: 'id, repo',
  siteNotes: 'id, siteId, createdAt',
  learningAccess: 'id',
  transferDeletes: 'path, fileId',
  giftIdeas: 'id, createdAt, *personIds',
  giftPeople: 'id, createdAt',
  places: 'id, createdAt, *tags',
  climbWishlist: 'id, createdAt, *tags',
  tarotReadings: 'id, createdAt',
  lifeEngineWeeks: 'id',
  lifeScreenDays: 'id',
  moneyTransactions: 'id, month',
  moneyRecurringChoices: 'id',
  moneyUnusualDismissals: 'id',
  lifeAutoDays: 'id',
  cucinaFoodNotes: 'id',
}

// v46 (KS5) deletes the tables of the removed projects.
const REMOVED_IN_V46 = new Set([
  'todos',
  'shopItems',
  'shopAreas',
  'climbSessions',
  'climbs',
  'tripIdeas',
  'tripCompanions',
  'giftIdeas',
  'giftPeople',
  'bookIdeas',
  'boardgameIdeas',
  'places',
  'climbWishlist',
])
const CURRENT_STORES: Record<string, string> = {
  ...Object.fromEntries(Object.entries(V45_STORES).filter(([name]) => !REMOVED_IN_V46.has(name))),
  cucinaRecipes: 'id, course', // v47
  cucinaPantry: 'id', // v48
  cucinaManual: 'id, foodId', // v49
  eserciziPlan: 'id', // v50
  eserciziSessions: 'id, startedAt', // v50
  eserciziRun: 'id', // v50
  headsCards: 'id', // v51
  headsAnswers: 'id', // v51
  headsRounds: 'day', // v51
  boardPlays: 'id, at, game', // v53
  boardGames: 'id', // v54
  tripPlans: 'id', // v55
}

const V44_STORES = Object.fromEntries(Object.entries(V45_STORES).filter(([name]) => name !== 'cucinaFoodNotes'))
const V43_STORES = Object.fromEntries(Object.entries(V44_STORES).filter(([name]) => name !== 'lifeAutoDays'))
const V41_STORES = Object.fromEntries(Object.entries(V43_STORES).filter(([name]) => name !== 'moneyUnusualDismissals'))
const V40_STORES = Object.fromEntries(Object.entries(V41_STORES).filter(([name]) => name !== 'moneyRecurringChoices'))
const V39_STORES = Object.fromEntries(Object.entries(V40_STORES).filter(([name]) => name !== 'moneyTransactions'))
const V38_STORES = Object.fromEntries(Object.entries(V39_STORES).filter(([name]) => name !== 'lifeScreenDays'))
const V37_STORES = Object.fromEntries(Object.entries(V38_STORES).filter(([name]) => name !== 'lifeEngineWeeks'))
const V36_STORES = Object.fromEntries(Object.entries(V37_STORES).filter(([name]) => name !== 'tarotReadings'))
const V34_STORES = Object.fromEntries(
  Object.entries(V36_STORES).filter(([name]) => name !== 'places' && name !== 'climbWishlist'),
)
const V33_STORES = Object.fromEntries(
  Object.entries(V34_STORES).filter(([name]) => name !== 'giftIdeas' && name !== 'giftPeople'),
)
const V32_STORES = Object.fromEntries(Object.entries(V33_STORES).filter(([name]) => name !== 'transferDeletes'))

/** The schema Dexie declares, one "primKey, index, ..." string per table. */
function declaredSchema(): Record<string, string> {
  return Object.fromEntries(
    db.tables.map((t) => [t.name, [t.schema.primKey.src, ...t.schema.indexes.map((i) => i.src)].join(', ')]),
  )
}

/** What is really on disk in IndexedDB: every object store with its key path,
 *  auto-increment flag and indexes (key path, multiEntry, unique). */
async function diskSchema(): Promise<Record<string, unknown>> {
  const idb = db.backendDB()
  const names = [...idb.objectStoreNames].sort()
  const tx = idb.transaction(names, 'readonly')
  const out: Record<string, unknown> = {}
  for (const name of names) {
    const store = tx.objectStore(name)
    const indexes = [...store.indexNames].sort().map((i) => {
      const idx = store.index(i)
      return [i, idx.keyPath, idx.multiEntry, idx.unique]
    })
    out[name] = { keyPath: store.keyPath, autoIncrement: store.autoIncrement, indexes }
  }
  return out
}

/** Create the on-disk database at `version` with `stores`, seed it, close it. */
async function writeOld(version: number, stores: Record<string, string>, seed: (old: Dexie) => Promise<void>) {
  const old = new Dexie(db.name)
  old.version(version).stores(stores)
  await old.open()
  await seed(old)
  old.close()
}

beforeEach(async () => {
  db.close()
  await db.delete()
})

describe('current schema', () => {
  it('declares exactly the expected tables and indexes', async () => {
    await db.open()
    expect(db.verno).toBe(CURRENT_VERSION)
    expect(declaredSchema()).toEqual(CURRENT_STORES)
  })

  it('a fresh install and upgrades from v1, v17, v32, v33, v34, v36, v37, v38 and v45 leave the same stores and indexes on disk', async () => {
    await db.open()
    const fresh = await diskSchema()
    expect(Object.keys(fresh).sort()).toEqual(Object.keys(CURRENT_STORES).sort())
    const starts: [number, Record<string, string>][] = [
      [1, { files: 'id, name, createdAt, synced', shopItems: 'id, done, createdAt' }],
      [17, V17_STORES],
      [32, V32_STORES],
      [33, V33_STORES],
      [34, V34_STORES],
      [36, V36_STORES],
      [37, V37_STORES],
      [38, V38_STORES],
      [45, V45_STORES],
    ]
    for (const [version, stores] of starts) {
      db.close()
      await db.delete()
      await writeOld(version, stores, async () => {})
      await db.open()
      expect(await diskSchema(), `from v${version}`).toEqual(fresh)
    }
  })
})

describe('db upgrade paths', () => {
  it('v54 → current: an app update loses no row of any table, the imported board games included', async () => {
    const { tripPlans: _new, ...v54 } = CURRENT_STORES
    const names = Object.keys(v54).filter((name) => name !== 'outbox')
    const row = (name: string) => ({ [v54[name]!.split(',')[0]!]: 'a', kept: name })
    await writeOld(54, v54, async (old) => {
      for (const name of names) await old.table(name).add(row(name))
    })
    await db.open()
    for (const name of names) expect(await db.table(name).toArray()).toEqual([row(name)])
    expect(await db.tripPlans.count()).toBe(0)
  })

  it("v45 → current: the removed projects' tables and rows are gone; the rest and the outbox are kept", async () => {
    await writeOld(45, V45_STORES, async (old) => {
      await old.table('todos').add({ id: 't1', text: 'x', done: 0, createdAt: 1, updatedAt: 1 })
      await old.table('shopItems').add({ id: 's1', text: 'milk', done: 0, areaId: 'a', createdAt: 1, updatedAt: 1 })
      await old.table('habits').add({ id: 'h1', name: 'Read', emoji: 'B', createdAt: 1 })
      await old.table('outbox').add({ table: 'habits', op: 'upsert', rowId: 'h1', ts: 1 })
    })
    await db.open()
    expect(db.verno).toBe(CURRENT_VERSION)
    expect(db.tables.map((t) => t.name)).not.toContain('todos')
    expect([...db.backendDB().objectStoreNames]).not.toContain('shopItems')
    expect(await db.habits.get('h1')).toMatchObject({ name: 'Read' })
    expect((await db.outbox.toArray()).map((e) => e.rowId)).toEqual(['h1'])
  })

  it('v14 → current: existing marks and prefs are queued once; nothing lost', async () => {
    const mark = (id: string, state: string) => ({ id, state, event: { id, title: id }, updatedAt: 5 })
    await writeOld(14, V14_STORES, async (old) => {
      await old.table('eventMarks').bulkAdd([mark('e1', 'saved'), mark('e2', 'hidden')])
      await old.table('eventPrefs').add({ id: 'prefs', favouriteCategories: ['music'] })
      await old
        .table('links')
        .add({ id: 'l1', url: 'https://x.y', title: 'x', notes: '', read: 0, tags: ['a'], createdAt: 1, updatedAt: 1 })
      await old.table('lifeWeeks').add({ id: '2026-10-05', week: '2026-10-05', plan: {}, importedAt: 1, updatedAt: 1 })
      await old.table('outbox').add({ table: 'links', op: 'upsert', rowId: 'l1', ts: 1 })
    })
    await db.open()
    expect(db.verno).toBe(CURRENT_VERSION)
    expect(await db.eventMarks.count()).toBe(2)
    // Prefs written before v15 get updatedAt 0 ("merge me" on the server).
    expect(await db.eventPrefs.get('prefs')).toEqual({ id: 'prefs', favouriteCategories: ['music'], updatedAt: 0 })
    const queued = (await db.outbox.orderBy('seq').toArray()).map((e) => `${e.table} ${e.op} ${e.rowId}`)
    expect(queued).toEqual([
      'links upsert l1',
      'event_marks upsert e1',
      'event_marks upsert e2',
      'event_prefs upsert prefs',
    ])
    const prefsEntry = (await db.outbox.toArray()).find((e) => e.table === 'event_prefs')
    expect(prefsEntry?.payload).toEqual({ id: 'prefs', favouriteCategories: ['music'], updatedAt: 0 })
    expect((await db.links.get('l1'))?.tags).toEqual(['a'])
    expect(await db.lifeWeeks.count()).toBe(1)
    expect(await db.meals.count()).toBe(0)

    // Re-opening at the current version must not queue them a second time.
    db.close()
    await db.open()
    expect(await db.outbox.count()).toBe(4)
  })

  it('v16 → current: stars and hidden choices move to projectPrefs, queued once; opens stay local', async () => {
    await writeOld(16, V16_STORES, async (old) => {
      await old.table('projectStats').bulkAdd([
        // starred, never hidden
        { id: 'links', opens: 7, starred: 1, lastOpenedAt: 70 },
        // explicitly shown (hidden 0 beats DEFAULT_HIDDEN) and starred
        { id: 'todo', opens: 2, starred: 1, lastOpenedAt: 20, hidden: 0 },
        // explicitly hidden, not starred
        { id: 'events', opens: 0, starred: 0, lastOpenedAt: 0, hidden: 1 },
        // opened only: no choice to carry over
        { id: 'trips', opens: 3, starred: 0, lastOpenedAt: 30 },
      ])
      await old.table('outbox').add({ table: 'links', op: 'upsert', rowId: 'l1', ts: 1 })
    })
    await db.open()
    expect(db.verno).toBe(CURRENT_VERSION)
    expect(await db.projectPrefs.orderBy('id').toArray()).toEqual([
      { id: 'events', starred: 0, hidden: 1, updatedAt: 0 },
      { id: 'links', starred: 1, hidden: null, updatedAt: 0 },
      { id: 'todo', starred: 1, hidden: 0, updatedAt: 0 },
    ])
    // projectStats keeps only the per-device usage, every row intact.
    expect(await db.projectStats.orderBy('id').toArray()).toEqual([
      { id: 'events', opens: 0, lastOpenedAt: 0 },
      { id: 'links', opens: 7, lastOpenedAt: 70 },
      { id: 'todo', opens: 2, lastOpenedAt: 20 },
      { id: 'trips', opens: 3, lastOpenedAt: 30 },
    ])
    expect(await db.projectStats.where('opens').above(2).count()).toBe(2)
    const queued = (await db.outbox.orderBy('seq').toArray()).map((e) => `${e.table} ${e.op} ${e.rowId}`)
    expect(queued).toEqual([
      'links upsert l1',
      'project_prefs upsert events',
      'project_prefs upsert links',
      'project_prefs upsert todo',
    ])
    const todoEntry = (await db.outbox.toArray()).find((e) => e.rowId === 'todo')
    expect(todoEntry?.payload).toEqual({ id: 'todo', starred: 1, hidden: 0, updatedAt: 0 })

    // Re-opening at the current version must not queue them a second time.
    db.close()
    await db.open()
    expect(await db.outbox.count()).toBe(4)
  })

  it('v16 → current with no stars or hidden choices queues nothing', async () => {
    await writeOld(16, V16_STORES, async (old) => {
      await old.table('projectStats').add({ id: 'trips', opens: 1, starred: 0, lastOpenedAt: 5 })
    })
    await db.open()
    expect(await db.projectPrefs.count()).toBe(0)
    expect(await db.outbox.count()).toBe(0)
    expect(await db.projectStats.get('trips')).toEqual({ id: 'trips', opens: 1, lastOpenedAt: 5 })
  })

  it('v23 → current: ticks already on the device are queued once for sync', async () => {
    await writeOld(
      23,
      {
        ...V22_STORES,
        learningChecks: 'id, courseId, [courseId+moduleId]',
        learningSketches: 'id, courseId, [courseId+moduleId+itemId], createdAt',
      },
      async (old) => {
        await old.table('learningChecks').add({
          id: 'disegno:m1:p1',
          courseId: 'disegno',
          moduleId: 'm1',
          itemId: 'p1',
          checked: [0, 2],
          updatedAt: 1,
        })
      },
    )
    await db.open()
    expect((await db.outbox.toArray()).map((e) => `${e.table} ${e.op} ${e.rowId}`)).toEqual([
      'learning_checks upsert disegno:m1:p1',
    ])
    expect(await db.learningChecks.count()).toBe(1)
  })
})
