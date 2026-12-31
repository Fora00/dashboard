import { describe, expect, it } from 'vitest'
import { DEFAULT_SUBS, SUBCATEGORIES, categoryOfSubcategory, defaultSubs, subcategoryLabel } from './subcategories'

describe('subcategories vocabulary', () => {
  // Pinned: these ids are published in events.json (add only, never rename).
  it('keeps the published ids and labels', () => {
    expect(SUBCATEGORIES).toEqual({
      theatre: [
        { id: 'prosa', label: 'Prosa' },
        { id: 'stand-up', label: 'Stand-up e cabaret' },
        { id: 'danza', label: 'Danza' },
        { id: 'musical-opera', label: 'Musical e opera' },
        { id: 'ragazzi', label: 'Teatro ragazzi' },
      ],
      concerts: [
        { id: 'classica', label: 'Classica' },
        { id: 'jazz-blues', label: 'Jazz e blues' },
        { id: 'rock-pop', label: 'Rock e pop' },
        { id: 'folk-cori', label: 'Folk e cori' },
        { id: 'elettronica', label: 'Elettronica' },
      ],
      exhibitions: [
        { id: 'arte', label: 'Arte' },
        { id: 'fotografia', label: 'Fotografia' },
        { id: 'storia', label: 'Storia' },
        { id: 'scienza', label: 'Scienza' },
      ],
      talks: [
        { id: 'conferenze', label: 'Conferenze' },
        { id: 'libri', label: 'Libri' },
        { id: 'dibattiti', label: 'Dibattiti' },
      ],
    })
  })

  it('ids are unique across categories and valid slugs', () => {
    const ids = Object.values(SUBCATEGORIES).flatMap((l) => l.map((s) => s.id))
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids.every((id) => /^[a-z][a-z0-9-]{0,39}$/.test(id))).toBe(true)
  })

  it('labels and reverse lookup', () => {
    expect(subcategoryLabel('theatre', 'danza')).toBe('Danza')
    expect(subcategoryLabel('concerts', 'danza')).toBeNull()
    expect(categoryOfSubcategory('libri')).toBe('talks')
  })
})

describe('defaultSubs', () => {
  const theatre = (ids: readonly string[]) => ids.filter((id) => categoryOfSubcategory(id) === 'theatre')
  it.each([
    ['no favourites', [], theatre(DEFAULT_SUBS)],
    ['a category favourite changes nothing', ['theatre'], theatre(DEFAULT_SUBS)],
    ['favourite subcategories replace the defaults of their category', ['danza'], ['danza']],
    ['another category’s favourite leaves this one alone', ['jazz-blues'], theatre(DEFAULT_SUBS)],
  ])('%s', (_, favourites, expected) => {
    expect(theatre(defaultSubs(favourites))).toEqual(expected)
  })
})
