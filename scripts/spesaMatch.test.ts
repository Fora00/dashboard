import { describe, expect, it } from 'vitest'
import { itemKey, MARKER, planSpesa, spesaTodos, type PantryRow, type SpesaTodo } from './spesaMatch.ts'
import { todosFile } from './todosFile.fixture.ts'

const item = (name: string, o: Partial<PantryRow> = {}): PantryRow => ({
  id: name.toLowerCase(),
  name,
  status: 'low',
  expires: null,
  updatedAt: 100,
  stateAt: 100,
  ...o,
})
const todo = (name: string, o: Partial<SpesaTodo> = {}): SpesaTodo => ({
  id: `t-${name}`,
  name,
  state: 'open',
  ours: false,
  planned: false,
  createdAt: 50,
  closedAt: null,
  ...o,
})
const kinds = (items: PantryRow[], todos: SpesaTodo[]) => planSpesa(items, todos).map((a) => a.kind)

describe('sync:spesa plan', () => {
  it('compares names without emoji, accents, case and brackets', () => {
    expect(itemKey('🥚 Uova (6)')).toBe('uova')
    expect(itemKey('Caffè')).toBe('caffe')
  })

  it('adds what is running out or finished, once', () => {
    expect(kinds([item('Latte')], [])).toEqual(['add'])
    expect(kinds([item('Latte', { status: 'out' })], [todo('latte')])).toEqual([])
    expect(kinds([item('Latte', { status: 'ok' })], [])).toEqual([])
  })

  it('does not add what a wider to-do already covers', () => {
    expect(kinds([item('sgombro')], [todo('Tonno o sgombro in scatola')])).toEqual([])
    expect(kinds([item('riso')], [todo('Risotto pronto')])).toEqual(['add'])
  })

  it('asks when the open to-do is only similar, and does not read it as the same thing', () => {
    const pane = item('Pane')
    expect(kinds([pane], [todo('Pane grattugiato')])).toEqual(['ask'])
    expect(kinds([pane], [todo('Pane grattugiato'), todo('Pane')])).toEqual([])
    expect(kinds([pane], [todo('Latte, pane e uova')])).toEqual([])
    expect(kinds([item('Sale e pepe')], [todo('Sale e pepe')])).toEqual([])
    const dropped = (name: string) => todo(name, { state: 'dropped', closedAt: 200 })
    expect(kinds([item('Latte')], [dropped('Latte di riso')])).toEqual(['add'])
    expect(kinds([item('Latte')], [dropped('Latte e uova')])).toEqual([])
  })

  it('restocks what was ticked after the last change, and only then', () => {
    const bought = (closedAt: number) => todo('Latte', { state: 'bought', closedAt })
    expect(kinds([item('Latte')], [bought(200)])).toEqual(['restock'])
    expect(kinds([item('Latte')], [bought(90)])).toEqual(['add'])
  })

  it('a new expiry after the tick does not lose it', () => {
    const milk = item('Latte', { updatedAt: 300, stateAt: 100 })
    expect(kinds([milk], [todo('Latte', { state: 'bought', closedAt: 200 })])).toEqual(['restock'])
  })

  it('asks when only a similar to-do was ticked', () => {
    expect(kinds([item('sgombro')], [todo('Tonno o sgombro', { state: 'bought', closedAt: 200 })])).toEqual(['ask'])
  })

  it('does not put back what was dropped from the list, until the item changes again', () => {
    const dropped = todo('Latte', { state: 'dropped', closedAt: 200 })
    expect(kinds([item('Latte')], [dropped])).toEqual([])
    expect(kinds([item('Latte', { stateAt: 300 })], [dropped])).toEqual(['add'])
  })

  it('closes its own to-do when the item is there again, asks for one made by hand', () => {
    const ok = item('Uova', { status: 'ok' })
    expect(kinds([ok], [todo('Uova', { ours: true })])).toEqual(['complete'])
    expect(kinds([ok], [todo('Uova (6)')])).toEqual(['ask'])
    expect(kinds([ok], [todo('Uova', { ours: true, createdAt: 150 })])).toEqual(['ask'])
  })

  it('leaves a purchase planned for a later day alone', () => {
    const planned = todo('Uova (6)', { planned: true })
    expect(kinds([item('Uova', { status: 'ok' })], [planned])).toEqual([])
    expect(kinds([item('Uova')], [planned])).toEqual([])
  })
})

describe('sync:spesa from the to-dos file', () => {
  const spesa = { id: 'p1', name: 'Spesa', kind: 'project' as const, area: null, state: 'open' as const, sections: [] }
  const list = 'p1'

  it('takes only the project, with state, mark and planned day', () => {
    const d = todosFile(
      [
        { list, planned: '2030-01-06', notes: MARKER },
        { list, planned: '2030-01-05' },
        { list, state: 'done' },
        { list, state: 'cancelled' },
        { list, state: 'deleted' },
        { list: 'p2' },
      ],
      [spesa],
    )
    const r = spesaTodos(d, list, '2030-01-05')
    expect(r.map((t) => t.state)).toEqual(['open', 'open', 'bought', 'dropped', 'dropped'])
    expect(r.map((t) => t.planned)).toEqual([true, false, false, false, false])
    expect(r.map((t) => t.ours)).toEqual([true, false, false, false, false])
    expect(r.map((t) => t.closedAt !== null)).toEqual([false, false, true, true, true])
  })
  it('stops when the project is closed or gone, instead of reading an empty list', () => {
    expect(() => spesaTodos(todosFile([], [{ ...spesa, state: 'done' }]), list, '2030-01-05')).toThrow()
    expect(() => spesaTodos(todosFile([]), list, '2030-01-05')).toThrow()
  })
})
