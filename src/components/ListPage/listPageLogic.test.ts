import { describe, expect, it } from 'vitest'
import { countValues, filterRows, labelFromPlaceholder, pickRandom, renameTagPlan, splitRows } from './listPageLogic'

interface Row {
  id: string
  done: 0 | 1
  kind: string
  tags: string[]
  people: string[]
}

const row = (id: string, over: Partial<Row> = {}): Row => ({ id, done: 0, kind: 'a', tags: [], people: [], ...over })

describe('splitRows', () => {
  it('one untitled open section and no done list without options', () => {
    const rows = [row('1'), row('2', { done: 1 })]
    expect(splitRows(rows)).toEqual({ open: [{ key: '', title: '', rows }], openCount: 2, done: [] })
  })

  it('splits done rows out, keeping the query order on both sides', () => {
    const rows = [row('1', { done: 1 }), row('2'), row('3', { done: 1 }), row('4')]
    const r = splitRows(rows, { isDone: (x) => x.done === 1, openTitle: 'Open' })
    expect(r.open).toEqual([{ key: '', title: 'Open', rows: [rows[1], rows[3]] }])
    expect(r.openCount).toBe(2)
    expect(r.done.map((x) => x.id)).toEqual(['1', '3'])
  })

  it('drops the open section when everything is done', () => {
    const r = splitRows([row('1', { done: 1 })], { isDone: (x) => x.done === 1 })
    expect(r.open).toEqual([])
    expect(r.openCount).toBe(0)
  })

  it('groups open rows by key in first-appearance order, done stays flat', () => {
    const rows = [
      row('1', { kind: 'b' }),
      row('2', { kind: 'a' }),
      row('3', { kind: 'b', done: 1 }),
      row('4', { kind: 'b' }),
    ]
    const r = splitRows(rows, {
      isDone: (x) => x.done === 1,
      groupBy: (x) => x.kind,
      groupLabel: (k) => k.toUpperCase(),
    })
    expect(r.open.map((s) => [s.key, s.title, s.rows.map((x) => x.id)])).toEqual([
      ['b', 'B', ['1', '4']],
      ['a', 'A', ['2']],
    ])
    expect(r.openCount).toBe(3)
    expect(r.done.map((x) => x.id)).toEqual(['3'])
  })

  it('honours a custom group order', () => {
    const rows = [row('1', { kind: 'b' }), row('2', { kind: 'a' })]
    const r = splitRows(rows, { groupBy: (x) => x.kind, groupOrder: (a, b) => a.localeCompare(b) })
    expect(r.open.map((s) => s.key)).toEqual(['a', 'b'])
  })
})

describe('countValues', () => {
  it('most-used first, then alphabetical', () => {
    const rows = [row('1', { tags: ['b', 'a'] }), row('2', { tags: ['c', 'b'] }), row('3', { tags: ['a', 'b'] })]
    expect(countValues(rows, (r) => r.tags)).toEqual([
      ['b', 3],
      ['a', 2],
      ['c', 1],
    ])
  })
})

describe('filterRows', () => {
  const rows = [
    row('1', { tags: ['x', 'y'], people: ['p'] }),
    row('2', { tags: ['x'], people: ['p', 'q'] }),
    row('3', { tags: [], people: [] }),
  ]
  const ids = (r: Row[]) => r.map((x) => x.id)

  it('no selection keeps everything', () => {
    expect(ids(filterRows(rows, { tags: (r) => r.tags, selectedTags: [] }))).toEqual(['1', '2', '3'])
  })
  it('tags are AND', () => {
    expect(ids(filterRows(rows, { tags: (r) => r.tags, selectedTags: ['x'] }))).toEqual(['1', '2'])
    expect(ids(filterRows(rows, { tags: (r) => r.tags, selectedTags: ['x', 'y'] }))).toEqual(['1'])
  })
  it('people are AND, combined with tags', () => {
    expect(ids(filterRows(rows, { people: (r) => r.people, selectedPeople: ['p', 'q'] }))).toEqual(['2'])
    expect(
      ids(
        filterRows(rows, { tags: (r) => r.tags, selectedTags: ['y'], people: (r) => r.people, selectedPeople: ['p'] }),
      ),
    ).toEqual(['1'])
  })
  it('the flag filter keeps flagged (true) or unflagged (false) rows, AND with people', () => {
    const flag = (r: Row) => r.done === 1
    const flagged = [row('1', { done: 1, people: ['p'] }), row('2', { people: ['p'] }), row('3', { done: 1 })]
    expect(ids(filterRows(flagged, { flag, flagFilter: null }))).toEqual(['1', '2', '3'])
    expect(ids(filterRows(flagged, { flag }))).toEqual(['1', '2', '3'])
    expect(ids(filterRows(flagged, { flag, flagFilter: true }))).toEqual(['1', '3'])
    expect(ids(filterRows(flagged, { flag, flagFilter: false }))).toEqual(['2'])
    expect(
      ids(filterRows(flagged, { flag, flagFilter: true, people: (r) => r.people, selectedPeople: ['p'] })),
    ).toEqual(['1'])
    // No flag getter (the page has no flag): the filter value is ignored.
    expect(ids(filterRows(flagged, { flagFilter: true }))).toEqual(['1', '2', '3'])
  })
})

describe('pickRandom', () => {
  const rows = [row('1'), row('2'), row('3')]

  it('undefined for an empty list', () => {
    expect(pickRandom([])).toBeUndefined()
  })
  it('maps the random number onto the list, clamped at the end', () => {
    expect(pickRandom(rows, null, () => 0)?.id).toBe('1')
    expect(pickRandom(rows, null, () => 0.5)?.id).toBe('2')
    expect(pickRandom(rows, null, () => 0.9999)?.id).toBe('3')
    expect(pickRandom(rows, null, () => 1)?.id).toBe('3')
  })
  it('never repeats the excluded row when there is a choice', () => {
    for (const r of [0, 0.3, 0.6, 0.99]) expect(pickRandom(rows, '1', () => r)?.id).not.toBe('1')
  })
  it('a single row is picked even if excluded', () => {
    expect(pickRandom([row('1')], '1')?.id).toBe('1')
  })
})

describe('labelFromPlaceholder', () => {
  it('drops the trailing ellipsis only', () => {
    expect(labelFromPlaceholder('Add a book idea…')).toBe('Add a book idea')
    expect(labelFromPlaceholder('Where to?')).toBe('Where to?')
  })
})

describe('renameTagPlan', () => {
  const rows = [row('a', { tags: ['x', 'y'] }), row('b', { tags: ['x'] }), row('c', { tags: ['y'] })]
  it('lists the rows that carry the tag and whether they already have the target', () => {
    const plan = renameTagPlan(rows, (r) => r.tags, 'x', 'y')
    expect(plan.map((p) => [p.row.id, p.alreadyHasTarget])).toEqual([
      ['a', true],
      ['b', false],
    ])
  })
  it('is empty for an unchanged name or an unused tag', () => {
    expect(renameTagPlan(rows, (r) => r.tags, 'x', 'x')).toEqual([])
    expect(renameTagPlan(rows, (r) => r.tags, 'zzz', 'q')).toEqual([])
  })
})
