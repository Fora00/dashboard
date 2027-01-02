import { describe, expect, it } from 'vitest'
import { cleanTitle, oggiLines, taggedTitles } from './syncThings.ts'
import { todosFile } from './todosFile.fixture.ts'

describe('sync: Things → Oggi', () => {
  it('strips emoji prefixes and stray markers', () => {
    expect(cleanTitle('🏡 Pagare affitto')).toBe('Pagare affitto')
    expect(cleanTitle('👨‍👩‍👧 Cena')).toBe('Cena')
    expect(cleanTitle('!~ Chiamare')).toBe('Chiamare')
    expect(cleanTitle('3 cose')).toBe('3 cose')
  })

  it('prefixes per subsection and dedupes in 🚨 → 🎯 → 🐌 order', () => {
    const r = oggiLines({ urgent: ['A'], focus: ['A', 'B'], late: ['B', 'C'] })
    expect(r.lines).toEqual(['!A', 'B', '~C'])
  })

  it('caps the focus at 3 and counts the rest', () => {
    const r = oggiLines({ urgent: [], focus: ['a', 'b', 'c', 'd'], late: [] })
    expect(r.lines).toEqual(['a', 'b', 'c'])
    expect(r.dropped.focus).toBe(1)
  })

  it('takes the open to-dos with one of the tags', () => {
    const d = todosFile([
      { title: 'X', tags: ['🎯'] },
      { title: 'Y', tags: ['altro', '🐌', '🎯'] },
      { title: 'Fatta', tags: ['🎯'], state: 'done' },
      { title: 'Nel cestino', tags: ['🚨'], state: 'deleted' },
      { title: 'W', tags: ['🚨'] },
      { title: 'Z' },
    ])
    expect(taggedTitles(d)).toEqual({ urgent: ['W'], focus: ['X', 'Y'], late: ['Y'] })
  })

  it('orders them by area, list, section, day and place in the day', () => {
    const focus = { tags: ['🎯'] }
    const d = todosFile(
      [
        { ...focus, title: 'senza giorno', list: 'p1', section: 'Uno' },
        { ...focus, title: 'seconda area', list: 'p0', planned: '2030-01-01' },
        { ...focus, title: 'seconda lista', list: 'p2', planned: '2030-01-01' },
        { ...focus, title: 'seconda sezione', list: 'p1', section: 'Due', planned: '2030-01-01' },
        { ...focus, title: 'dopo', list: 'p1', section: 'Uno', planned: '2030-01-05', rank: 2 },
        { ...focus, title: 'prima', list: 'p1', section: 'Uno', planned: '2030-01-05', rank: -1 },
      ],
      [
        { id: 'a1', name: 'Casa', kind: 'area', area: null, state: 'open', sections: [] },
        { id: 'a2', name: 'Lavoro', kind: 'area', area: null, state: 'open', sections: [] },
        { id: 'p0', name: 'C', kind: 'project', area: 'a2', state: 'open', sections: [] },
        { id: 'p1', name: 'A', kind: 'project', area: 'a1', state: 'open', sections: ['Uno', 'Due'] },
        { id: 'p2', name: 'B', kind: 'project', area: 'a1', state: 'open', sections: [] },
      ],
    )
    expect(taggedTitles(d).focus).toEqual([
      'prima',
      'dopo',
      'senza giorno',
      'seconda sezione',
      'seconda lista',
      'seconda area',
    ])
  })
})
