import '../../../test/fakeDb'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { WorkoutPlan, WorkoutSession } from '../../../lib/db'
import { replaceAll } from '../../../lib/eserciziSync'
import { drain } from '../../../test/drain'
import { db, resetDb } from '../../../test/fakeDb'
import { backupText, parseBackup } from './backup'

const sid = (n: number) => `00000000-0000-4000-8000-00000000000${n}`
const session = (n: number): WorkoutSession => ({
  id: sid(n),
  day: '2026-12-31',
  title: 'Allenamento A',
  workout: 'A',
  setId: null,
  minutes: 30,
  startedAt: 1000,
  endedAt: 2000,
  entries: [
    {
      id: 'squat',
      name: 'Squat',
      unit: 'reps',
      per: '',
      warmup: false,
      sets: [{ amount: 10, load: 'kg:12' }],
      effort: 'ok',
    },
  ],
  updatedAt: 2000,
})
const plan: WorkoutPlan = {
  id: 'plan',
  goal: 'forza',
  days: 3,
  minutes: 30,
  workouts: [{ key: 'A', items: [{ id: 'squat', name: 'Squat', sets: 2, warmup: false }] }],
  adjust: { squat: { amount: 12, load: '', at: 5 } },
  createdAt: 1,
  updatedAt: 1,
}
const good = { plan, sessions: [session(1), session(2)], gear: null, votes: { squat: 'up' as const } }
const file = JSON.parse(backupText(good, new Date(0))) as Record<string, unknown>

beforeEach(resetDb)
afterEach(() => drain(async () => String(await db.outbox.count())))

describe('backup file', () => {
  it('comes back as it was', () => {
    expect(parseBackup(JSON.stringify(file))).toEqual(good)
  })

  it.each([
    ['not JSON', 'ciao'],
    ['another file', JSON.stringify({ format: 'dashboard-backup', version: 1, sessions: [] })],
    ['a newer version', JSON.stringify({ ...file, version: 2 })],
    ['a broken session', JSON.stringify({ ...file, sessions: [session(1), { id: 'x' }] })],
    ['the same session twice', JSON.stringify({ ...file, sessions: [session(1), session(1)] })],
    ['a broken plan', JSON.stringify({ ...file, plan: { ...plan, goal: 'altro' } })],
    [
      'a set lost inside a session',
      JSON.stringify({
        ...file,
        sessions: [
          {
            ...session(1),
            entries: [
              {
                ...session(1).entries[0],
                sets: [
                  { amount: 5, load: '' },
                  { amount: 0, load: '' },
                ],
              },
            ],
          },
        ],
      }),
    ],
  ])('refuses %s', (_, text) => {
    expect(() => parseBackup(text)).toThrow()
  })

  it('a restore replaces everything, on the other devices too', async () => {
    await replaceAll(plan, [session(1), session(3)])
    await replaceAll(null, [session(1), session(2)])
    expect((await db.eserciziSessions.toArray()).map((s) => s.id)).toEqual([sid(1), sid(2)])
    expect(await db.eserciziPlan.count()).toBe(0)
    const deleted = (await db.outbox.toArray()).filter((e) => e.op === 'delete').map((e) => e.rowId)
    expect(deleted.sort()).toEqual([sid(3), 'plan'].sort())
  })
})
