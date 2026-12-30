import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { db, resetDb } from '../test/fakeDb'
import { drain } from '../test/drain'
import {
  addToPantry,
  addToShopping,
  markBought,
  otherId,
  removeFromPantry,
  restorePantryItem,
  setPantryExpiry,
  setPantryStatus,
} from './cucinaPantrySync'
import { cucinaPantryTable } from './cucinaSync'

beforeEach(resetDb)
afterEach(() => drain(async () => String(await db.outbox.count())))

const get = (id: string) => db.cucinaPantry.get(id)

describe('pantry', () => {
  it('round-trips a row', async () => {
    await addToPantry('Uova', 'uova')
    await setPantryExpiry('uova', '2026-12-28')
    const item = (await get('uova'))!
    expect(cucinaPantryTable.fromRow(cucinaPantryTable.toRow(item))).toEqual(item)
    expect((await db.outbox.toArray()).map((o) => `${o.table} ${o.op} ${o.rowId}`)).toEqual([
      'cucina_pantry upsert uova',
      'cucina_pantry upsert uova',
    ])
  })
  it('gives the same thing the same id, with a safe slug', () => {
    expect(otherId('Carta  da forno')).toBe('altro-carta-da-forno')
    expect(otherId('carta da FORNO!')).toBe('altro-carta-da-forno')
    expect(otherId('Caffè d’orzo')).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
    expect(otherId('a '.repeat(80))!.length).toBeLessThanOrEqual(64)
    expect(otherId('a '.repeat(80))).toMatch(/[a-z0-9]$/)
    expect(otherId('🙂')).toBeNull()
  })
  it('adding what is there changes nothing; what is finished comes back', async () => {
    await addToPantry('Uova', 'uova')
    await setPantryExpiry('uova', '2026-12-28')
    await addToPantry('Uova', 'uova')
    expect(await get('uova')).toMatchObject({ status: 'ok', expires: '2026-12-28' })
    await setPantryStatus('uova', 'out')
    expect(await get('uova')).toMatchObject({ status: 'out', expires: null })
    await addToPantry('Uova', 'uova')
    expect(await get('uova')).toMatchObject({ status: 'ok' })
    await addToPantry('  ')
    expect(await db.cucinaPantry.count()).toBe(1)
  })
  it('to buy: a new thing, or one that was here, and says what it replaced', async () => {
    expect(await addToShopping('Burro', 'burro')).toBeNull()
    expect(await get('burro')).toMatchObject({ status: 'out', expires: null })
    await addToPantry('Uova', 'uova')
    await setPantryExpiry('uova', '2026-12-28')
    expect(await addToShopping('Uova', 'uova')).toMatchObject({ status: 'ok', expires: '2026-12-28' })
    expect(await get('uova')).toMatchObject({ status: 'out', expires: null })
    const queued = await db.outbox.count()
    await addToShopping('Uova', 'uova')
    expect(await db.outbox.count()).toBe(queued)
  })
  it('undo brings back a removed or finished item with its date', async () => {
    await addToPantry('Uova', 'uova')
    await setPantryExpiry('uova', '2026-12-28')
    const before = (await get('uova'))!
    await setPantryStatus('uova', 'out')
    await restorePantryItem(before)
    expect(await get('uova')).toMatchObject({ status: 'ok', expires: '2026-12-28' })
    await removeFromPantry('uova')
    await restorePantryItem(before)
    expect(await get('uova')).toMatchObject({ name: 'Uova', status: 'ok', expires: '2026-12-28' })
  })
  it('a low item keeps its date until a new one is bought', async () => {
    await addToPantry('Latte', 'latte')
    await setPantryExpiry('latte', '2026-12-28')
    await setPantryStatus('latte', 'low')
    expect(await get('latte')).toMatchObject({ status: 'low', expires: '2026-12-28' })
    await markBought('latte')
    expect(await get('latte')).toMatchObject({ status: 'ok', expires: null })
    await setPantryExpiry('latte', 'boh')
    expect(await get('latte')).toMatchObject({ expires: null })
    await removeFromPantry('latte')
    expect(await get('latte')).toBeUndefined()
  })
})
