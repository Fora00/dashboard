import { describe, expect, it } from 'vitest'
import type { MoneyBudget } from '../../lib/db'
import { applyBudgets, budgetChanges, type BudgetLine } from './moneyBudgets'

// MO25: the history of a category's budget, on invented figures only.

const line = (month: string, budget: number | null): BudgetLine => ({
  month,
  category: 'Spesa test',
  kind: 'spend',
  amount: -10000,
  budget,
})

describe('budgetChanges', () => {
  it('every month the effective budget changes, with where it comes from', () => {
    const lines = [
      line('2026-01', null),
      line('2026-02', -15000),
      line('2026-03', -15000),
      line('2026-04', -15000),
      line('2026-05', -15000),
      line('2026-06', null),
    ]
    // A dashboard rule from April to May at 180 € (GreenBooks agrees nowhere: picked dashboard by matching null).
    const rules: MoneyBudget[] = [
      { id: 'r1', category: 'Spesa test', monthly: 18000, from: '2026-04', to: '2026-05', updatedAt: 1 },
    ]
    const choices = [
      {
        id: '2026-04:Spesa test',
        month: '2026-04',
        category: 'Spesa test',
        pick: 'dashboard' as const,
        gb: -15000,
        dash: 18000,
        updatedAt: 1,
      },
      {
        id: '2026-05:Spesa test',
        month: '2026-05',
        category: 'Spesa test',
        pick: 'dashboard' as const,
        gb: -15000,
        dash: 18000,
        updatedAt: 1,
      },
    ]
    const applied = applyBudgets(lines, rules, choices, '2026-06').lines
    expect(budgetChanges(applied, 'Spesa test')).toEqual([
      { month: '2026-02', from: null, to: 15000, source: 'greenbooks' },
      { month: '2026-04', from: 15000, to: 18000, source: 'dashboard' },
      { month: '2026-06', from: 18000, to: null, source: null },
    ])
  })
})
