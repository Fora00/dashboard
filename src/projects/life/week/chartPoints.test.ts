import { expect, it } from 'vitest'
import type { LifeDayFocus, LifeNoteEntry, LifePlan, LifeWeek } from '../../../lib/db'
import { buildExportMarkdown, exportEntries } from '../model'
import { buildChartPoints } from './chartPoints'

const WEEK = '2026-12-21'
const plan: LifePlan = {
  version: 1,
  week: WEEK,
  focus: [],
  rules: [],
  tasks: [],
  trackers: [],
  checkins: [],
  sundayCheck: [],
}
const week: LifeWeek = { id: WEEK, week: WEEK, plan, importedAt: 0, updatedAt: 0 }
const line = (slot: number, done: boolean, cancelled = false) =>
  ({ id: `${WEEK}:${slot}`, day: WEEK, slot, title: 't', done, cancelled, createdAt: 0, updatedAt: 0 }) as LifeDayFocus

it('Oggi counts the 3 focus lines only: no urgent, overdue or cancelled ones', () => {
  const lines = [line(0, true), line(1, false), line(2, false, true), line(3, false), line(9, false)]
  expect(buildChartPoints([week], [], WEEK, 1, lines)[0]!.oggi).toBe(50)
  expect(buildChartPoints([week], [], WEEK, 1, [line(9, false)])[0]!.oggi).toBeNull()
})

it('an open note of an earlier week reaches the export', () => {
  const note = (id: string, w: string, done: boolean) =>
    ({
      id,
      week: w,
      kind: 'note',
      ref: id,
      day: w,
      value: { text: id, target: 'settimana', done },
      createdAt: 0,
      updatedAt: 0,
    }) as LifeNoteEntry
  const all = [note('vecchia', '2026-12-14', false), note('fatta', '2026-12-14', true), note('nuova', WEEK, false)]
  const md = buildExportMarkdown(plan, exportEntries(all, WEEK), WEEK)
  expect(md).toContain('- vecchia (2026-12-14)')
  expect(md).toContain('- nuova (2026-12-21)')
  expect(md).not.toContain('fatta')
})
