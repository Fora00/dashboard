import { describe, expect, it } from 'vitest'
import { courseGroups, courseMetas } from '../courses/registry'
import {
  canSee,
  LANG_COURSE,
  grantableIds,
  grantGroups,
  groupState,
  normaliseGrants,
  resolveAccess,
  toggleGroup,
  toggleGrant,
  grantLabel,
  visibleLangs,
  visibleRows,
} from './access'

describe('resolveAccess: who sees which course', () => {
  it('signed out sees every course (local-first, as before)', () => {
    const a = resolveAccess({ signedIn: false, owner: undefined, grants: undefined })
    expect(canSee(a, 'vocabolario')).toBe(true)
  })

  it('the owner sees every course, whatever is cached', () => {
    const a = resolveAccess({ signedIn: true, owner: true, grants: ['disegno'] })
    expect(canSee(a, 'spagnolo')).toBe(true)
  })

  it('a guest sees only her granted courses (vocabolario is its own item)', () => {
    const a = resolveAccess({ signedIn: true, owner: false, grants: ['disegno'] })
    expect(canSee(a, 'disegno')).toBe(true)
    expect(canSee(a, 'spagnolo')).toBe(false)
    expect(canSee(a, 'vocabolario')).toBe(false)
  })

  it('a guest whose grants were never fetched is still loading; once fetched, none means no course', () => {
    expect(resolveAccess({ signedIn: true, owner: false, grants: undefined })).toBeUndefined()
    const a = resolveAccess({ signedIn: true, owner: false, grants: [] })
    expect(a).toBeDefined()
    expect(canSee(a, 'disegno')).toBe(false)
  })

  it('offline, owner still unknown: the cached grants decide', () => {
    const a = resolveAccess({ signedIn: true, owner: undefined, grants: ['disegno'] })
    expect(canSee(a, 'disegno')).toBe(true)
  })

  it('unknown session or unknown owner without a cache: undefined, nothing visible yet', () => {
    expect(resolveAccess({ signedIn: undefined, owner: undefined, grants: undefined })).toBeUndefined()
    expect(resolveAccess({ signedIn: true, owner: undefined, grants: undefined })).toBeUndefined()
    // No grants, owner unknown: it may be the owner, who has none of her own.
    expect(resolveAccess({ signedIn: true, owner: undefined, grants: [] })).toBeUndefined()
  })

  it('visibleRows keeps only the rows of visible courses', () => {
    const rows = [{ courseId: 'disegno' }, { courseId: 'spagnolo' }, { courseId: 'vocabolario' }]
    const guest = resolveAccess({ signedIn: true, owner: false, grants: ['disegno', 'vocabolario'] })
    expect(visibleRows(guest, rows).map((r) => r.courseId)).toEqual(['disegno', 'vocabolario'])
  })
})

describe('grantable items for /sharing', () => {
  const groups = grantGroups()
  const lingue = groups.find((g) => g.id === 'lingue')!

  it('every course appears once, in its group; Vocabolario is an item of Lingue', () => {
    expect(groups.map((g) => g.id)).toEqual(courseGroups.map((g) => g.id))
    const ids = grantableIds()
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids.filter((id) => id !== 'vocabolario').sort()).toEqual(courseMetas.map((m) => m.id).sort())
    expect(lingue.items.at(-1)?.id).toBe('vocabolario')
  })

  it('a group is a shortcut: it ticks all its items, then unticks them all', () => {
    const all = toggleGroup(['disegno'], lingue)
    expect(groupState(all, lingue)).toBe('all')
    expect(all).toContain('disegno') // other groups are untouched
    const none = toggleGroup(all, lingue)
    expect(groupState(none, lingue)).toBe('none')
    expect(none).toEqual(['disegno'])
  })

  it('normaliseGrants sorts, dedupes and drops unknown ids', () => {
    expect(normaliseGrants(['spagnolo', 'disegno', 'spagnolo', 'nope'])).toEqual(['disegno', 'spagnolo'])
    expect(toggleGrant(['disegno'], 'disegno')).toEqual([])
    expect(groupState(toggleGrant([], 'spagnolo'), lingue)).toBe('some')
    expect(grantLabel(['disegno', 'vocabolario'])).toBe('Disegno da zero, Vocabolario')
  })
})

describe('visibleLangs: Vocabolario languages per viewer', () => {
  const guest = (...ids: string[]) => ({ all: false as const, courses: new Set(ids) })
  it('everyone signed out and the owner see all four', () => {
    expect(visibleLangs({ all: true })).toEqual(['es', 'fr', 'de', 'ru'])
  })
  it('a guest with only Tedesco sees only German', () => {
    expect(visibleLangs(guest('tedesco', 'vocabolario'))).toEqual(['de'])
  })
  it('a guest with two language courses sees those two, in order; Vocabolario alone means all four', () => {
    expect(visibleLangs(guest('russo', 'spagnolo', 'vocabolario'))).toEqual(['es', 'ru'])
    expect(visibleLangs(guest('vocabolario', 'disegno'))).toEqual(['es', 'fr', 'de', 'ru'])
  })
  it('every language maps to a real course', () => {
    for (const id of Object.values(LANG_COURSE)) expect(courseMetas.some((m) => m.id === id)).toBe(true)
  })
})
