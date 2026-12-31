import { describe, expect, it } from 'vitest'
import { parseRows } from './supabaseQuery.ts'

const rows = [{ day: '2026-12-31', title: 'a [b] {c}' }]

describe('parseRows', () => {
  it.each([
    ['a plain terminal', JSON.stringify(rows, null, 2)],
    ['an agent session', JSON.stringify({ boundary: 'x', rows, warning: 'untrusted {data}' }, null, 2)],
    ['notices around the JSON', `Initialising login role...\n[warn] new version\n${JSON.stringify(rows)}\n`],
  ])('reads the rows from %s', (_, out) => {
    expect(parseRows(out)).toEqual(rows)
  })

  it.each(['', 'connection refused', '{"error":"no"}'])('throws on %j', (out) => {
    expect(() => parseRows(out)).toThrow()
  })
})
