import { describe, expect, it } from 'vitest'
import type { MoneyTotal } from '../../lib/db'
import { changedMonths } from './moneyChanged'
import type { MoneyLine } from './moneyCsv'
import { planMoneyImport } from './moneyDiff'
import { foldSmall, groupFor, groupIndex, parseGroupMap, spendTree, withGroups } from './moneyGroups'
import { decodeMoneyParam, encodeMoneyParam, parseMoneyPayloadJson } from './moneyLink'
import type { CategoryRow } from './moneyStats'

const MACROS = `# comment
category\tmacro\tnote
Spesa Isera\tCasa Isera\t
Benzina\tMacchina\t
Gdt\tSvago\t
Stipendio SD\tStipendio\t
Gestione\tGestione\t
`
const UBERS = `# comment
macro\tuber
Casa Isera\tNeed
Macchina\tneed
Svago\tWant
Stipendio\t-
Prestiti\tDebiti
Gestione\tGestioni
`

const map = () => {
  const r = parseGroupMap(MACROS, UBERS)
  if (!r.ok) throw new Error(r.errors.join('\n'))
  return r.map
}

const row = (category: string, value: number, budget: number | null = null): CategoryRow => ({
  category,
  value,
  budget,
  budgetMonths: [],
  rowMonths: 1,
  over: budget !== null && value > budget ? value - budget : 0,
  compare: null,
})

describe('parseGroupMap', () => {
  it('reads both files, case-insensitive ubers, "-" = none', () => {
    const m = map()
    expect(m.macros.get('Spesa Isera')).toBe('Casa Isera')
    expect(m.ubers.get('Macchina')).toBe('need')
    expect(m.ubers.get('Stipendio')).toBeNull()
  })
  it('rejects unknown ubers, unknown macros and duplicates', () => {
    const r = parseGroupMap(`category\tmacro\nA\tNope\nB\tSvago\nB\tSvago\n`, `macro\tuber\nSvago\tWant\nX\tLusso\n`)
    expect(r.ok).toBe(false)
    if (!r.ok) {
      expect(r.errors.some((e) => e.includes('Lusso'))).toBe(true)
      expect(r.errors.some((e) => e.includes('Nope'))).toBe(true)
      expect(r.errors.some((e) => e.includes('twice'))).toBe(true)
    }
  })
  it('needs the header lines', () => {
    expect(parseGroupMap('A\tB\n', UBERS).ok).toBe(false)
  })
})

describe('groupFor', () => {
  it('maps, falls loans into Prestiti, leaves the rest unassigned', () => {
    const m = map()
    expect(groupFor('Spesa Isera', 'auto', m)).toEqual({
      macro: 'Casa Isera',
      uber: 'need',
    })
    expect(groupFor('Mamma Debiti', 'pass', m)).toEqual({
      macro: 'Prestiti',
      uber: 'debiti',
    })
    expect(groupFor('Gabbo Debiti', 'auto', m)).toEqual({
      macro: 'Prestiti',
      uber: 'debiti',
    })
    expect(groupFor('Stipendio SD', 'income', m)).toEqual({
      macro: 'Stipendio',
      uber: null,
    })
    expect(groupFor('Nuova', 'auto', m)).toEqual({ macro: null, uber: null })
  })
})

describe('spendTree', () => {
  it('builds uber → macro → category, skips refunds, sums budgets', () => {
    const groups = new Map([
      ['Spesa Isera', { macro: 'Casa Isera', uber: 'need' as const }],
      ['Benzina', { macro: 'Macchina', uber: 'need' as const }],
      ['Gdt', { macro: 'Svago', uber: 'want' as const }],
    ])
    const tree = spendTree(
      [row('Spesa Isera', 300, 250), row('Benzina', 100), row('Gdt', 50), row('Nuova', 20), row('Rimborso', -40)],
      groups,
    )
    expect(tree.map((n) => [n.id, n.value])).toEqual([
      ['need', 400],
      ['want', 50],
      ['none', 20],
    ])
    const need = tree[0]!
    expect(need.children.map((n) => n.label)).toEqual(['Casa Isera', 'Macchina'])
    expect(need.budget).toBe(250)
    expect(need.over).toBe(50)
    expect(tree[2]!.label).toBe('Fuori da Need/Want')
    expect(tree[2]!.children[0]!.label).toBe('Da assegnare')
  })
  it('foldSmall keeps the biggest and folds the rest into Altro', () => {
    const nodes = [6, 5, 4, 3, 2, 1, 1].map((v, i) => ({
      id: `n${i}`,
      label: `n${i}`,
      value: v,
      budget: null,
      over: 0,
      children: [],
    }))
    const f = foldSmall(nodes, 6)
    expect(f).toHaveLength(6)
    expect(f[5]!.label).toBe('Altro')
    expect(f[5]!.value).toBe(2)
    expect(foldSmall(nodes.slice(0, 3))).toHaveLength(3)
  })
})

describe('groupIndex', () => {
  it('takes the newest row that has a group', () => {
    const idx = groupIndex([
      { month: '2026-01', category: 'A', macro: 'Vecchia', uber: 'want' },
      { month: '2026-03', category: 'A', macro: 'Nuova', uber: 'need' },
      { month: '2026-04', category: 'A' },
      { month: '2026-02', category: 'B', macro: null, uber: null },
    ])
    expect(idx.get('A')).toEqual({ macro: 'Nuova', uber: 'need' })
    expect(idx.has('B')).toBe(false)
  })
})

describe('link with groups', () => {
  const lines: MoneyLine[] = withGroups(
    [
      {
        month: '2026-11',
        category: 'Gdt',
        kind: 'auto',
        amount: -5000,
        budget: null,
      },
      {
        month: '2026-11',
        category: 'Nuova',
        kind: 'auto',
        amount: -100,
        budget: null,
      },
    ],
    map(),
  )
  it('round-trips macro and uber', async () => {
    const r = await decodeMoneyParam(await encodeMoneyParam({ from: '2026-11', to: '2026-11', lines }))
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(r.payload.lines[0]).toMatchObject({
        category: 'Gdt',
        macro: 'Svago',
        uber: 'want',
      })
      expect(r.payload.lines[1]).toMatchObject({
        category: 'Nuova',
        macro: null,
        uber: null,
      })
    }
  })
  it('still accepts rows of 5 (older links) and rejects a bad uber', () => {
    const old = parseMoneyPayloadJson(
      JSON.stringify({
        v: 1,
        from: '2026-11',
        to: '2026-11',
        rows: [['2026-11', 'Gdt', 'auto', -5000, null]],
      }),
    )
    expect(old.ok).toBe(true)
    if (old.ok) expect(old.payload.lines[0]!.macro).toBeUndefined()
    const bad = parseMoneyPayloadJson(
      JSON.stringify({
        v: 1,
        from: '2026-11',
        to: '2026-11',
        rows: [['2026-11', 'Gdt', 'auto', -5000, null, 'Svago', 'lusso']],
      }),
    )
    expect(bad.ok).toBe(false)
  })
  it('a changed macro is a change for the import and for --changed', () => {
    const stored: MoneyTotal[] = [
      {
        id: '2026-11:Gdt',
        ...lines[0]!,
        macro: 'Hobby',
        uber: 'want',
        updatedAt: 1,
      },
    ]
    const plan = planMoneyImport({ from: '2026-11', to: '2026-11', lines: [lines[0]!] }, stored, 2)
    expect(plan.upserts).toHaveLength(1)
    expect(plan.upserts[0]!.macro).toBe('Svago')
    const same = planMoneyImport(
      { from: '2026-11', to: '2026-11', lines: [lines[0]!] },
      [{ ...stored[0]!, macro: 'Svago' }],
      3,
    )
    expect(same.upserts).toHaveLength(0)
    expect(changedMonths([{ ...lines[0]!, macro: 'Hobby' }], [lines[0]!])).toEqual(['2026-11'])
  })
})
