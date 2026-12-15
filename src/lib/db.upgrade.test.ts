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
import { DEFAULT_AREA_ID } from './db'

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

const CURRENT_VERSION = 45

/** The full current schema, written out (D4: db.ts lists only each version's
 *  changes, so this is the check that the sum of them is still this). */
const CURRENT_STORES: Record<string, string> = {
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

const V44_STORES = Object.fromEntries(Object.entries(CURRENT_STORES).filter(([name]) => name !== 'cucinaFoodNotes'))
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

  it('a fresh install and upgrades from v1, v17, v32, v33, v34, v36, v37 and v38 leave the same stores and indexes on disk', async () => {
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
  it('v2 → current: shop items move into the default area; outbox kept', async () => {
    await writeOld(
      2,
      { files: 'id, name, createdAt, synced', shopItems: 'id, done, createdAt', outbox: '++seq, rowId' },
      async (old) => {
        await old.table('shopItems').bulkAdd([
          { id: 's1', text: 'milk', done: 0, createdAt: 1, updatedAt: 1 },
          { id: 's2', text: 'eggs', done: 1, createdAt: 2, updatedAt: 2 },
        ])
        await old.table('outbox').add({ table: 'shop_items', op: 'upsert', rowId: 's1', ts: 1 })
      },
    )
    await db.open()
    expect(db.verno).toBe(CURRENT_VERSION)
    expect((await db.shopAreas.get(DEFAULT_AREA_ID))?.name).toBe('Groceries')
    const items = await db.shopItems.orderBy('createdAt').toArray()
    expect(items.map((i) => [i.id, i.text, i.areaId])).toEqual([
      ['s1', 'milk', DEFAULT_AREA_ID],
      ['s2', 'eggs', DEFAULT_AREA_ID],
    ])
    expect(await db.shopItems.where('areaId').equals(DEFAULT_AREA_ID).count()).toBe(2)
    expect((await db.outbox.toArray()).map((e) => e.rowId)).toEqual(['s1'])
  })

  it('v4 → current: todos get updatedAt from createdAt; habits and checks kept', async () => {
    await writeOld(4, V4_STORES, async (old) => {
      await old.table('todos').bulkAdd([
        { id: 't1', text: 'old', done: 0, createdAt: 100 },
        { id: 't2', text: 'has it', done: 1, createdAt: 100, updatedAt: 200 },
      ])
      await old.table('habits').add({ id: 'h1', name: 'Read', emoji: 'B', createdAt: 1 })
      await old.table('habitChecks').add({ id: 'c1', habitId: 'h1', day: '2026-01-01', createdAt: 1 })
    })
    await db.open()
    expect((await db.todos.get('t1'))?.updatedAt).toBe(100)
    expect((await db.todos.get('t2'))?.updatedAt).toBe(200)
    expect(await db.habits.get('h1')).toMatchObject({ name: 'Read' })
    expect(await db.habitChecks.where('[habitId+day]').equals(['h1', '2026-01-01']).count()).toBe(1)
    // v15 had nothing to queue.
    expect(await db.outbox.count()).toBe(0)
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

  it('v17 → current: an empty eventInterest table appears; every row and the outbox are kept', async () => {
    await writeOld(17, V17_STORES, async (old) => {
      await old.table('eventMarks').add({ id: 'e1', state: 'hidden', event: { id: 'e1', title: 'x' }, updatedAt: 5 })
      await old.table('projectPrefs').add({ id: 'links', starred: 1, hidden: null, updatedAt: 3 })
      await old.table('projectStats').add({ id: 'links', opens: 4, lastOpenedAt: 9 })
      await old.table('outbox').add({ table: 'event_marks', op: 'upsert', rowId: 'e1', ts: 1 })
    })
    await db.open()
    expect(db.verno).toBe(CURRENT_VERSION)
    expect(await db.eventInterest.count()).toBe(0)
    expect(await db.eventMarks.get('e1')).toMatchObject({ state: 'hidden', updatedAt: 5 })
    expect(await db.projectPrefs.get('links')).toEqual({ id: 'links', starred: 1, hidden: null, updatedAt: 3 })
    expect(await db.projectStats.get('links')).toEqual({ id: 'links', opens: 4, lastOpenedAt: 9 })
    expect((await db.outbox.toArray()).map((e) => `${e.table} ${e.rowId}`)).toEqual(['event_marks e1'])
    // The new table is usable, with its value index.
    await db.eventInterest.put({ id: 'e1', value: -1, features: {} as never, updatedAt: 6 })
    expect(await db.eventInterest.where('value').equals(-1).count()).toBe(1)
  })

  it('v18 → current: an empty eventInterestProfile table appears; signals, marks and the outbox are kept', async () => {
    await writeOld(18, V18_STORES, async (old) => {
      await old.table('eventInterest').add({ id: 'e1', value: -1, features: { v: 1 }, updatedAt: 7 })
      await old.table('eventMarks').add({ id: 'e1', state: 'hidden', event: { id: 'e1', title: 'x' }, updatedAt: 7 })
      await old.table('outbox').add({ table: 'event_interest', op: 'upsert', rowId: 'e1', ts: 1 })
    })
    await db.open()
    expect(db.verno).toBe(CURRENT_VERSION)
    expect(await db.eventInterestProfile.count()).toBe(0)
    expect(await db.eventInterest.get('e1')).toMatchObject({ value: -1, updatedAt: 7 })
    expect(await db.eventMarks.get('e1')).toMatchObject({ state: 'hidden', updatedAt: 7 })
    expect((await db.outbox.toArray()).map((e) => `${e.table} ${e.rowId}`)).toEqual(['event_interest e1'])
    // The new table is usable.
    await db.eventInterestProfile.put({ id: 'tag:fake', seed: 0.5, pin: null, updatedAt: 1 })
    expect(await db.eventInterestProfile.get('tag:fake')).toEqual({
      id: 'tag:fake',
      seed: 0.5,
      pin: null,
      updatedAt: 1,
    })
  })

  it('v21 → current: an empty lifeEngines table appears; Life rows and the outbox are kept', async () => {
    await writeOld(21, V21_STORES, async (old) => {
      await old.table('lifeDayFocus').add({
        id: '2026-10-31:0',
        day: '2026-10-31',
        slot: 0,
        title: 'Engine test',
        done: false,
        createdAt: 1,
        updatedAt: 1,
      })
      await old.table('lifeWeeks').add({ id: '2026-10-26', week: '2026-10-26', plan: {}, importedAt: 1, updatedAt: 1 })
      await old.table('outbox').add({ table: 'life_day_focus', op: 'upsert', rowId: '2026-10-31:0', ts: 1 })
    })
    await db.open()
    expect(db.verno).toBe(CURRENT_VERSION)
    expect(await db.lifeEngines.count()).toBe(0)
    expect(await db.lifeDayFocus.get('2026-10-31:0')).toMatchObject({ title: 'Engine test' })
    expect(await db.lifeWeeks.count()).toBe(1)
    expect((await db.outbox.toArray()).map((e) => `${e.table} ${e.rowId}`)).toEqual(['life_day_focus 2026-10-31:0'])
    // The new table is usable, with its month index.
    await db.lifeEngines.put({
      id: '2026-11:mind',
      month: '2026-11',
      engine: 'mind',
      score: 6,
      lead: false,
      event: '',
      pattern: '',
      system: '',
      belief: '',
      whys: [],
      lever: '',
      link: '',
      updatedAt: 1,
    })
    expect(await db.lifeEngines.where('month').equals('2026-11').count()).toBe(1)
  })

  it('v22 → current: empty local-only learningChecks and learningSketches appear; progress and outbox kept', async () => {
    await writeOld(22, V22_STORES, async (old) => {
      await old.table('learningPractice').add({
        id: 'disegno:m1:p1',
        courseId: 'disegno',
        moduleId: 'm1',
        itemId: 'p1',
        done: 1,
        notes: '',
        updatedAt: 1,
      })
      await old.table('outbox').add({ table: 'learning_practice', op: 'upsert', rowId: 'disegno:m1:p1', ts: 1 })
    })
    await db.open()
    expect(db.verno).toBe(CURRENT_VERSION)
    expect(await db.learningChecks.count()).toBe(0)
    expect(await db.learningPosition.count()).toBe(0)
    expect(await db.learningReviews.count()).toBe(0) // v25: Ripasso, empty until the first grading
    expect(await db.moneyTotals.count()).toBe(0) // v26: Soldi, empty until the first import link
    expect(await db.moneyBudgets.count()).toBe(0) // v27: Soldi dashboard budgets
    expect(await db.moneyBudgetChoices.count()).toBe(0)
    expect(await db.moneyGoals.count()).toBe(0) // v28: Soldi savings goal
    expect(await db.moneyBalances.count()).toBe(0) // v29: Soldi account balances
    expect(await db.sites.count()).toBe(0) // v30: Siti
    expect(await db.siteNotes.count()).toBe(0) // v31: Siti changes/ideas
    expect(await db.giftIdeas.count()).toBe(0) // v34: Idee regalo
    expect(await db.giftPeople.count()).toBe(0)
    expect(await db.places.count()).toBe(0) // v35: Posti da provare
    expect(await db.climbWishlist.count()).toBe(0) // v36: Vie da fare
    expect(await db.tarotReadings.count()).toBe(0) // v37: Tarocchi
    expect(await db.lifeEngineWeeks.count()).toBe(0) // v38: Life engine history
    expect(await db.lifeScreenDays.count()).toBe(0) // v39: measured screen time
    expect(await db.moneyTransactions.count()).toBe(0) // v40: Soldi transactions
    expect(await db.moneyRecurringChoices.count()).toBe(0) // v41: Soldi recurring choices
    expect(await db.moneyUnusualDismissals.count()).toBe(0) // v42: Soldi unusual dismissals
    expect(await db.lifeAutoDays.count()).toBe(0) // v44: automatic habits' per-day counts
    expect(await db.cucinaFoodNotes.count()).toBe(0) // v45: Cucina favourites and notes
    expect(await db.learningSketches.count()).toBe(0)
    expect(await db.learningPractice.get('disegno:m1:p1')).toMatchObject({ done: 1 })
    expect((await db.outbox.toArray()).map((e) => `${e.table} ${e.rowId}`)).toEqual(['learning_practice disegno:m1:p1'])
    // The new tables are usable, with their indexes.
    await db.learningChecks.put({
      id: 'disegno:m1:p1',
      courseId: 'disegno',
      moduleId: 'm1',
      itemId: 'p1',
      checked: [0],
      updatedAt: 1,
    })
    expect(await db.learningChecks.where('[courseId+moduleId]').equals(['disegno', 'm1']).count()).toBe(1)
    await db.learningSketches.add({
      id: 's1',
      courseId: 'disegno',
      moduleId: 'm1',
      itemId: 'p1',
      photo: new Blob(['x']),
      note: '',
      createdAt: 5,
    })
    expect(await db.learningSketches.where('[courseId+moduleId+itemId]').equals(['disegno', 'm1', 'p1']).count()).toBe(
      1,
    )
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

  it('v27 → current: an empty moneyGoals appears; budgets, choices and outbox kept', async () => {
    await writeOld(
      27,
      {
        ...V22_STORES,
        learningChecks: 'id, courseId, [courseId+moduleId]',
        learningSketches: 'id, courseId, [courseId+moduleId+itemId], createdAt',
        learningPosition: 'id',
        learningReviews: 'id, courseId',
        moneyTotals: 'id, month',
        moneyBudgets: 'id, category',
        moneyBudgetChoices: 'id, month',
      },
      async (old) => {
        await old
          .table('moneyBudgets')
          .add({ id: 'b1', category: 'Food', monthly: 100, from: '2026-01', to: null, updatedAt: 1 })
        await old.table('outbox').add({ table: 'money_budgets', op: 'upsert', rowId: 'b1', ts: 1 })
      },
    )
    await db.open()
    expect(db.verno).toBe(CURRENT_VERSION)
    expect(await db.moneyGoals.count()).toBe(0)
    expect(await db.moneyBudgets.get('b1')).toMatchObject({ monthly: 100 })
    expect((await db.outbox.toArray()).map((e) => `${e.table} ${e.rowId}`)).toEqual(['money_budgets b1'])
    await db.moneyGoals.put({ id: '2026', rateBp: 3000, updatedAt: 2 })
    expect(await db.moneyGoals.get('2026')).toMatchObject({ rateBp: 3000 })
  })

  it('v28 → current: an empty moneyBalances appears; goals and outbox kept', async () => {
    await writeOld(
      28,
      {
        ...V22_STORES,
        learningChecks: 'id, courseId, [courseId+moduleId]',
        learningSketches: 'id, courseId, [courseId+moduleId+itemId], createdAt',
        learningPosition: 'id',
        learningReviews: 'id, courseId',
        moneyTotals: 'id, month',
        moneyBudgets: 'id, category',
        moneyBudgetChoices: 'id, month',
        moneyGoals: 'id',
      },
      async (old) => {
        await old.table('moneyGoals').add({ id: '2026', rateBp: 2500, updatedAt: 1 })
        await old.table('outbox').add({ table: 'money_goals', op: 'upsert', rowId: '2026', ts: 1 })
      },
    )
    await db.open()
    expect(db.verno).toBe(CURRENT_VERSION)
    expect(await db.moneyBalances.count()).toBe(0)
    expect(await db.moneyGoals.get('2026')).toMatchObject({ rateBp: 2500 })
    expect((await db.outbox.toArray()).map((e) => `${e.table} ${e.rowId}`)).toEqual(['money_goals 2026'])
    await db.moneyBalances.put({
      id: '2026-10:Conto test',
      month: '2026-10',
      account: 'Conto test',
      group: 'liquidita',
      balance: 12345,
      updatedAt: 2,
    })
    expect(await db.moneyBalances.where('month').equals('2026-10').count()).toBe(1)
  })

  it('v29 → current: an empty sites table appears; balances and outbox kept', async () => {
    await writeOld(
      29,
      {
        ...V22_STORES,
        learningChecks: 'id, courseId, [courseId+moduleId]',
        learningSketches: 'id, courseId, [courseId+moduleId+itemId], createdAt',
        learningPosition: 'id',
        learningReviews: 'id, courseId',
        moneyTotals: 'id, month',
        moneyBudgets: 'id, category',
        moneyBudgetChoices: 'id, month',
        moneyGoals: 'id',
        moneyBalances: 'id, month',
      },
      async (old) => {
        await old.table('moneyBalances').add({
          id: '2026-10:Conto test',
          month: '2026-10',
          account: 'Conto test',
          group: 'liquidita',
          balance: 1,
          updatedAt: 1,
        })
        await old.table('outbox').add({ table: 'money_balances', op: 'upsert', rowId: '2026-10:Conto test', ts: 1 })
      },
    )
    await db.open()
    expect(db.verno).toBe(CURRENT_VERSION)
    expect(await db.sites.count()).toBe(0)
    expect(await db.moneyBalances.count()).toBe(1)
    expect((await db.outbox.toArray()).map((e) => `${e.table} ${e.rowId}`)).toEqual([
      'money_balances 2026-10:Conto test',
    ])
    await db.sites.put({
      id: 'site-1',
      repo: 'example-user/demo',
      url: 'https://example.org/',
      name: '',
      description: '',
      private: false,
      pushedAt: null,
      pagesStatus: null,
      pagesBuiltAt: null,
      fetchedAt: null,
      notes: '',
      pinned: false,
      status: 'live',
      goneFromGithub: false,
      createdAt: 1,
      updatedAt: 1,
    })
    expect(await db.sites.where('repo').equals('example-user/demo').count()).toBe(1)
    expect(await db.siteNotes.count()).toBe(0) // v31
  })

  it('v31 → current: an empty local-only learningAccess appears; learning progress and outbox kept', async () => {
    await writeOld(
      31,
      {
        files: 'id, name, createdAt, synced',
        shopItems: 'id, done, createdAt, areaId',
        shopAreas: 'id, createdAt',
        outbox: '++seq, rowId',
        climbSessions: 'id, date',
        climbs: 'id, sessionId, date',
        habits: 'id, createdAt',
        habitChecks: 'id, habitId, day, [habitId+day]',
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
      },
      async (old) => {
        await old.table('learningCards').add({
          id: 'disegno:m1:c1',
          courseId: 'disegno',
          moduleId: 'm1',
          itemId: 'c1',
          updatedAt: 1,
        })
        await old.table('outbox').add({ table: 'learning_cards', op: 'upsert', rowId: 'disegno:m1:c1', ts: 1 })
      },
    )
    await db.open()
    expect(db.verno).toBe(CURRENT_VERSION)
    expect(await db.learningAccess.count()).toBe(0)
    expect(await db.learningCards.get('disegno:m1:c1')).toBeDefined()
    expect((await db.outbox.toArray()).map((e) => `${e.table} ${e.rowId}`)).toEqual(['learning_cards disegno:m1:c1'])
  })

  it('v32 → current: an empty local-only transferDeletes appears; files and outbox kept', async () => {
    await writeOld(32, V32_STORES, async (old) => {
      await old.table('files').add({
        id: 'f1',
        name: 'a.txt',
        type: 'text/plain',
        size: 1,
        blob: new Blob(['a']),
        createdAt: 1,
        synced: 1,
        remoteUrl: 'u1/f1_a.txt',
      })
      await old.table('learningAccess').add({ id: 'owner' })
      await old.table('outbox').add({ table: 'todos', op: 'delete', rowId: 't1', ts: 1 })
    })
    await db.open()
    expect(db.verno).toBe(CURRENT_VERSION)
    expect(await db.transferDeletes.count()).toBe(0)
    expect((await db.files.get('f1'))?.remoteUrl).toBe('u1/f1_a.txt')
    expect(await db.learningAccess.count()).toBe(1)
    expect((await db.outbox.toArray()).map((e) => `${e.table} ${e.rowId}`)).toEqual(['todos t1'])
    await db.transferDeletes.put({ path: 'u1/f1_a.txt', fileId: 'f1', queuedAt: 2 })
    expect(await db.transferDeletes.where('fileId').equals('f1').count()).toBe(1)
  })

  it('v37 → current: an empty lifeEngineWeeks appears; Life weeks and the outbox are kept', async () => {
    await writeOld(37, V37_STORES, async (old) => {
      await old.table('lifeWeeks').add({ id: '2026-11-23', week: '2026-11-23', plan: {}, importedAt: 1, updatedAt: 1 })
      await old.table('outbox').add({ table: 'life_weeks', op: 'upsert', rowId: '2026-11-23', ts: 1 })
    })
    await db.open()
    expect(db.verno).toBe(CURRENT_VERSION)
    expect(await db.lifeEngineWeeks.count()).toBe(0)
    expect(await db.lifeWeeks.get('2026-11-23')).toBeDefined()
    expect((await db.outbox.toArray()).map((e) => `${e.table} ${e.rowId}`)).toEqual(['life_weeks 2026-11-23'])
  })

  it('v38 → current: an empty lifeScreenDays appears; engine weeks and the outbox are kept', async () => {
    await writeOld(38, V38_STORES, async (old) => {
      await old.table('lifeEngineWeeks').add({ id: '2026-11-23', updatedAt: 1 })
      await old.table('outbox').add({ table: 'life_engine_weeks', op: 'upsert', rowId: '2026-11-23', ts: 1 })
    })
    await db.open()
    expect(db.verno).toBe(CURRENT_VERSION)
    expect(await db.lifeScreenDays.count()).toBe(0)
    expect(await db.lifeEngineWeeks.get('2026-11-23')).toBeDefined()
    expect((await db.outbox.toArray()).map((e) => `${e.table} ${e.rowId}`)).toEqual(['life_engine_weeks 2026-11-23'])
  })

  it('v39 → current: an empty moneyTransactions appears; screen days and the outbox are kept', async () => {
    await writeOld(39, V39_STORES, async (old) => {
      await old.table('lifeScreenDays').add({ id: '2026-12-01', updatedAt: 1 })
      await old.table('outbox').add({ table: 'life_screen_days', op: 'upsert', rowId: '2026-12-01', ts: 1 })
    })
    await db.open()
    expect(db.verno).toBe(CURRENT_VERSION)
    expect(await db.moneyTransactions.count()).toBe(0)
    expect(await db.lifeScreenDays.get('2026-12-01')).toBeDefined()
    expect((await db.outbox.toArray()).map((e) => `${e.table} ${e.rowId}`)).toEqual(['life_screen_days 2026-12-01'])
    await db.moneyTransactions.put({
      id: '2026-12:1',
      month: '2026-12',
      date: '2026-12-02',
      account: 'Conto test',
      category: 'Spesa test',
      title: 'Negozio test',
      note: '',
      amount: -1250,
      updatedAt: 1,
    })
    expect(await db.moneyTransactions.where('month').equals('2026-12').count()).toBe(1)
  })

  it('v40 → current: an empty moneyRecurringChoices appears; transactions and the outbox are kept', async () => {
    await writeOld(40, V40_STORES, async (old) => {
      await old.table('moneyTransactions').add({
        id: '2026-12:1',
        month: '2026-12',
        date: '2026-12-02',
        account: 'Conto test',
        category: 'Abbonamenti test',
        title: 'Streaming test',
        note: '',
        amount: -999,
        updatedAt: 1,
      })
      await old.table('outbox').add({ table: 'money_transactions', op: 'upsert', rowId: '2026-12:1', ts: 1 })
    })
    await db.open()
    expect(db.verno).toBe(CURRENT_VERSION)
    expect(await db.moneyRecurringChoices.count()).toBe(0)
    expect(await db.moneyTransactions.get('2026-12:1')).toMatchObject({ amount: -999 })
    expect((await db.outbox.toArray()).map((e) => `${e.table} ${e.rowId}`)).toEqual(['money_transactions 2026-12:1'])
    await db.moneyRecurringChoices.put({ id: 'streaming test', choice: 'hidden', updatedAt: 1 })
    expect(await db.moneyRecurringChoices.get('streaming test')).toMatchObject({ choice: 'hidden' })
  })

  it('v41 → current: an empty moneyUnusualDismissals appears; the recurring choices are kept', async () => {
    await writeOld(41, V41_STORES, async (old) => {
      await old.table('moneyRecurringChoices').add({ id: 'streaming test', choice: 'hidden', updatedAt: 1 })
    })
    await db.open()
    expect(db.verno).toBe(CURRENT_VERSION)
    expect(await db.moneyUnusualDismissals.count()).toBe(0)
    expect(await db.moneyRecurringChoices.get('streaming test')).toMatchObject({ choice: 'hidden' })
    await db.moneyUnusualDismissals.put({ id: 'cat:2026-12:Corsi test', updatedAt: 1 })
    expect(await db.moneyUnusualDismissals.count()).toBe(1)
  })

  it('v43 → current: an empty lifeAutoDays appears; habit versions and the outbox are kept', async () => {
    await writeOld(43, V43_STORES, async (old) => {
      await old.table('habitVersions').add({ id: 'v1', habitId: 'h1', validFrom: '2026-12-14', updatedAt: 1 })
      await old.table('outbox').add({ table: 'habit_versions', op: 'upsert', rowId: 'v1', ts: 1 })
    })
    await db.open()
    expect(db.verno).toBe(CURRENT_VERSION)
    expect(await db.lifeAutoDays.count()).toBe(0)
    expect(await db.habitVersions.get('v1')).toBeDefined()
    expect((await db.outbox.toArray()).map((e) => `${e.table} ${e.rowId}`)).toEqual(['habit_versions v1'])
    await db.lifeAutoDays.put({ id: '2026-12-14', data: { climb: 1, reach: 3 }, updatedAt: 1 })
    expect(await db.lifeAutoDays.get('2026-12-14')).toMatchObject({ data: { climb: 1, reach: 3 } })
  })

  it('v44 → current: an empty cucinaFoodNotes appears; automatic days and the outbox are kept', async () => {
    await writeOld(44, V44_STORES, async (old) => {
      await old.table('lifeAutoDays').add({ id: '2026-12-14', data: { climb: 1 }, updatedAt: 1 })
      await old.table('outbox').add({ table: 'life_auto_days', op: 'upsert', rowId: '2026-12-14', ts: 1 })
    })
    await db.open()
    expect(db.verno).toBe(CURRENT_VERSION)
    expect(await db.cucinaFoodNotes.count()).toBe(0)
    expect(await db.lifeAutoDays.get('2026-12-14')).toBeDefined()
    expect((await db.outbox.toArray()).map((e) => `${e.table} ${e.rowId}`)).toEqual(['life_auto_days 2026-12-14'])
    await db.cucinaFoodNotes.put({ id: 'mele', favourite: true, note: 'Renetta per la torta', updatedAt: 1 })
    expect(await db.cucinaFoodNotes.get('mele')).toMatchObject({ favourite: true })
  })
})
