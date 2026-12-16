// The test-only sync model (KS5): the generic engine (src/lib/cloudSync.ts)
// is tested on this, never on a real project, so a project can come and go
// without touching the engine's tests. Importing this file declares one extra
// Dexie version with the `testItems` table, in the test process only: the
// app's schema (src/lib/db.ts) never has it. Its remote twin `test_items`
// lives only in the fake Supabase (src/test/fakeSupabase.ts).
//
//   import { item, itemsTable, testItems } from '../test/syncModel'
//   const eng = createCloudSync({ projectId: TEST_PROJECT, tables: [itemsTable] })
import type { Table } from 'dexie'
import type { TableSync } from '../lib/cloudSync'
import type { OutboxTable } from '../lib/db'
import { db } from './fakeDb'

export interface TestItem {
  id: string
  text: string
  done: 0 | 1
  createdAt: number
  updatedAt: number
}

export interface TestItemRow {
  id: string
  text: string
  done: boolean
  created_at: number
  updated_at: number
}

/** A project id no real project has. */
export const TEST_PROJECT = 'test'
/** Typed as an app table so the engine's calls accept it; it is not one. */
export const TEST_REMOTE = 'test_items' as OutboxTable

// Above any real version, so the app's versions all apply first.
if (db.isOpen()) db.close()
db.version(1000).stores({ testItems: 'id, done' })

export const testItems = (): Table<TestItem, string> => db.table('testItems')

export const itemsTable: TableSync<TestItem, TestItemRow> = {
  // The engine types `remote` against the app's outbox map; the test table is
  // outside it on purpose.
  remote: TEST_REMOTE as never,
  table: testItems,
  columns: 'id, text, done, created_at, updated_at',
  realtime: true,
  updatedAt: (t) => t.updatedAt,
  toRow: (t) => ({ id: t.id, text: t.text, done: t.done === 1, created_at: t.createdAt, updated_at: t.updatedAt }),
  fromRow: (r) => {
    if (typeof r.text !== 'string') throw new Error('bad row')
    return {
      id: r.id,
      text: r.text,
      done: r.done ? 1 : 0,
      createdAt: Number(r.created_at),
      updatedAt: Number(r.updated_at),
    }
  },
}

export const item = (id: string, text = id, updatedAt = 1): TestItem => ({ id, text, done: 0, createdAt: 1, updatedAt })
