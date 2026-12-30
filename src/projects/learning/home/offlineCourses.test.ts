import { describe, expect, it } from 'vitest'
import { addAll, contentUrls, missingFrom } from './offlineCourses'

function fakeCache(have: string[], broken: string[] = []) {
  const set = new Set(have)
  return {
    match: async (u: string) => (set.has(u) ? new Response('x') : undefined),
    add: async (u: string) => {
      if (broken.includes(u)) throw new TypeError('Failed to fetch')
      set.add(u)
    },
  }
}

describe('offline courses', () => {
  it('reads the build list as absolute paths, and null when there is none', async () => {
    const answer = (body: string, status = 200) => (async () => new Response(body, { status })) as typeof fetch
    expect(await contentUrls('/d/', answer('["assets/a.js"]'))).toEqual(['/d/assets/a.js'])
    expect(await contentUrls('/d/', answer('<!doctype html>'))).toBeNull()
    expect(await contentUrls('/d/', answer('', 404))).toBeNull()
  })

  it('after an update only the changed files are missing, and a failed one stays missing', async () => {
    const cache = fakeCache(['a', 'old-b'], ['c'])
    expect(await missingFrom(cache, ['a', 'b', 'c'])).toEqual(['b', 'c'])
    const seen: number[] = []
    await addAll(cache, ['b', 'c'], (n) => seen.push(n))
    expect(seen).toEqual([1, 2])
    expect(await missingFrom(cache, ['a', 'b', 'c'])).toEqual(['c'])
  })
})
