import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { db, type CucinaRecipe, type Habit } from './db'
import { loadSearchable, searchIn, type Found } from './searchEverywhere'

// The palette opens in front of anyone: what a person may not open must not be found either.

describe('loadSearchable', () => {
  beforeEach(async () => {
    await db.cucinaRecipes.clear()
    await db.habits.clear()
    await db.cucinaRecipes.put({ id: 'r1', name: 'Zuppa inventata' } as CucinaRecipe)
    await db.habits.put({ id: 'h1', name: 'Abitudine inventata', emoji: '🙂', createdAt: 0 } as Habit)
  })
  const kinds = async (ids: string[], guest: boolean) =>
    new Set((await loadSearchable(new Set(ids), guest)).map((f) => f.detail))

  it('only the projects allowed, and no recipes for a guest', async () => {
    expect(await kinds(['cucina', 'habits'], false)).toEqual(new Set(['Ricetta', 'Abitudine', 'Alimento', 'Tecnica']))
    expect(await kinds(['cucina'], true)).toEqual(new Set(['Alimento', 'Tecnica']))
    expect(await kinds(['money', 'meal-diary'], false)).toEqual(new Set())
  })
})

describe('searchIn', () => {
  const item = (detail: string, label: string, also?: string[]): Found => ({
    key: `${detail}:${label}`,
    detail,
    label,
    projectId: 'x',
    to: { path: '/' },
    ...(also ? { also } : {}),
  })
  it('wants every word, names before other words, a few per kind', () => {
    const foods = Array.from({ length: 9 }, (_, i) => item('Alimento', `Pane ${i}`))
    const items = [item('Link', 'Un articolo', ['pane']), ...foods, item('Ricetta', 'Torta di pane')]
    const out = searchIn('pane', items)
    expect(out.filter((f) => f.detail === 'Alimento')).toHaveLength(5)
    expect(out.at(-1)?.detail).toBe('Link')
    expect(searchIn('PANE torta', items).map((f) => f.label)).toEqual(['Torta di pane'])
    expect(searchIn('p', items)).toEqual([])
    expect(searchIn('pne', items)).toEqual([])
  })
})
