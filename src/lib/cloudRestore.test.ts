import { beforeEach, describe, expect, it } from 'vitest'
import { db, resetDb } from '../test/fakeDb'
import { parseBackup, restoreBackup } from './backup'
import { cloudSnapshotToBackup } from './cloudRestore'

beforeEach(resetDb)

const link = (id: string) => ({
  id,
  url: `https://example.com/${id}`,
  title: id,
  tags: [],
  note: '',
  status: 'unread',
  starred: false,
  created_at: 1_764_583_200_000,
  updated_at: 1_764_583_200_000,
})
const pref = (id: string, user_id: string) => ({
  id,
  user_id,
  starred: true,
  hidden: null,
  sync: null,
  updated_at: 1_764_583_200_000,
})

describe('cloud snapshot -> backup file', () => {
  it('an empty device gets the rows back through the normal import; other accounts are left out', async () => {
    const snapshot: Record<string, Record<string, unknown>[]> = {
      links: [link('a'), link('b')],
      project_prefs: [pref('links', 'me'), pref('habits', 'someone')],
    }
    const { backup, counts, others, unreadable } = cloudSnapshotToBackup((t) => snapshot[t] ?? null, 'me', 'now')
    expect(counts).toEqual({ links: 2, project_prefs: 1 })
    expect({ others, unreadable }).toEqual({ others: 1, unreadable: 0 })

    const res = await restoreBackup(parseBackup(JSON.stringify(backup)))
    expect(res).toEqual({ restored: 3, kept: 0 })
    expect((await db.links.toArray()).map((l) => l.id).sort()).toEqual(['a', 'b'])
    // Queued, so an emptied cloud is refilled at the next sign-in.
    expect(await db.outbox.count()).toBe(3)
    // Again: nothing to do.
    expect(await restoreBackup(backup)).toEqual({ restored: 0, kept: 3 })
  })
})
