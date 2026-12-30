import { mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { clearQueue, markSent, queuePart, readQueue, requeueSent } from './importQueue.ts'

let root: string
let dir: string
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'import-queue-'))
  dir = join(root, 'queue')
})
afterEach(() => rmSync(root, { recursive: true, force: true }))

describe('import queue', () => {
  it('reads an absent dir as empty', () => {
    expect(readQueue(dir)).toEqual({ parts: [], files: [], skipped: 0 })
  })

  it('keeps queue order, with private permissions', () => {
    queuePart('money', 'm1', dir)
    queuePart('balances', 'b1', dir)
    queuePart('money', 'm2', dir)
    expect(readQueue(dir).parts).toEqual([
      { kind: 'money', d: 'm1' },
      { kind: 'balances', d: 'b1' },
      { kind: 'money', d: 'm2' },
    ])
    expect(statSync(dir).mode & 0o777).toBe(0o700)
    for (const f of readQueue(dir).files) expect(statSync(f).mode & 0o777).toBe(0o600)
  })

  it('an opened batch can be opened again, together with what was queued after', () => {
    expect(requeueSent(dir)).toBe(0)
    queuePart('money', 'm1', dir)
    markSent(dir)
    expect(readQueue(dir).parts).toEqual([])
    queuePart('money', 'm2', dir)
    expect(requeueSent(dir)).toBe(1)
    expect(readQueue(dir).parts.map((p) => p.d)).toEqual(['m1', 'm2'])
    markSent(dir)
    // Only the last batch is kept; an empty open leaves it alone.
    queuePart('screen', 's1', dir)
    markSent(dir)
    markSent(dir)
    expect(requeueSent(dir)).toBe(1)
    expect(readQueue(dir).parts.map((p) => p.d)).toEqual(['s1'])
  })

  it('keeps only the latest sites part', () => {
    queuePart('sites', 'old', dir)
    queuePart('money', 'm1', dir)
    queuePart('sites', 'new', dir)
    const q = readQueue(dir)
    expect(q.parts).toEqual([
      { kind: 'money', d: 'm1' },
      { kind: 'sites', d: 'new' },
    ])
    expect(q.files).toHaveLength(3)
  })

  it('keeps only the latest week and habits part, every money part', () => {
    queuePart('habits', 'h0', dir)
    queuePart('money', 'm1', dir)
    queuePart('week', 'w1', dir)
    queuePart('habits', 'h1', dir)
    queuePart('money', 'm2', dir)
    expect(readQueue(dir).parts).toEqual([
      { kind: 'money', d: 'm1' },
      { kind: 'week', d: 'w1' },
      { kind: 'habits', d: 'h1' },
      { kind: 'money', d: 'm2' },
    ])
  })

  it('keeps every oggi day, oldest first; the same day again replaces only that day', () => {
    queuePart('oggi', 'tue-old', dir, '2026-12-01')
    queuePart('oggi', 'wed', dir, '2026-12-02')
    queuePart('money', 'm1', dir)
    queuePart('oggi', 'mon', dir, '2026-11-30')
    queuePart('oggi', 'tue-new', dir, '2026-12-01')
    const q = readQueue(dir)
    expect(q.parts.filter((p) => p.kind === 'oggi').map((p) => p.d)).toEqual(['mon', 'tue-new', 'wed'])
    expect(q.parts.filter((p) => p.kind === 'money')).toHaveLength(1)
    expect(q.files).toHaveLength(5)
  })

  it('still reads parts queued before days had a key', () => {
    queuePart('oggi', 'old-a', dir)
    queuePart('oggi', 'old-b', dir)
    queuePart('oggi', 'new', dir, '2026-12-01')
    expect(readQueue(dir).parts.map((p) => p.d)).toEqual(['old-a', 'old-b', 'new'])
  })

  it('refuses unknown kinds and non-base64url params, and skips bad files', () => {
    expect(() => queuePart('nope' as 'money', 'x', dir)).toThrow()
    expect(() => queuePart('money', 'a&b=c', dir)).toThrow()
    queuePart('money', 'm1', dir)
    writeFileSync(join(dir, '000000000000001-000001-1.json'), '{not json')
    const q = readQueue(dir)
    expect(q.parts).toEqual([{ kind: 'money', d: 'm1' }])
    expect(q.skipped).toBe(1)
  })

  it('clears only the files it is given, or everything', () => {
    queuePart('money', 'm1', dir)
    const read = readQueue(dir)
    queuePart('balances', 'b1', dir)
    clearQueue(dir, read.files)
    expect(readQueue(dir).parts).toEqual([{ kind: 'balances', d: 'b1' }])
    clearQueue(dir)
    expect(readdirSync(dir)).toEqual([])
  })
})
