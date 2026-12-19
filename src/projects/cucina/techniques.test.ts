import { describe, expect, it } from 'vitest'
import { FIGURES } from './figures'
import { foodById } from './foods'
import { GROUP_LABELS, GROUPS, LESSONS, lessonById, searchLessons, termIndex } from './techniques'
import { normalize } from './normalize'

describe('lessons data', () => {
  it('has unique kebab ids, filled fields and known groups', () => {
    const ids = LESSONS.map((l) => l.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const l of LESSONS) {
      expect(l.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
      expect(GROUPS).toContain(l.group)
      expect(GROUP_LABELS[l.group]).toBeTruthy()
      expect(l.steps.length).toBeGreaterThan(0)
      expect(l.mistakes.length).toBeGreaterThan(0)
      expect(l.what && l.why && l.summary && l.title).toBeTruthy()
    }
  })
  it('related lessons resolve and are not self-links', () => {
    for (const l of LESSONS)
      for (const r of l.relatedLessons ?? []) {
        expect(lessonById(r), `${l.id} -> ${r}`).toBeDefined()
        expect(r).not.toBe(l.id)
      }
  })
  it('every figure id exists in FIGURES', () => {
    for (const l of LESSONS) if (l.figure) expect(FIGURES[l.figure], l.id).toBeTypeOf('function')
  })
  it('related foods are glossary entries', () => {
    for (const l of LESSONS) for (const f of l.relatedFoods ?? []) expect(foodById(f), `${l.id} → ${f}`).toBeDefined()
  })
})

describe('groups and tables', () => {
  it('every group has lessons', () => {
    for (const g of GROUPS) expect(LESSONS.filter((l) => l.group === g).length, g).toBeGreaterThan(0)
  })
  it('tables are rectangular with a head', () => {
    for (const l of LESSONS)
      if (l.table) {
        expect(l.table.head.length, l.id).toBeGreaterThan(1)
        expect(l.table.rows.length, l.id).toBeGreaterThan(0)
        for (const r of l.table.rows) expect(r.length, l.id).toBe(l.table.head.length)
      }
  })
  it('meat and fish lessons have their figure and the maps have a legend table', () => {
    for (const id of ['tagli-del-manzo', 'tagli-del-maiale', 'pollo-e-come-tagliarlo']) {
      expect(lessonById(id)?.figure, id).toBeTruthy()
    }
    expect(lessonById('tagli-del-manzo')?.table?.rows.length).toBe(14)
    expect(lessonById('tagli-del-maiale')?.table?.rows.length).toBe(9)
  })
})

describe('termIndex', () => {
  it('is sorted, unique and points to real lessons', () => {
    const idx = termIndex()
    expect(idx.length).toBeGreaterThan(10)
    const keys = idx.map((t) => normalize(t.term))
    expect(new Set(keys).size).toBe(keys.length)
    expect(keys).toEqual([...keys].sort((a, b) => a.localeCompare(b, 'it')))
    for (const t of idx) expect(lessonById(t.lessonId)).toBeDefined()
  })
})

describe('searchLessons', () => {
  it('matches terms, accent- and case-insensitively', () => {
    expect(searchLessons('BRUNOISE').map((l) => l.id)).toContain('brunoise')
    expect(searchLessons('giulienne').map((l) => l.id)).toContain('julienne')
    expect(searchLessons('impugnatura a pizzico').map((l) => l.id)).toContain('impugnatura-e-presa')
  })
  it('ignores accents in the query and the data', () => {
    expect(searchLessons('perche').length).toBe(searchLessons('perché').length)
    expect(normalize('Èrbe')).toBe('erbe')
  })
  it('filters by group and returns all on empty query', () => {
    expect(searchLessons('').length).toBe(LESSONS.length)
    expect(searchLessons('', 'scienza').length).toBeGreaterThan(0)
    expect(searchLessons('brunoise', 'coltello').length).toBeGreaterThan(0)
  })
})
