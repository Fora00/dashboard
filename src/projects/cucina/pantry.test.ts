import { describe, expect, it } from 'vitest'
import type { PantryItem } from '../../lib/db'
import { atHome, expiring, expiryText, pantryGroups, shoppingText, toBuy } from './pantry'

const item = (id: string, over: Partial<PantryItem> = {}): PantryItem => ({
  id,
  name: id,
  status: 'ok',
  expires: null,
  updatedAt: 1,
  ...over,
})
const TODAY = '2026-12-24'
const items = [
  item('riso'),
  item('uova', { status: 'low', expires: '2026-12-26' }),
  item('spinaci', { status: 'out' }),
  item('altro-carta', { name: 'Carta' }),
  item('latte', { expires: '2026-12-20' }),
  item('burro', { expires: '2027-02-01' }),
]
const ids = (list: readonly { id: string }[]) => list.map((p) => p.id)

describe('pantry', () => {
  it('lists what to buy, finished first', () => {
    expect(ids(toBuy(items))).toEqual(['spinaci', 'uova'])
    expect(shoppingText(items)).toBe('- Spinaci\n- Uova')
  })
  it('groups what is there by category, the rest at the end, without the finished', () => {
    const groups = pantryGroups(items)
    expect(groups.at(-1)).toMatchObject({ id: 'altro', label: 'Altro' })
    expect(ids(groups.flatMap((g) => g.items)).sort()).toEqual(['altro-carta', 'burro', 'latte', 'riso', 'uova'])
  })
  it('warns about dates near or past', () => {
    expect(ids(expiring(items, TODAY))).toEqual(['latte', 'uova'])
    expect(expiryText('2026-12-24', TODAY)).toBe('scade oggi')
    expect(expiryText('2026-12-25', TODAY)).toBe('scade domani')
    expect(expiryText('2026-12-20', TODAY)).toBe('scaduto il 20 dic')
    expect(expiryText('2027-02-01', TODAY)).toBe('scade il 1 feb 2027')
  })
  it('gives the recipes everything not finished', () => {
    const home = atHome(items)
    expect(ids(home.foods)).toEqual(['riso', 'uova', 'latte', 'burro'])
    expect(home.others).toEqual(['Carta'])
  })
})
