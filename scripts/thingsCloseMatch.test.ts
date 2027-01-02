import { describe, expect, it } from 'vitest'
import { openTodos, planClose, type FocusRow } from './thingsCloseMatch.ts'
import { todosFile } from './todosFile.fixture.ts'
import type { Todo } from './todosFile.ts'

const row = (title: string, o: Partial<FocusRow> = {}): FocusRow => ({
  day: '2030-01-03',
  title,
  done: true,
  cancelled: false,
  ...o,
})
const plan = (rows: FocusRow[], todos: Partial<Todo>[]) => planClose(rows, openTodos(todosFile(todos), '2030-01-05'))

describe('sync:close plan', () => {
  it('closes the single open to-do with the same cleaned title', () => {
    const plans = plan(
      [row('Pagare affitto')],
      [
        { title: '🏡 pagare affitto' },
        { title: 'Pagare affitto casa' },
        { title: 'Pagare affitto', state: 'done' },
        { title: 'Pagare affitto', state: 'deleted' },
      ],
    )
    expect(plans).toMatchObject([{ kind: 'close', action: 'complete', title: 'Pagare affitto', todo: { id: 't1' } }])
  })

  it('cancels a cancelled line and skips open lines', () => {
    const rows = [row('A', { done: false, cancelled: true }), row('B', { done: false })]
    expect(plan(rows, [{ title: 'A' }, { title: 'B' }])).toMatchObject([
      { kind: 'close', action: 'cancel', title: 'A', todo: { id: 't1' } },
    ])
  })

  it('reports missing and ambiguous titles, never guesses', () => {
    expect(plan([row('Dup'), row('Gone')], [{ title: 'Dup' }, { title: '📞 dup' }])).toEqual([
      { kind: 'ambiguous', action: 'complete', title: 'Dup', count: 2 },
      { kind: 'missing', action: 'complete', title: 'Gone' },
    ])
  })

  it('the latest day wins for a repeated title', () => {
    const rows = [row('A', { day: '2030-01-01', done: false, cancelled: true }), row('A', { day: '2030-01-02' })]
    expect(plan(rows, [{ title: 'A' }])[0]).toMatchObject({ action: 'complete' })
  })

  it('leaves a title alone when its latest line is still open (carried over)', () => {
    const rows = [row('A', { day: '2030-01-01' }), row('A', { day: '2030-01-02', done: false })]
    expect(plan(rows, [{ title: 'A' }])).toEqual([])
  })

  it('of several with the same title, closes the single one planned for today or before', () => {
    const todos = [
      { title: 'Conti', planned: '2030-01-12' },
      { title: 'Conti', planned: '2030-01-05' },
      { title: 'Conti' },
    ]
    expect(plan([row('Conti')], todos)[0]).toMatchObject({ kind: 'close', todo: { id: 't2' } })
  })
})
