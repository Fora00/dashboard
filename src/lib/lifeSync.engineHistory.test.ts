import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { db, resetDb } from '../test/fakeDb'
import type { LifeEngineWeek } from './db'
import { drain } from '../test/drain'
import { validateEngineHistory, type EngineHistory } from '../projects/life/model'
import { applyEngineHistoryImport, engineWeeksTable as table } from './lifeSync'

// EA1b engine history store: local-first (Dexie + outbox, no session, no week
// plan needed), upsert by week, re-import idempotent. Synthetic numbers only.

beforeEach(resetDb)
afterEach(() => drain(async () => String(await db.outbox.count())))

const health = { climbs: 1, climbsUnticked: 0, climbMin: 90, climbVote: null, runs: 0, runKm: 0, mealDays: null }
const week = (w: string, share: Record<string, number>) => ({
  week: w,
  work: { lines: 4, share },
  talk: { messages: 2, share: { mind: 100 } },
  habitsDone: {},
  health,
})
function history(...weeks: unknown[]): EngineHistory {
  const r = validateEngineHistory({ weeks })
  if (!r.ok) throw new Error(r.errors.join('\n'))
  return r.history
}
const ops = async () => (await db.outbox.toArray()).filter((o) => o.table === 'life_engine_weeks')

describe('applyEngineHistoryImport', () => {
  it('writes one row per week (no plan needed) and queues them; the same file again writes nothing', async () => {
    const h = history(week('2026-W27', { mind: 100 }), week('2026-W28', { me: 50, system: 50 }))
    expect(await applyEngineHistoryImport(h)).toBe(2)
    expect(await db.lifeWeeks.count()).toBe(0)
    expect((await db.lifeEngineWeeks.get('2026-06-29'))?.work.share).toEqual({ mind: 100 })
    expect((await ops()).map((o) => o.rowId).sort()).toEqual(['2026-06-29', '2026-07-06'])

    await db.outbox.clear()
    expect(await applyEngineHistoryImport(h)).toBe(0)
    expect(await ops()).toHaveLength(0)
  })

  it('upserts by week: a changed week is replaced, a week missing from the file is kept', async () => {
    await applyEngineHistoryImport(history(week('2026-W27', { mind: 100 }), week('2026-W28', { me: 100 })))
    await db.outbox.clear()
    expect(await applyEngineHistoryImport(history(week('2026-W28', { career: 100 })))).toBe(1)
    expect((await db.lifeEngineWeeks.get('2026-07-06'))?.work.share).toEqual({ career: 100 })
    expect(await db.lifeEngineWeeks.get('2026-06-29')).toBeDefined()
    expect((await ops()).map((o) => o.rowId)).toEqual(['2026-07-06'])
  })

  it('maps rows to the remote shape and refuses a malformed remote row', () => {
    const local: LifeEngineWeek = {
      id: '2026-06-29',
      week: '2026-06-29',
      work: { lines: 4, share: { mind: 100 } },
      talk: { messages: 2, share: { mind: 100 } },
      habitsDone: { emotions: 2 },
      health,
      updatedAt: 7,
    }
    const row = table.toRow(local)
    expect(row).toEqual({
      id: '2026-06-29',
      work: local.work,
      talk: local.talk,
      habits_done: local.habitsDone,
      health,
      updated_at: 7,
    })
    expect(table.fromRow(row)).toEqual(local)
    expect(() => table.fromRow({ ...row, work: { lines: -1, share: {} } })).toThrow()
  })
})
