import {
  db,
  type LifeDayFocus,
  type LifeEngine,
  type LifeEngineWeek,
  type LifeEntry,
  type LifeAutoDay,
  type LifeAutoDayData,
  type LifeScreenDay,
  type LifeScreenDayData,
  type LifePlan,
  type LifeWeek,
} from './db'
import type { TableSync } from './cloudSync'
import { isEngineKey, isEngineScore, isMonthKey, normalizeEngineWeek, withCheckinIds } from '../projects/life/model'
import { normalizeScreenDay } from '../projects/life/model/screenDays'
import { normalizeAutoDay } from '../projects/life/model/autoDays'

// Life sync: the table configs (local row <-> remote row) of the six Life
// tables. The engine that uses them is wired in lifeSync.ts.

interface LifeWeekRow {
  id: string
  week: string
  plan: LifePlan
  imported_at: number
  updated_at: number
}

interface LifeEntryRow {
  id: string
  week: string
  kind: LifeEntry['kind']
  ref: string
  day: string
  value: LifeEntry['value']
  created_at: number
  updated_at: number
}

export const weeksTable: TableSync<LifeWeek, LifeWeekRow> = {
  remote: 'life_weeks',
  table: () => db.lifeWeeks,
  columns: 'id, week, plan, imported_at, updated_at',
  realtime: true,
  updatedAt: (w) => w.updatedAt,
  // A pending week goes only through deliverWeeks (lifeSync.weekDelivery.ts), which clears the mark. Throwing
  // makes the engine leave it queued: it matters for a week written while a flush is already running.
  toRow: (w) => {
    if (w.pending) throw new Error('life_weeks: compare with the server first')
    return {
      id: w.id,
      week: w.week ?? w.id,
      plan: w.plan,
      imported_at: w.importedAt,
      updated_at: w.updatedAt,
    }
  },
  fromRow: (r) => ({
    id: r.id,
    week: r.week,
    // Rows imported before check-ins had ids get the same derived ids the
    // client computes everywhere else (model.ts withCheckinIds).
    plan: r.plan ? withCheckinIds(r.plan) : r.plan,
    importedAt: Number(r.imported_at),
    updatedAt: Number(r.updated_at),
  }),
}

export const entriesTable: TableSync<LifeEntry, LifeEntryRow> = {
  remote: 'life_entries',
  table: () => db.lifeEntries,
  columns: 'id, week, kind, ref, day, value, created_at, updated_at',
  realtime: true,
  updatedAt: (e) => e.updatedAt,
  toRow: (e) => ({
    id: e.id,
    week: e.week,
    kind: e.kind,
    ref: e.ref,
    day: e.day,
    // `?? {}` guards value against a malformed queued payload: undefined would
    // hit a NOT NULL column and dead-letter the entry.
    value: e.value ?? {},
    created_at: e.createdAt,
    updated_at: e.updatedAt,
  }),
  // The kind/value pairing is enforced by the writers below; the cast only
  // re-attaches the discriminated union the row type can't express.
  fromRow: (r) =>
    ({
      id: r.id,
      week: r.week,
      kind: r.kind,
      ref: r.ref,
      day: r.day,
      value: r.value ?? {},
      createdAt: Number(r.created_at),
      updatedAt: Number(r.updated_at),
    }) as LifeEntry,
}

interface LifeDayFocusRow {
  id: string
  day: string
  slot: number
  title: string
  done: boolean
  cancelled: boolean
  created_at: number
  updated_at: number
}

export const dayFocusTable: TableSync<LifeDayFocus, LifeDayFocusRow> = {
  remote: 'life_day_focus',
  table: () => db.lifeDayFocus,
  columns: 'id, day, slot, title, done, cancelled, created_at, updated_at',
  realtime: true,
  updatedAt: (f) => f.updatedAt,
  toRow: (f) => ({
    id: f.id,
    day: f.day,
    slot: f.slot,
    title: f.title,
    done: f.done,
    cancelled: f.cancelled ?? false,
    created_at: f.createdAt,
    updated_at: f.updatedAt,
  }),
  fromRow: (r) => {
    if (typeof r.title !== 'string' || typeof r.day !== 'string') throw new Error('life_day_focus: bad row')
    return {
      id: r.id,
      day: r.day,
      slot: Number(r.slot),
      title: r.title,
      done: Boolean(r.done),
      ...(r.cancelled ? { cancelled: true } : {}),
      createdAt: Number(r.created_at),
      updatedAt: Number(r.updated_at),
    }
  },
}

interface LifeEngineRow {
  id: string
  month: string
  engine: string
  score: number | null
  lead: boolean
  event: string
  pattern: string
  system: string
  belief: string
  whys: string[]
  lever: string
  link: string
  updated_at: number
}

export const enginesTable: TableSync<LifeEngine, LifeEngineRow> = {
  remote: 'life_engines',
  table: () => db.lifeEngines,
  columns: 'id, month, engine, score, lead, event, pattern, system, belief, whys, lever, link, updated_at',
  realtime: true,
  updatedAt: (e) => e.updatedAt,
  toRow: (e) => ({
    id: e.id,
    month: e.month,
    engine: e.engine,
    score: e.score ?? null,
    lead: e.lead === true,
    event: e.event ?? '',
    pattern: e.pattern ?? '',
    system: e.system ?? '',
    belief: e.belief ?? '',
    whys: e.whys ?? [],
    lever: e.lever ?? '',
    link: e.link ?? '',
    updated_at: e.updatedAt,
  }),
  fromRow: (r) => {
    if (!isMonthKey(r.month) || !isEngineKey(r.engine)) throw new Error('life_engines: bad row')
    const score = r.score === null || r.score === undefined ? null : Number(r.score)
    return {
      id: r.id,
      month: r.month,
      engine: r.engine,
      score: isEngineScore(score) ? score : null,
      lead: Boolean(r.lead),
      event: r.event ?? '',
      pattern: r.pattern ?? '',
      system: r.system ?? '',
      belief: r.belief ?? '',
      whys: Array.isArray(r.whys) ? r.whys.filter((w): w is string => typeof w === 'string') : [],
      lever: r.lever ?? '',
      link: r.link ?? '',
      updatedAt: Number(r.updated_at),
    }
  },
}

interface LifeEngineWeekRow {
  id: string
  work: LifeEngineWeek['work']
  talk: LifeEngineWeek['talk']
  habits_done: LifeEngineWeek['habitsDone']
  health: LifeEngineWeek['health']
  updated_at: number
}

/** Exported for its tests (row mapping), via lifeSync.ts. */
export const engineWeeksTable: TableSync<LifeEngineWeek, LifeEngineWeekRow> = {
  remote: 'life_engine_weeks',
  table: () => db.lifeEngineWeeks,
  columns: 'id, work, talk, habits_done, health, updated_at',
  realtime: true,
  updatedAt: (w) => w.updatedAt,
  toRow: (w) => ({
    id: w.id,
    work: w.work,
    talk: w.talk,
    habits_done: w.habitsDone,
    health: w.health,
    updated_at: w.updatedAt,
  }),
  // Re-validated with the import's rules: a malformed remote row is refused.
  fromRow: (r) => {
    const row = normalizeEngineWeek({
      id: r.id,
      work: r.work,
      talk: r.talk,
      habitsDone: r.habits_done,
      health: r.health,
      updatedAt: Number(r.updated_at),
    })
    if (!row) throw new Error('life_engine_weeks: bad row')
    return row
  },
}

interface LifeScreenDayRow {
  id: string
  data: LifeScreenDayData
  updated_at: number
}

/** Measured screen time, one row per day (life_screen_days). */
export const screenDaysTable: TableSync<LifeScreenDay, LifeScreenDayRow> = {
  remote: 'life_screen_days',
  table: () => db.lifeScreenDays,
  columns: 'id, data, updated_at',
  realtime: true,
  updatedAt: (d) => d.updatedAt,
  toRow: (d) => ({ id: d.id, data: d.data, updated_at: d.updatedAt }),
  // Re-validated with the import's rules: a malformed remote row is refused.
  fromRow: (r) => {
    const row = normalizeScreenDay({ id: r.id, data: r.data, updatedAt: Number(r.updated_at) })
    if (!row) throw new Error('life_screen_days: bad row')
    return row
  },
}

interface LifeAutoDayRow {
  id: string
  data: LifeAutoDayData
  updated_at: number
}

/** Per-day counts for the automatic habits (life_auto_days, HB-AUTO2): Notion sessions and chats reached. */
export const autoDaysTable: TableSync<LifeAutoDay, LifeAutoDayRow> = {
  remote: 'life_auto_days',
  table: () => db.lifeAutoDays,
  columns: 'id, data, updated_at',
  realtime: true,
  updatedAt: (d) => d.updatedAt,
  toRow: (d) => ({ id: d.id, data: d.data, updated_at: d.updatedAt }),
  // Re-validated with the import's rules: a malformed remote row is refused.
  fromRow: (r) => {
    const row = normalizeAutoDay({ id: r.id, data: r.data, updatedAt: Number(r.updated_at) })
    if (!row) throw new Error('life_auto_days: bad row')
    return row
  },
}
