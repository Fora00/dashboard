import { describe, expect, it } from 'vitest'
import { courseGroups, courseMetas } from '../courses/registry'
import {
  canSee,
  LANG_COURSE,
  grantableIds,
  grantGroups,
  grantLabel,
  groupState,
  normaliseGrants,
  resolveAccess,
  toggleGrant,
  toggleGroup,
  visibleLangs,
  visibleRows,
} from './access'

describe('resolveAccess: who sees which course', () => {
  it('signed out sees every course (local-first, as before)', () => {
    const a = resolveAccess({ signedIn: false, owner: undefined, grants: undefined })
    expect(canSee(a, 'disegno')).toBe(true)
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
    const b = resolveAccess({ signedIn: true, owner: false, grants: ['vocabolario'] })
    expect(canSee(b, 'vocabolario')).toBe(true)
  })

  it('a guest with no cached grants sees nothing (never every course)', () => {
    const a = resolveAccess({ signedIn: true, owner: false, grants: undefined })
    expect(a).toEqual({ all: false, courses: new Set() })
    expect(canSee(a, 'disegno')).toBe(false)
  })

  it('offline, owner still unknown: the cached grants decide', () => {
    const a = resolveAccess({ signedIn: true, owner: undefined, grants: ['disegno'] })
    expect(canSee(a, 'disegno')).toBe(true)
    expect(canSee(a, 'python-path')).toBe(false)
  })

  it('unknown session or unknown owner without a cache: undefined, nothing visible yet', () => {
    expect(resolveAccess({ signedIn: undefined, owner: undefined, grants: undefined })).toBeUndefined()
    expect(resolveAccess({ signedIn: true, owner: undefined, grants: undefined })).toBeUndefined()
    expect(canSee(undefined, 'disegno')).toBe(false)
  })

  it('visibleRows keeps only the rows of visible courses', () => {
    const rows = [{ courseId: 'disegno' }, { courseId: 'spagnolo' }, { courseId: 'vocabolario' }]
    const guest = resolveAccess({ signedIn: true, owner: false, grants: ['disegno', 'vocabolario'] })
    expect(visibleRows(guest, rows).map((r) => r.courseId)).toEqual(['disegno', 'vocabolario'])
    expect(visibleRows(resolveAccess({ signedIn: false, owner: false, grants: [] }), rows)).toHaveLength(3)
    expect(visibleRows(undefined, rows)).toEqual([])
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

  it('every grantable id fits the server check (kebab-case, at most 60 chars)', () => {
    for (const id of grantableIds()) expect(id).toMatch(/^[a-z0-9][a-z0-9-]{0,59}$/)
  })

  it('a group is a shortcut: it ticks all its items, then unticks them all', () => {
    const all = toggleGroup(['disegno'], lingue)
    expect(groupState(all, lingue)).toBe('all')
    expect(all).toContain('disegno') // other groups are untouched
    expect(all).toContain('vocabolario')
    const none = toggleGroup(all, lingue)
    expect(groupState(none, lingue)).toBe('none')
    expect(none).toEqual(['disegno'])
  })

  it('a partly ticked group fills up on tap', () => {
    const some = toggleGrant([], 'spagnolo')
    expect(groupState(some, lingue)).toBe('some')
    expect(groupState(toggleGroup(some, lingue), lingue)).toBe('all')
  })

  it('normaliseGrants sorts, dedupes and drops unknown ids', () => {
    expect(normaliseGrants(['spagnolo', 'disegno', 'spagnolo', 'nope'])).toEqual(['disegno', 'spagnolo'])
    expect(toggleGrant(['disegno'], 'disegno')).toEqual([])
  })

  it('grantLabel names the items', () => {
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
  it('a guest with two language courses sees those two, in order', () => {
    expect(visibleLangs(guest('russo', 'spagnolo', 'vocabolario'))).toEqual(['es', 'ru'])
  })
  it('Vocabolario alone means all four', () => {
    expect(visibleLangs(guest('vocabolario', 'disegno'))).toEqual(['es', 'fr', 'de', 'ru'])
  })
  it('unknown access shows nothing', () => {
    expect(visibleLangs(undefined)).toEqual([])
  })
  it('every language maps to a real course', () => {
    for (const id of Object.values(LANG_COURSE)) expect(courseMetas.some((m) => m.id === id)).toBe(true)
  })
})
