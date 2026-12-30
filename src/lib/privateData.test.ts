// M4: removing owner-only data from a device after sign-out clears exactly the
// private tables and their outbox entries, and nothing else.
import { beforeEach, describe, expect, it } from 'vitest'
import { db, resetDb } from '../test/fakeDb'
import { clearPrivateData, PRIVATE_DATA_LABEL, privateDataSummary } from './privateData'
import type { EventInterest, EventMark, LifeWeek, MealEntry, LinkItem } from './db'

beforeEach(resetDb)

const meal: MealEntry = {
  id: 'm1',
  day: '2026-10-08',
  meal: 'lunch',
  text: 'pasta',
  weighed: false,
  grams: null,
  kcal: null,
  proteinG: null,
  carbsG: null,
  fatG: null,
  estimated: false,
  createdAt: 1,
  updatedAt: 1,
}
const week = { id: '2026-10-05', week: '2026-10-05', plan: {}, importedAt: 1, updatedAt: 1 } as unknown as LifeWeek
const mark = { id: 'e1', state: 'saved', event: {}, updatedAt: 1 } as unknown as EventMark
const signal = { id: 'e1', value: -1, features: {}, updatedAt: 1 } as unknown as EventInterest
const link: LinkItem = {
  id: 't1',
  url: 'https://a.b',
  title: 'shared',
  notes: '',
  read: 0,
  tags: [],
  createdAt: 1,
  updatedAt: 1,
}

async function seed() {
  await db.meals.put(meal)
  await db.lifeWeeks.put(week)
  await db.eventMarks.put(mark)
  await db.eventPrefs.put({ id: 'prefs', favouriteCategories: ['music'], updatedAt: 1 })
  await db.eventInterest.put(signal)
  await db.eventInterestProfile.put({ id: 'tag:fake', seed: 0.5, pin: 'up', updatedAt: 1 })
  await db.links.put(link)
  await db.outbox.bulkAdd([
    { table: 'meal_entries', op: 'upsert', rowId: 'm1', payload: meal, ts: 1 },
    { table: 'life_weeks', op: 'upsert', rowId: week.id, payload: week, ts: 2, dead: 1 },
    { table: 'links', op: 'upsert', rowId: 't1', payload: link, ts: 3 },
    { table: 'event_interest', op: 'delete', rowId: 'e2', ts: 4, dead: 1 },
    { table: 'event_interest_profile', op: 'delete', rowId: 'tag:gone', ts: 5 },
  ])
}

describe('private data on this device', () => {
  it('summary counts private rows and their unsynced outbox entries only', async () => {
    expect(await privateDataSummary()).toEqual({ rows: 0, unsynced: 0 })
    await seed()
    expect(await privateDataSummary()).toEqual({ rows: 6, unsynced: 4 })
  })

  it('clearPrivateData removes private rows and outbox entries, keeps everything else', async () => {
    await seed()
    await clearPrivateData()
    expect(await privateDataSummary()).toEqual({ rows: 0, unsynced: 0 })
    expect(await db.links.get('t1')).toBeDefined()
    expect((await db.outbox.toArray()).map((e) => e.table)).toEqual(['links'])
  })

  it('removes the synced Learning ticks but never the local-only photo diary (no cloud copy to fall back on)', async () => {
    await seed()
    await db.learningChecks.put({ id: 'd:m:p', courseId: 'd', moduleId: 'm', itemId: 'p', checked: [0], updatedAt: 1 })
    await db.learningSketches.add({
      id: 's1',
      courseId: 'd',
      moduleId: 'm',
      itemId: 'p',
      photo: new Blob(['x']),
      note: '',
      createdAt: 1,
    })
    expect((await privateDataSummary()).rows).toBe(7)
    await clearPrivateData()
    expect(await db.learningChecks.count()).toBe(0)
    expect(await db.learningSketches.count()).toBe(1)
  })
})

describe('PRIVATE_DATA_LABEL', () => {
  it('lists the private engines once each, from the registry', () => {
    expect(PRIVATE_DATA_LABEL).toBe(
      'Habits, Life, Learning, Meal diary, Soldi, Siti, Tarocchi, Events, Event interests, Interest profile, Note di Cucina, Ricettario e Dispensa',
    )
  })
})
