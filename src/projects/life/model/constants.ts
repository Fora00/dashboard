import type { LifeQuestionType } from '../../../lib/db'

// Caps and small constant sets, mirrored by CHECKs in the SQL migrations.

// --- Caps -------------------------------------------------------------------
// Mirrored by CHECKs in supabase/migrations/20260928120000_life.sql (and
// 20260928150000_life_checkins.sql for the check-in note). The
// client side is the stricter one: the plan's JSON is capped at 64 KiB here
// and pg_column_size(plan) at 128 KiB there, so anything that passes here is
// always accepted by the server.

export const LIFE_CAPS = {
  /** A Things area/project id (task.listId). */
  thingsIdPattern: /^[A-Za-z0-9-]{1,64}$/,
  /** Plan item ids: 1–40 chars of [A-Za-z0-9_.-] (SQL: life_entries.ref). */
  idPattern: /^[A-Za-z0-9_.-]{1,40}$/,
  /** UTF-8 bytes of the normalized plan's JSON (SQL: pg_column_size ≤ 128 KiB). */
  planBytes: 65536,
  focus: 3,
  focusTitle: 200,
  /** Today's focus lines per day and their length (SQL: life_day_focus). */
  dayFocus: 3,
  /** Urgent lines per day (slots 3-8, outside the 3-line focus; SQL: life_day_focus). */
  dayFocusUrgent: 6,
  /** Overdue ("in ritardo") lines per day (slots 9-14; SQL: life_day_focus). */
  dayFocusLate: 6,
  dayFocusTitle: 200,
  rules: 20,
  rule: 300,
  tasks: 50,
  taskTitle: 300,
  taskNotes: 2000,
  areaProject: 100,
  tags: 10,
  tag: 50,
  trackers: 20,
  trackerLabel: 100,
  emoji: 16,
  /** target / max are integers in 1..countMax. */
  countMax: 1000,
  questions: 20,
  questionLabel: 300,
  checkins: 20,
  checkinLabel: 200,
  /** Recap items, their weekly/point series and short texts. */
  recap: 12,
  recapWeeks: 12,
  recapPoints: 24,
  recapUnit: 20,
  recapCriterion: 100,
  /** Playbook of the week: section name, the practice, the plan sentence, a use's note. */
  playbookSection: 100,
  playbookPractice: 300,
  playbookPlan: 300,
  playbookNote: 300,
  /** Its Minimo and Pieno texts. */
  playbookLevel: 120,
  /** Week `engines` (plan JSON only, no SQL check): each attention share is an
   *  integer 0..engineShare, their sum at most engineShareSum (100 plus rounding),
   *  and the lens note's length. */
  engineShare: 100,
  engineShareSum: 102,
  engineLensNote: 300,
  /** Engine history (EA1b, model/engineHistory.ts; SQL: life_engine_weeks, which caps
   *  each jsonb's size only): weeks per import, any count (lines, messages,
   *  habits done, climbs, runs), the share sum (9 rounded keys can overshoot 100
   *  by up to 4.5), the week's climbing minutes (a week has 10 080), run km and
   *  the climb vote (one decimal, 0..10). */
  engineHistoryWeeks: 260,
  engineHistoryCount: 100_000,
  engineHistoryShareSum: 105,
  engineHistoryMinutes: 10_080,
  engineHistoryKm: 1000,
  engineHistoryVote: 10,
  /** Spock test: why a habit missed (SQL: life_entries_why_idea_value) and an idea's text. */
  whyReason: 500,
  ideaText: 300,
  /** Upgrade list item text (SQL: life_entries_upgrade_value). */
  upgradeText: 200,
  /** Note for later (OF7; SQL: life_entries_note_value). */
  noteText: 300,
  /** Streaks snapshot (SQL: life_entries_streak_value): habits per import, name
   *  length, the `days` strip length (exactly), max current/best streak. */
  streaks: 40,
  streakName: 60,
  streakDays: 28,
  streakMax: 100_000,
  /** Chores snapshot (SQL: life_entries_chore_value): chores per import, name length, max counter. */
  chores: 40,
  choreName: 100,
  choreMax: 100_000,
  /** Length of a chore's weekly history strip (SQL: life_entries_chore_value). */
  choreWeeks: 12,
  /** Life Engines iceberg (SQL: life_engines, 20261101120000_life_engines.sql):
   *  each free-text layer, one why, how many whys, the lever (one sentence) and
   *  the free-text link to a habit or experiment by name. */
  engineLayer: 1000,
  engineWhy: 300,
  engineWhys: 3,
  engineLever: 200,
  engineLink: 100,
  /** Check-in note (SQL: life_entries_checkin_value, char_length ≤ 1000). */
  checkinNote: 1000,
  /** Sunday text answers (SQL: pg_column_size(value) ≤ 16 KiB). */
  answerText: 2000,
  /** |number| answers. */
  answerNumber: 1_000_000_000,
} as const

/** Things `when` keywords accepted besides a 'YYYY-MM-DD' date. */
export const THINGS_WHEN_KEYWORDS = ['today', 'tonight', 'evening', 'anytime', 'someday'] as const

export const QUESTION_TYPES: readonly LifeQuestionType[] = ['number', 'boolean', 'text', 'scale5', 'duration', 'apps']
