import { describe, expect, it } from 'vitest'
import { planClose, type FocusRow } from './thingsCloseMatch.ts'

const row = (title: string, o: Partial<FocusRow> = {}): FocusRow => ({
  day: '2026-12-03',
  title,
  done: true,
  cancelled: false,
  ...o,
})

describe('things:close plan', () => {
  it('closes the single open to-do with the same cleaned title', () => {
    const c = new Map([
      [
        'Pagare affitto',
        [
          { id: 'x', name: '🏡 Pagare affitto' },
          { id: 'y', name: 'Pagare affitto casa' },
        ],
      ],
    ])
    expect(planClose([row('Pagare affitto')], c)).toEqual([
      { kind: 'close', action: 'complete', title: 'Pagare affitto', todo: { id: 'x', name: '🏡 Pagare affitto' } },
    ])
  })

  it('cancels a cancelled line and skips open lines', () => {
    const c = new Map([
      ['A', [{ id: 'a', name: 'A' }]],
      ['B', [{ id: 'b', name: 'B' }]],
    ])
    const plans = planClose([row('A', { done: false, cancelled: true }), row('B', { done: false })], c)
    expect(plans).toEqual([{ kind: 'close', action: 'cancel', title: 'A', todo: { id: 'a', name: 'A' } }])
  })

  it('reports missing and ambiguous titles, never guesses', () => {
    const c = new Map([
      [
        'Dup',
        [
          { id: '1', name: 'Dup' },
          { id: '2', name: '📞 dup' },
        ],
      ],
    ])
    expect(planClose([row('Dup'), row('Gone')], c)).toEqual([
      { kind: 'ambiguous', action: 'complete', title: 'Dup', count: 2 },
      { kind: 'missing', action: 'complete', title: 'Gone' },
    ])
  })

  it('the latest day wins for a repeated title', () => {
    const c = new Map([['A', [{ id: 'a', name: 'A' }]]])
    const rows = [row('A', { day: '2026-12-01', done: false, cancelled: true }), row('A', { day: '2026-12-02' })]
    expect(planClose(rows, c)[0]).toMatchObject({ action: 'complete' })
  })

  it('leaves a title alone when its latest line is still open (carried over)', () => {
    const c = new Map([['A', [{ id: 'a', name: 'A' }]]])
    expect(planClose([row('A', { day: '2026-12-01' }), row('A', { day: '2026-12-02', done: false })], c)).toEqual([])
  })

  it('a repeating to-do: closes the active instance, never the template', () => {
    const c = new Map([
      [
        'Conti',
        [
          { id: 'tpl', name: 'Conti', active: false },
          { id: 'inst', name: 'Conti', active: true },
        ],
      ],
    ])
    expect(planClose([row('Conti')], c)[0]).toMatchObject({ kind: 'close', todo: { id: 'inst' } })
  })

  it('never closes a repeating template, even when it is the only hit', () => {
    const c = new Map([['Settimana', [{ id: 'tpl', name: 'Settimana', template: true }]]])
    expect(planClose([row('Settimana')], c)).toEqual([{ kind: 'missing', action: 'complete', title: 'Settimana' }])
  })
})
