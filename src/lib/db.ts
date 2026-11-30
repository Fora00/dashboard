import Dexie, { type EntityTable } from 'dexie'

import type { EventsFile, EventItem, InterestFeatures, InterestPin, InterestValue } from '../projects/events/types'

// One shared local-first database for the whole dashboard.
// Every project reads/writes here, so any project can use another project's data.

export interface TransferFile {
  id: string
  name: string
  type: string
  size: number
  blob: Blob
  createdAt: number
  // 0 = local only, 1 = uploaded to cloud (once sync is configured)
  synced: 0 | 1
  remoteUrl?: string | undefined
}

export interface ShopItem {
  id: string
  text: string
  done: 0 | 1
  areaId: string
  createdAt: number
  updatedAt: number
}

// A sub-area of the shop list ("Groceries", "Pharmacy", …). Sharing with
// guests happens per-area, never for the whole list.
export interface ShopArea {
  id: string
  name: string
  createdAt: number
}

// Fixed id for the area that pre-area local items are migrated into; the
// server migration uses the same id so local and remote merge cleanly.
export const DEFAULT_AREA_ID = '00000000-0000-0000-0000-000000000001'

// A climbing session at a gym or crag. Synced via climbSync.ts.
export type Discipline = 'boulder' | 'lead'

export interface ClimbSession {
  id: string
  // 'YYYY-MM-DD' — sortable as a string, month key is date.slice(0, 7).
  date: string
  location: string
  discipline: Discipline
  notes?: string | undefined
  createdAt: number
}

// A single climb logged inside a session. `date` and `discipline` are
// denormalized from the session so progress stats don't need a join.
export interface Climb {
  id: string
  sessionId: string
  date: string
  discipline: Discipline
  grade: string
  sent: 0 | 1
  createdAt: number
}

// A daily habit ("Stretch", "Read", …). Local-only for now — no cloud sync.
export interface Habit {
  id: string
  name: string
  emoji: string
  createdAt: number
  // Set when the habit is archived; archived habits keep their history but
  // are hidden from the daily check-off list.
  archivedAt?: number | undefined
  // Cycle fields (all optional: a habit made before them is a daily, open-ended
  // 'forever' habit). `target` = times per week (1-7, default 7 = daily).
  anchor?: string | undefined // "after dinner, journal on the table"
  why?: string | undefined // what it serves, what it costs
  // 'avoid' = a "don't" habit: kept unless a slip ('fail') is marked.
  direction?: HabitDirection | undefined
  // Taps that make a day done (1 = one tap). Progress lives in HabitCheck.count.
  perDay?: number | undefined
  // For 'avoid' habits: slips per week that are tolerated (0 = none).
  grace?: number | undefined
  // Per 'day' (each tap on the tile is one slip) or per 'week' (default).
  graceScope?: HabitGraceScope | undefined
  social?: HabitSocial | undefined
  normal?: string | undefined // the usual version
  floor?: string | undefined // the smallest version that still counts
  target?: number | undefined
  kind?: HabitKind | undefined
  cycleStart?: string | undefined // 'YYYY-MM-DD'
  cycleEnd?: string | undefined
  verdict?: HabitVerdict | undefined // set when the cycle is judged
  // The one Life Engine this habit feeds (EN2). Unset = untagged. Not indexed:
  // no Dexie version bump, old rows simply lack the field.
  engine?: LifeEngineKey | undefined
  // M1: 'app-limits' = the habit is checked against the Sunday "App più usate"
  // answer (Life week, ref 'screen-apps'): each app's weekly minutes past
  // 7 x its daily limit prove extensions (one per 15 min). Implies direction
  // 'avoid'. Not indexed: no Dexie version bump. See habits/habitMeasure.ts.
  measure?: HabitMeasure | undefined
  // Daily limit per app, in minutes (only with measure 'app-limits').
  measureLimits?: HabitAppLimit[] | undefined
}
export type HabitMeasure = 'app-limits'
export interface HabitAppLimit {
  app: string
  minutes: number
}
export type HabitDayState = 'done' | 'floor' | 'skip' | 'fail'
export type HabitGraceScope = 'day' | 'week'
export type HabitDirection = 'do' | 'avoid'
export type HabitSocial = 'person' | 'alone'
export type HabitKind = 'forever' | 'experiment'
export type HabitVerdict = 'up' | 'stay' | 'down' | 'closed'

// One check-off of a habit on one local calendar day.
export interface HabitCheck {
  id: string
  habitId: string
  // Local-date string 'YYYY-MM-DD' so a check belongs to the day the user saw.
  day: string
  createdAt: number
  // Absent = done (the normal version). 'floor' = only the minimum, counts as
  // done. 'skip' = a conscious rest day (neither done nor a miss). 'fail' = a
  // day marked missed on purpose.
  status?: HabitDayState | undefined
  // Gap reason on a 'fail' day: 'anchor' | 'energy' | 'plan' | 'other'.
  note?: string | undefined
  // Taps so far on a multi-tap day (habit.perDay > 1).
  count?: number | undefined
}

// One line of the meal diary. Cloud-syncable via the generic engine, owner-only
// (src/lib/mealDiarySync.ts).
export type MealKind = 'breakfast' | 'lunch' | 'dinner' | 'snack'
// Soldi (/soldi): one month's total for one GreenBooks category, mirrored from
// ~/life/money/data/monthly-totals.csv by the import link (life:money-link).
// The CSV is the source of truth; the app never edits a row by hand. id is
// `${month}:${category}`. Amounts are integer cents, signed (+ in, - out);
// budget is that month's limit, signed like amount, null when none. Owner-only
// synced table `money_totals` (src/lib/moneySync.ts). kind 'auto' = income or
// spend by the sign of the category's total over the period shown.
export type MoneyKind = 'income' | 'spend' | 'oneoff' | 'pass' | 'auto'

export interface MoneyTotal {
  id: string
  month: string // YYYY-MM
  category: string
  kind: MoneyKind
  amount: number // cents
  budget: number | null // cents
  updatedAt: number
}

// Soldi (MO8): a budget set from the dashboard, on top of the GreenBooks
// budgets in moneyTotals. A rule "category, amount per month, from month,
// optional to month"; rules of one category never overlap (saving one
// truncates the earlier rule, see moneyBudgets.ts planRuleSave). monthly is
// positive cents; the page signs it like the category's rows. Owner-only
// synced table `money_budgets`; the import link never touches it.
export interface MoneyBudget {
  id: string
  category: string
  monthly: number // cents, > 0
  from: string // YYYY-MM
  to: string | null // YYYY-MM inclusive, null = open
  updatedAt: number
}

// Soldi (MO8): which budget wins for one (month, category) where GreenBooks and
// a dashboard rule disagree. gb (signed, like MoneyTotal.budget) and dash
// (positive, like MoneyBudget.monthly) are the values at pick time: when
// either current value differs, the pick no longer applies. id is
// `${month}:${category}`. Owner-only synced table `money_budget_choices`.
export type MoneyBudgetPick = 'greenbooks' | 'dashboard'

export interface MoneyBudgetChoice {
  id: string
  month: string
  category: string
  pick: MoneyBudgetPick
  gb: number // cents, signed
  dash: number // cents, positive
  updatedAt: number
}

// Soldi (MO13): the savings goal of one year, as a rate of income kept
// ("messo da parte" / entrate) in basis points (3000 = 30%). id is the year
// 'YYYY'. A year without a row inherits the latest earlier year's goal
// (moneyGoals.ts goalFor). Owner-only synced table `money_goals`.
export interface MoneyGoal {
  id: string // YYYY
  rateBp: number // 0..10000
  updatedAt: number
}

// Soldi (MO17, /soldi/patrimonio): one GreenBooks account's balance at the end
// of one month, mirrored from ~/life/money/data/account-balances.csv by the
// import link (life:money-balances-link). The CSV is the source of truth; the
// app never edits a row by hand. id is `${month}:${account}`. balance is signed
// integer cents; for investments it is what went in, not the market value.
// Owner-only synced table `money_balances` (src/lib/moneySync.ts).
export type BalanceGroup = 'liquidita' | 'risparmi' | 'investimenti'

export interface MoneyBalance {
  id: string
  month: string // YYYY-MM
  account: string
  group: BalanceGroup
  balance: number // cents, signed
  updatedAt: number
}

// Siti (/siti, SI1): one website the owner publishes. Rows with a `repo` come
// from GitHub via the import link (npm run sites:link → /siti/import), which
// refreshes only the GitHub fields; rows without a repo are added by hand.
// Owner fields (name, notes, pinned, status) are never touched by an import.
// A repo no longer listed by GitHub is flagged goneFromGithub, never deleted.
// Owner-only synced table `sites` (src/lib/sitiSync.ts). Timestamps epoch ms.
export type SiteStatus = 'live' | 'preview' | 'archived'
export type SitePagesStatus = 'built' | 'errored' | 'building'

export interface Site {
  id: string
  /** GitHub `owner/name`, unique when set; null for a site added by hand. */
  repo: string | null
  url: string
  /** Owner's display name; '' = show the repo (or the host for a manual site). */
  name: string
  // GitHub fields (import only)
  description: string
  private: boolean
  pushedAt: number | null
  pagesStatus: SitePagesStatus | null
  pagesBuiltAt: number | null
  /** When the script read GitHub for this row; null for a manual site. */
  fetchedAt: number | null
  // Owner fields (never touched by an import)
  notes: string
  pinned: boolean
  status: SiteStatus
  goneFromGithub: boolean
  createdAt: number
  updatedAt: number
}

// Siti (SI3): a change or idea for one site, logged on /siti (the floating +
// sheet or the site's list; nothing runs on the websites). Child of `sites` (server-side on
// delete cascade). path is the page within the site, optional ('' = none).
// Owner-only synced table `site_notes` (src/lib/sitiSync.ts).
export type SiteNoteKind = 'change' | 'idea'

export interface SiteNote {
  id: string
  siteId: string
  kind: SiteNoteKind
  text: string
  path: string
  done: boolean
  createdAt: number
  updatedAt: number
}

export interface MealEntry {
  id: string
  // Local-date string 'YYYY-MM-DD' so an entry belongs to the day the user saw.
  day: string
  meal: MealKind
  text: string
  // Weighed on a scale (true) or eyeballed (false, the default): tells the AI
  // estimate how far to trust a quantity written in the text.
  weighed: boolean
  // How the owner felt, 1 (low) to 5 (great). Missing/null = not entered
  // (indifferent). Optional so rows from before the field existed still type-check.
  mood?: number | null
  // Optional nutrition (whole numbers, null = not entered). `estimated` = the
  // values came from the built-in food table, not typed by the owner.
  grams: number | null
  kcal: number | null
  proteinG: number | null
  carbsG: number | null
  fatG: number | null
  estimated: boolean
  createdAt: number
  updatedAt: number
}

// A generic todo. Cloud-syncable via the generic engine (src/lib/cloudSync.ts).
export interface Todo {
  id: string
  text: string
  done: 0 | 1
  createdAt: number
  // Last local mutation time — the engine uses it for last-writer-wins on
  // realtime/pull. Backfilled from createdAt for pre-v5 rows.
  updatedAt: number
}

// A book-writing idea: a title plus optional free-text notes.
// Cloud-syncable via the generic engine (src/lib/cloudSync.ts).
export interface BookIdea {
  id: string
  text: string
  notes: string
  createdAt: number
  updatedAt: number
}

// A board game design idea: a title plus optional free-text notes. Same
// shape as BookIdea — cloud-syncable via the generic engine.
export interface BoardgameIdea {
  id: string
  text: string
  notes: string
  createdAt: number
  updatedAt: number
}

// A saved link to read later: a URL plus an editable title and optional
// notes. Cloud-syncable via the generic engine.
export interface LinkItem {
  id: string
  url: string // absolute, always has a scheme (normalized on add)
  title: string // user-editable; defaults to the URL's hostname + path
  notes: string
  read: 0 | 1 // Dexie can't index booleans — store 0/1
  // Free-form tags. Always normalized to lowercase and deduped on write (see
  // normalizeTag/addTag in linksSync.ts), and indexed multi-entry (`*tags`) so
  // Dexie can query by a single tag. Never undefined — v9 backfills [].
  tags: string[]
  createdAt: number
  updatedAt: number
}

// A travel idea. companionIds is the list of TripCompanion ids it is shared
// with: an EMPTY array means Solo. Always an array (never undefined) and
// indexed multi-entry (`*companionIds`). Cloud-syncable via the generic engine.
export interface TripIdea {
  id: string
  title: string
  notes: string
  companionIds: string[]
  done: 0 | 1 // been there; Dexie can't index booleans
  createdAt: number
  updatedAt: number
}

// A person one can travel with. Names are unique case-insensitively
// (enforced by addCompanion/renameCompanion in tripsSync.ts).
export interface TripCompanion {
  id: string
  name: string
  emoji: string
  createdAt: number
  updatedAt: number
}

// Per-device usage stats for a dashboard project, keyed by ProjectMeta.id.
// Drives the home grid's ordering. Deliberately local-only — open counts
// are per-device, so this never syncs and has no remote table. Until v17 it
// also held `starred` and `hidden`; those moved to ProjectPref (synced).
export interface ProjectStat {
  id: string // matches ProjectMeta.id in src/lib/projects.ts
  opens: number
  lastOpenedAt: number
}

// The home grid's per-USER layout choices for one project, synced across the
// user's devices (src/lib/projectPrefsSync.ts, remote table project_prefs,
// rows scoped by user_id = auth.uid()). Keyed by ProjectMeta.id. Signed out
// it is just a local table, like every other.
export interface ProjectPref {
  id: string // matches ProjectMeta.id in src/lib/projects.ts
  starred: 0 | 1
  // Hidden from the home grid. null = unset = use DEFAULT_HIDDEN
  // (projectStats.ts), so an explicit choice is never overwritten by the
  // defaults. Tri-state on purpose; mirrored by a nullable column remotely.
  hidden: 0 | 1 | null
  // Life only (row id 'life'): where each block of the week screen sits, as
  // columns of block ids. Validated on read by sanitizeLayout
  // (projects/life/week/blockLayout.ts). null/absent = the default layout.
  layout?: string[][] | null
  // Cloud sync for this project on this account (SY1, src/lib/syncSwitch.ts):
  // true on, false device-only, null/absent = the role default (owner on,
  // guest off). Not indexed, so no Dexie version bump.
  sync?: boolean | null
  // ms, last-writer-wins. 0 = a choice that predates sync (queued by the v17
  // upgrade): the server MERGES it into its row instead of letting it win or
  // lose (project_prefs_merge in the project_prefs migration).
  updatedAt: number
}

// --- Life (owner-only weekly plan + log; spec in docs/HANDOFF-life.md) ------
// The plan is imported as JSON and validated by parseWeekJson() in
// src/projects/life/model.ts, which also normalizes it into exactly these
// shapes (every array present, absent task fields as null). Every item has a
// stable `id`; log entries link to it by id, never by text or position.

export interface LifeFocus {
  id: string
  title: string
}

export interface LifeTask {
  id: string
  title: string
  // 'YYYY-MM-DD' or a Things keyword ('today', 'evening', …); null = unset.
  when: string | null
  deadline: string | null // 'YYYY-MM-DD'
  area: string | null
  project: string | null
  // Things id of the area/project the to-do goes into, resolved on the Mac
  // by /settimana (scripts/life-things-lists.ts). Sent as `list-id`, so it
  // keeps working after the area is renamed. Absent = matched by name.
  listId?: string
  tags: string[]
  notes: string
}

export interface LifeTracker {
  id: string
  emoji: string
  label: string
  target: number | null // weekly goal, shown as n / target
  max: number | null // soft weekly ceiling (warns, never blocks)
  energy: boolean // ask energy before/after (1–5) on log
}

export type LifeQuestionType = 'number' | 'boolean' | 'text' | 'scale5' | 'duration' | 'apps'

export interface LifeQuestion {
  id: string
  label: string
  type: LifeQuestionType
  // Optional link to a tracker of the same plan: the answer is then computed
  // from the week's habit log, never typed (number → count, boolean →
  // target reached, or done at least once without a target). Only for
  // 'number' and 'boolean' questions. Absent on unlinked questions.
  tracker?: string
}

export interface LifeCheckin {
  // Stable id like every other plan item. Plans written before 2026-09-28
  // have none: validatePlan()/withCheckinIds() in model.ts derive a
  // deterministic one from date + label, so old plans keep working.
  id: string
  date: string // 'YYYY-MM-DD'
  label: string
}

/** One line of the read-only Recap card, computed outside the app and imported
 * with the plan. `minimum`: done-of-days per week; `progress`: a value over time. */
export interface LifeRecapItem {
  id: string
  kind: 'minimum' | 'progress'
  label: string
  /** progress only: the unit shown after the numbers ("rep", "kg"). */
  unit?: string
  /** minimum only: oldest to newest, `done` of `of` days (1–7). */
  weeks?: { week: string; done: number; of: number }[]
  /** minimum only: misses followed by a done within a day, this month. */
  returns?: number
  /** progress only: oldest to newest. */
  points?: { date: string; value: number }[]
  /** How close the "go up" criterion is: `met` of `of`. */
  criterion?: { text: string; met: number; of: number }
  /** Stopped on purpose (an experiment that ended), not failed. */
  closed?: boolean
}

export interface LifePlan {
  version: 1
  week: string // Monday, 'YYYY-MM-DD'
  focus: LifeFocus[]
  rules: string[]
  tasks: LifeTask[]
  trackers: LifeTracker[]
  sundayCheck: LifeQuestion[]
  checkins: LifeCheckin[]
  /** Optional read-only Recap, absent on most plans. */
  recap?: LifeRecapItem[]
  /** Optional "Playbook of the week": the one practice chosen, absent on older plans. */
  playbook?: LifePlaybook
}

export interface LifePlaybook {
  section: string // the playbook section it comes from
  practice: string // the line chosen
  plan?: string // when / how it will be used, one sentence
}

// One row per week. `id` IS the week (the engine addresses rows by id); the
// `week` field duplicates it for readability. Replaced wholesale on import.
export interface LifeWeek {
  id: string
  week: string
  plan: LifePlan
  importedAt: number
  updatedAt: number
}

// Today's focus (up to 3 lines per day, typed or pasted by hand). Its own
// table, NOT a life_entries kind: it is per day, not per week, and must stay
// out of the week summary and export. `id` is `${day}:${slot}` with slot 0-2,
// so two devices can never grow a day past 3 lines.
export interface LifeDayFocus {
  id: string
  day: string // local 'YYYY-MM-DD'
  slot: number // 0-2 focus, 3-8 urgent (Urgenze)
  title: string
  done: boolean
  // Things-style cancel: kept and struck through, restorable; absent = false.
  cancelled?: boolean
  createdAt: number
  updatedAt: number
}

// Life Engines (Life → Month): a monthly audit of seven life areas, one row per
// month and engine, id `${YYYY-MM}:${engine}` (synced owner-only via
// lifeSync.ts, remote life_engines). Pure helpers and caps:
// src/projects/life/model/engines.ts. At most one `lead` per month is enforced
// by the writer (setEngineLead), not by the schema.
export type LifeEngineKey =
  | 'physical-health'
  | 'emotions'
  | 'mind'
  | 'relationships'
  | 'career'
  | 'money'
  | 'environment'

export interface LifeEngine {
  id: string
  month: string // 'YYYY-MM'
  engine: LifeEngineKey
  score: number | null // 1-10, null = not scored
  lead: boolean
  // The iceberg: four free-text layers, up to 3 whys, one lever, a free-text
  // link to a habit/experiment by name. Never exported (counts + lever only).
  event: string
  pattern: string
  system: string
  belief: string
  whys: string[]
  lever: string
  link: string
  updatedAt: number
}

// Learning (src/projects/learning): the learner's state (synced PER USER since
// L23 — the owner and each guest have their own progress — via learningSync.ts).
// Course content is static bundle data; `id` is `${courseId}:${moduleId}:${itemId}`
// (see learning/progress.ts `itemKey`, itemId = the item's stable id in the
// course data), so one row per item, two devices answering the same item
// converge on one row, and the engine addresses rows by id alone (lifeSync.ts
// pattern, owner-only). A card row exists only while the card is known.
export interface LearningQuizAnswer {
  id: string
  courseId: string
  moduleId: string
  itemId: string
  selected: number
  correct: 0 | 1
  updatedAt: number
}

export interface LearningCard {
  id: string
  courseId: string
  moduleId: string
  itemId: string
  updatedAt: number
}

export interface LearningPractice {
  id: string
  courseId: string
  moduleId: string
  itemId: string
  done: 0 | 1
  notes: string
  updatedAt: number
}

// Learning checklist ticks of one practice item (same id as learningPractice),
// synced by learningSync.ts since v24 (per user since L23).
export interface LearningCheck {
  id: string
  courseId: string
  moduleId: string
  itemId: string
  /** Indices into the item's `checklist` that are ticked, ascending. */
  checked: number[]
  updatedAt: number
}

/** Where the learner left off in a course (one row per course, id = courseId). Synced. */
export interface LearningPosition {
  id: string
  courseId: string
  moduleId: string
  tab: 'lesson' | 'quiz' | 'cards' | 'practice'
  updatedAt: number
}

/**
 * Ripasso schedule of one item (src/projects/learning/review.ts), synced per user. Written only when the
 * learner grades the item; items never graded get a computed due date. id = `${kind}:${courseId}:${moduleId}:${itemId}`.
 */
export interface LearningReview {
  id: string
  /** 'card' = known flashcard or Vocabolario word (courseId `vocabolario`); 'quiz' = question answered wrong. */
  kind: 'card' | 'quiz'
  courseId: string
  moduleId: string
  itemId: string
  /** Index into review.ts INTERVALS. */
  step: number
  /** 'YYYY-MM-DD' (local day) the item is due again. */
  due: string
  /** 'YYYY-MM-DD' of the last grading ('' = never): counts toward the daily limit. */
  reviewedOn: string
  updatedAt: number
}

/**
 * Learning access, LOCAL ONLY (src/lib/learningAccess.ts), never synced or backed up. Two kinds of row:
 *   id 'user'              whose learning rows this device holds (the last account that synced them), so a
 *                          different account clears them instead of pushing them as its own (learningSync.ts);
 *   id `grants:<userId>`   that guest's granted course ids (learning_course_grants), cached so a guest sees
 *                          her courses offline after the first sign-in.
 */
export interface LearningAccessRow {
  id: string
  userId: string
  /** Granted course ids (grants rows only). */
  courses?: string[]
  /** ms epoch of the write. */
  at: number
}

// Learning photo diary, LOCAL ONLY (src/lib/learningLocal.ts): never synced,
// never in the outbox, not in the JSON backup (Blobs).
export interface LearningSketch {
  /** uuid */
  id: string
  courseId: string
  moduleId: string
  itemId: string
  /** JPEG, already downscaled (max 1600px long side). */
  photo: Blob
  note: string
  /** "How happy are you with it", 1-5; absent until the learner picks one. */
  selfScore?: number
  createdAt: number
}

export type LifeEntryKind =
  | 'focus'
  | 'tracker'
  | 'sunday'
  | 'sent'
  | 'checkin'
  | 'playbook'
  | 'why'
  | 'idea'
  | 'upgrade'
  | 'streak'
  | 'chore'

export type LifeAnswer = number | boolean | string | null

interface LifeEntryBase {
  // tracker: random uuid (append-only); others: `${week}:${kind}:${ref}`.
  id: string
  week: string // Monday 'YYYY-MM-DD' of the week the entry belongs to
  ref: string // the plan item's id
  day: string // local 'YYYY-MM-DD' the entry was logged on
  createdAt: number
  updatedAt: number
}

export interface LifeTrackerEntry extends LifeEntryBase {
  kind: 'tracker'
  value: { energyBefore?: number; energyAfter?: number }
}
export interface LifeFocusEntry extends LifeEntryBase {
  kind: 'focus'
  // `cancelled`: Things-style, kept in the list but out of the counts.
  value: { done: boolean; cancelled?: boolean }
}
export interface LifeSundayEntry extends LifeEntryBase {
  kind: 'sunday'
  value: { answer: LifeAnswer }
}
export interface LifeSentEntry extends LifeEntryBase {
  kind: 'sent'
  // `sends`: epoch ms of every "Send/Resend to Things" for this task. Things
  // stamps each created to-do with its creation time and never changes it,
  // so scripts/life-things-status.ts finds the batch by time even after the
  // to-do is renamed in Things. Optional: rows written before 2026-09-28
  // have none.
  value: { sent: boolean; sends?: number[] }
}

export interface LifeCheckinEntry extends LifeEntryBase {
  kind: 'checkin'
  // `note`: optional free text, trimmed, ≤ LIFE_CAPS.checkinNote chars
  // (mirrored in SQL); absent when empty.
  value: { done: boolean; note?: string }
}

// "Used it today" for the week's playbook practice. Append-only like a tracker
// +1 (random uuid, deleted on Undo); ref is always 'playbook'.
export interface LifePlaybookEntry extends LifeEntryBase {
  kind: 'playbook'
  // `note`: optional short text, trimmed, ≤ LIFE_CAPS.playbookNote chars
  // (mirrored in SQL); absent when empty.
  value: { note?: string }
}

// "Spock test": why a habit (tracker) missed its weekly target. Keyed like a
// Sunday answer (`${week}:why:${trackerId}`), edited in place, cleared by
// saving an empty reason. ref = the tracker id (stable across weeks).
export interface LifeWhyEntry extends LifeEntryBase {
  kind: 'why'
  value: { reason: string }
}

export type LifeIdeaStatus = 'open' | 'trying' | 'done' | 'dropped'

// An idea to make a habit work (the system fix to try), shown with the
// habit's history. Append-only id (random uuid), edited in place, deleted for
// real. ref = the tracker id; `week` = the week it was written in. It belongs
// to the habit, not to a week: read across weeks, never part of a week summary.
export interface LifeIdeaEntry extends LifeEntryBase {
  kind: 'idea'
  value: { text: string; status: LifeIdeaStatus }
}

export type LifeUpgradeSize = 'quick' | 'big'
export type LifeUpgradeStatus = 'open' | 'done' | 'dropped'

// An item of the Upgrade list: a small annoyance to fix. Random uuid id, edited
// in place, deleted for real; ref is always 'upgrade'. `week` = the week it was
// added in. It belongs to the list, not to a week: read across weeks, never part
// of a week summary. `doneAt` (day key) is set while status is 'done'.
export interface LifeUpgradeEntry extends LifeEntryBase {
  kind: 'upgrade'
  value: {
    text: string
    size: LifeUpgradeSize
    status: LifeUpgradeStatus
    doneAt?: string
  }
}

/** A Streaks (iOS app) habit as last read from the Mac's backup. Read-only here. */
export interface LifeStreakValue {
  name: string
  emoji?: string
  /** Last 28 days, oldest → newest, one char each: 'd' done, 'm' missed, '-' not scheduled/no entry. */
  days: string
  /** Current consecutive done days (unscheduled days don't break it). */
  streak: number
  best?: number
  /** Day key of the backup the snapshot was read from. */
  asOf: string
}

// A Streaks habit, received with the week's JSON (never edited here). Id
// `streak:${ref}`, ref = a stable slug of the habit name. Like 'upgrade' it is
// not tied to a week: `week` = the week it was first imported in. Replaced in
// place on each import that carries `streaks`; deleted when the habit leaves it.
export interface LifeStreakEntry extends LifeEntryBase {
  kind: 'streak'
  value: LifeStreakValue
}

/**
 * A household chore (Things project "Casa catia", read by the Mac). `repeat` =
 * a recurring Things to-do: `count` is how many times it was completed in all,
 * `last` the day of the latest one. `done` = done today (recurring) or
 * completed (one-off). Ticking here flips `done` and, for a recurring chore,
 * `count` too; the next Mac import sets both from Things again.
 */
export interface LifeChoreValue {
  name: string
  repeat: boolean
  done: boolean
  count: number
  last?: string
  /** Weeks the chore was done in, 12 chars oldest → newest ending on the snapshot's week: '1' done at least once, '0' not. */
  wk?: string
  /** Day key of the Mac snapshot (or of the last tick here). */
  asOf: string
  /** Day the chore was cancelled here (Things-style, for that day only: it is back tomorrow if still open). */
  cancelledOn?: string
}

// A chore. Id `chore:${ref}`, ref = a slug of the name (same as streaks). Not
// tied to a week (`week` = the week first imported); replaced in place by each
// import that carries `chores`, deleted when it leaves the snapshot.
export interface LifeChoreEntry extends LifeEntryBase {
  kind: 'chore'
  value: LifeChoreValue
}

// One row per logged thing. Keyed toggles (focus/sunday/sent/checkin) are
// never deleted, only flipped, so last-writer-wins by updatedAt resolves them.
export type LifeEntry =
  | LifeTrackerEntry
  | LifeFocusEntry
  | LifeSundayEntry
  | LifeSentEntry
  | LifeCheckinEntry
  | LifePlaybookEntry
  | LifeWhyEntry
  | LifeIdeaEntry
  | LifeUpgradeEntry
  | LifeStreakEntry
  | LifeChoreEntry

// Remote (Supabase) table name → the LOCAL row shape that travels through the
// outbox for it. The single source of truth for what the generic sync engine
// can push: `engine.upsert('todos', row)` only accepts a Todo, so a payload
// can't drift onto the wrong table. Add one line here per new synced table.
export interface OutboxMap {
  shop_items: ShopItem
  shop_areas: ShopArea
  todos: Todo
  climb_sessions: ClimbSession
  climbs: Climb
  habits: Habit
  habit_checks: HabitCheck
  book_ideas: BookIdea
  boardgame_ideas: BoardgameIdea
  links: LinkItem
  life_weeks: LifeWeek
  life_entries: LifeEntry
  life_day_focus: LifeDayFocus
  life_engines: LifeEngine
  learning_quiz: LearningQuizAnswer
  learning_cards: LearningCard
  learning_practice: LearningPractice
  learning_checks: LearningCheck
  learning_position: LearningPosition
  learning_reviews: LearningReview
  meal_entries: MealEntry
  trip_ideas: TripIdea
  trip_companions: TripCompanion
  custom_events: CustomEvent
  event_marks: EventMark
  event_prefs: EventPrefs
  project_prefs: ProjectPref
  event_interest: EventInterest
  event_interest_profile: EventInterestProfile
  money_totals: MoneyTotal
  money_budgets: MoneyBudget
  money_budget_choices: MoneyBudgetChoice
  money_goals: MoneyGoal
  money_balances: MoneyBalance
  sites: Site
  site_notes: SiteNote
}

// Remote table names the engine can push to — also the discriminator on an
// outbox entry. Derived from OutboxMap, never listed by hand.
export type OutboxTable = keyof OutboxMap

// Local rows that may travel through the outbox (any synced project's shape).
export type OutboxPayload = OutboxMap[OutboxTable]

// Queue of local mutations not yet pushed to the cloud. Written alongside
// every local write so changes made offline sync on reconnect (see cloudSync.ts).
export interface OutboxEntry {
  seq?: number
  table: OutboxTable
  op: 'upsert' | 'delete'
  rowId: string
  payload?: OutboxPayload
  ts: number
  // Push attempts the SERVER answered and refused — used to dead-letter a
  // stuck entry. Network failures (offline, no response) never count.
  tries?: number
  // 1 once the entry is a permanent dead-letter (RLS/constraint denial or
  // retry cap hit). Dead entries are never re-pushed automatically and never
  // deleted automatically: they stay as a tombstone so pull() keeps shielding
  // the local row from deletion. This is what prevents a guest sign-in from
  // wiping local-only data. Only the user's explicit Retry / Discard
  // (engine.retryDead / engine.discardDead, via SyncCard) clears them.
  dead?: 0 | 1
}

// Events (project 12). eventsCache holds the last events.json (single row
// 'latest', local-only); eventMarks the owner's saved/hidden events with a
// snapshot so saved ones outlive the file; eventPrefs the favourite categories.
// Marks and prefs sync owner-only (src/lib/eventMarksSync.ts) since v15.
export interface EventsCacheRow {
  id: 'latest'
  file: EventsFile
  fetchedAt: number
}
export interface EventMark {
  id: string
  state: 'saved' | 'going' | 'hidden'
  event: EventItem
  updatedAt: number
}
export interface EventPrefs {
  id: 'prefs'
  favouriteCategories: string[]
  // ms; 0 (or absent, on rows written before v15) = "never edited since sync
  // existed": the server MERGES such a row into its own instead of letting it
  // win or lose (see event_prefs_merge in the event_marks migration).
  updatedAt?: number
}

// The owner's 👍 (1) / 👎 (-1) on an event, keyed by the event id. Owner-only
// synced table `event_interest` (src/lib/eventInterestSync.ts). `features` is
// a snapshot taken at click time (src/projects/events/interest.ts), so the
// signal outlives events.json; rows are never pruned with the events. A 👎
// also hides the event through eventMarks; the two share their updatedAt when
// the 👎 created that hide (see eventInterestSync.ts for the undo rule).
export interface EventInterest {
  id: string
  value: InterestValue
  features: InterestFeatures
  updatedAt: number
}

// The owner's interest profile on /events, one row per feature key
// (`cat:theatre`, `city:trento`, see src/projects/events/featureKeys.ts).
// `seed` is the owner's starting guess (-1..1) that fades as signals arrive;
// `pin` overrides what was learned. A row with neither is deleted. Owner-only
// synced table `event_interest_profile` (src/lib/eventInterestProfileSync.ts).
export interface EventInterestProfile {
  id: string
  seed: number | null
  pin: InterestPin | null
  updatedAt: number
}

// An event the owner added by hand (e.g. from a climbing gym's Instagram
// post). Owner-only synced table `custom_events`; merged into the events list
// as source 'manual' by src/projects/events/custom.ts. Times follow
// events.json: ISO with the Europe/Rome offset, all-day end inclusive.
export interface CustomEvent {
  id: string // crypto.randomUUID()
  title: string
  start: string
  end: string | null
  allDay: boolean
  venue: string | null
  city: string
  url: string // http(s) or ''
  note: string // shown as description; first line = summary
  category: string // a CATEGORIES id from events/model.ts, default 'other'
  image: string | null // compressed JPEG data URL (≤ MAX_IMAGE_LENGTH chars)
  createdAt: number
  updatedAt: number
}

export const db = new Dexie('dashboard') as Dexie & {
  files: EntityTable<TransferFile, 'id'>
  shopItems: EntityTable<ShopItem, 'id'>
  shopAreas: EntityTable<ShopArea, 'id'>
  outbox: EntityTable<OutboxEntry, 'seq'>
  climbSessions: EntityTable<ClimbSession, 'id'>
  climbs: EntityTable<Climb, 'id'>
  habits: EntityTable<Habit, 'id'>
  habitChecks: EntityTable<HabitCheck, 'id'>
  todos: EntityTable<Todo, 'id'>
  bookIdeas: EntityTable<BookIdea, 'id'>
  boardgameIdeas: EntityTable<BoardgameIdea, 'id'>
  links: EntityTable<LinkItem, 'id'>
  projectStats: EntityTable<ProjectStat, 'id'>
  lifeWeeks: EntityTable<LifeWeek, 'id'>
  lifeEntries: EntityTable<LifeEntry, 'id'>
  lifeDayFocus: EntityTable<LifeDayFocus, 'id'>
  lifeEngines: EntityTable<LifeEngine, 'id'>
  learningQuiz: EntityTable<LearningQuizAnswer, 'id'>
  learningCards: EntityTable<LearningCard, 'id'>
  learningPractice: EntityTable<LearningPractice, 'id'>
  learningChecks: EntityTable<LearningCheck, 'id'>
  learningPosition: EntityTable<LearningPosition, 'id'>
  learningReviews: EntityTable<LearningReview, 'id'>
  learningSketches: EntityTable<LearningSketch, 'id'>
  eventsCache: EntityTable<EventsCacheRow, 'id'>
  eventMarks: EntityTable<EventMark, 'id'>
  eventPrefs: EntityTable<EventPrefs, 'id'>
  tripIdeas: EntityTable<TripIdea, 'id'>
  tripCompanions: EntityTable<TripCompanion, 'id'>
  customEvents: EntityTable<CustomEvent, 'id'>
  meals: EntityTable<MealEntry, 'id'>
  projectPrefs: EntityTable<ProjectPref, 'id'>
  eventInterest: EntityTable<EventInterest, 'id'>
  eventInterestProfile: EntityTable<EventInterestProfile, 'id'>
  moneyTotals: EntityTable<MoneyTotal, 'id'>
  moneyBudgets: EntityTable<MoneyBudget, 'id'>
  moneyBudgetChoices: EntityTable<MoneyBudgetChoice, 'id'>
  moneyGoals: EntityTable<MoneyGoal, 'id'>
  moneyBalances: EntityTable<MoneyBalance, 'id'>
  sites: EntityTable<Site, 'id'>
  siteNotes: EntityTable<SiteNote, 'id'>
  learningAccess: EntityTable<LearningAccessRow, 'id'>
}

/** Pure, in-place row-shape upgrades keyed by Dexie table name: the backfills
 *  the version upgrades below apply to rows written before a shape change.
 *  Each only fills a field that is missing, so it is idempotent. Shared with
 *  backup restore (backup.ts): a file exported before a change is brought to
 *  the current shape before it is merged, like the rows on a device would be. */
type RowShapeUpgrade = (row: Record<string, unknown>) => void
export const rowShapeUpgrades = {
  // v3: shop items gain an area; pre-area items go to the default one.
  shopItems: (r) => {
    if (r.areaId === undefined) r.areaId = DEFAULT_AREA_ID
  },
  // v5: todos gain updatedAt (last-writer-wins), backfilled from createdAt.
  todos: (r) => {
    if (r.updatedAt === undefined) r.updatedAt = typeof r.createdAt === 'number' ? r.createdAt : Date.now()
  },
  // v9: links gain tags (multiEntry index; undefined would break it).
  links: (r) => {
    if (r.tags === undefined) r.tags = []
  },
  // v15: the event prefs row gains updatedAt; 0 = "predates sync" (server merges).
  eventPrefs: (r) => {
    if (r.updatedAt === undefined) r.updatedAt = 0
  },
} satisfies Record<string, RowShapeUpgrade>

/** Brings one row of `table` to the current shape (in place). No-op for tables without a shape upgrade. */
export function upgradeRowShape(table: string, row: Record<string, unknown>): void {
  if (Object.hasOwn(rowShapeUpgrades, table)) rowShapeUpgrades[table as keyof typeof rowShapeUpgrades](row)
}

db.version(1).stores({
  files: 'id, name, createdAt, synced',
  shopItems: 'id, done, createdAt',
})

db.version(2).stores({
  files: 'id, name, createdAt, synced',
  shopItems: 'id, done, createdAt',
  outbox: '++seq, rowId',
})

db.version(3)
  .stores({
    files: 'id, name, createdAt, synced',
    shopItems: 'id, done, createdAt, areaId',
    shopAreas: 'id, createdAt',
    outbox: '++seq, rowId',
  })
  .upgrade(async (tx) => {
    await tx.table('shopAreas').add({
      id: DEFAULT_AREA_ID,
      name: 'Groceries',
      createdAt: Date.now(),
    })
    await tx.table('shopItems').toCollection().modify(rowShapeUpgrades.shopItems)
  })

db.version(4).stores({
  files: 'id, name, createdAt, synced',
  shopItems: 'id, done, createdAt, areaId',
  shopAreas: 'id, createdAt',
  outbox: '++seq, rowId',
  climbSessions: 'id, date',
  climbs: 'id, sessionId, date',
  habits: 'id, createdAt',
  habitChecks: 'id, habitId, day, [habitId+day]',
  todos: 'id, done, createdAt',
})

// v5: todos gain an `updatedAt` for the generic sync engine's last-writer-wins.
// Indexes are unchanged (updatedAt isn't indexed); the upgrade only backfills
// existing rows so every todo has a valid updatedAt before it can be pushed.
// This upgrade never deletes data.
db.version(5)
  .stores({
    files: 'id, name, createdAt, synced',
    shopItems: 'id, done, createdAt, areaId',
    shopAreas: 'id, createdAt',
    outbox: '++seq, rowId',
    climbSessions: 'id, date',
    climbs: 'id, sessionId, date',
    habits: 'id, createdAt',
    habitChecks: 'id, habitId, day, [habitId+day]',
    todos: 'id, done, createdAt',
  })
  .upgrade(async (tx) => {
    await tx.table('todos').toCollection().modify(rowShapeUpgrades.todos)
  })

// v6: adds bookIdeas — a brand-new empty table, so no backfill upgrade needed.
db.version(6).stores({
  files: 'id, name, createdAt, synced',
  shopItems: 'id, done, createdAt, areaId',
  shopAreas: 'id, createdAt',
  outbox: '++seq, rowId',
  climbSessions: 'id, date',
  climbs: 'id, sessionId, date',
  habits: 'id, createdAt',
  habitChecks: 'id, habitId, day, [habitId+day]',
  todos: 'id, done, createdAt',
  bookIdeas: 'id, createdAt',
})

// v7: adds boardgameIdeas — a brand-new empty table, so no backfill upgrade needed.
db.version(7).stores({
  files: 'id, name, createdAt, synced',
  shopItems: 'id, done, createdAt, areaId',
  shopAreas: 'id, createdAt',
  outbox: '++seq, rowId',
  climbSessions: 'id, date',
  climbs: 'id, sessionId, date',
  habits: 'id, createdAt',
  habitChecks: 'id, habitId, day, [habitId+day]',
  todos: 'id, done, createdAt',
  bookIdeas: 'id, createdAt',
  boardgameIdeas: 'id, createdAt',
})

// v8: adds links — a brand-new empty table, so no backfill upgrade needed.
db.version(8).stores({
  files: 'id, name, createdAt, synced',
  shopItems: 'id, done, createdAt, areaId',
  shopAreas: 'id, createdAt',
  outbox: '++seq, rowId',
  climbSessions: 'id, date',
  climbs: 'id, sessionId, date',
  habits: 'id, createdAt',
  habitChecks: 'id, habitId, day, [habitId+day]',
  todos: 'id, done, createdAt',
  bookIdeas: 'id, createdAt',
  boardgameIdeas: 'id, createdAt',
  links: 'id, read, createdAt',
})

// v9: links gain `tags: string[]`, indexed multi-entry (`*tags` — the first
// multiEntry index in this db) so `db.links.where('tags').anyOf([...])` works.
// Links already exist on devices from v8, and a row with `tags === undefined`
// would both break the multiEntry index and push `undefined` into a NOT NULL
// column, so existing rows are backfilled with []. Same shape as the v5
// todos.updatedAt backfill; this upgrade never deletes data.
db.version(9)
  .stores({
    files: 'id, name, createdAt, synced',
    shopItems: 'id, done, createdAt, areaId',
    shopAreas: 'id, createdAt',
    outbox: '++seq, rowId',
    climbSessions: 'id, date',
    climbs: 'id, sessionId, date',
    habits: 'id, createdAt',
    habitChecks: 'id, habitId, day, [habitId+day]',
    todos: 'id, done, createdAt',
    bookIdeas: 'id, createdAt',
    boardgameIdeas: 'id, createdAt',
    links: 'id, read, createdAt, *tags',
  })
  .upgrade(async (tx) => {
    await tx.table('links').toCollection().modify(rowShapeUpgrades.links)
  })

// v10: adds projectStats — a brand-new empty table, so no backfill upgrade
// needed. Deliberately local-only: never added to OutboxTable/OutboxPayload.
db.version(10).stores({
  files: 'id, name, createdAt, synced',
  shopItems: 'id, done, createdAt, areaId',
  shopAreas: 'id, createdAt',
  outbox: '++seq, rowId',
  climbSessions: 'id, date',
  climbs: 'id, sessionId, date',
  habits: 'id, createdAt',
  habitChecks: 'id, habitId, day, [habitId+day]',
  todos: 'id, done, createdAt',
  bookIdeas: 'id, createdAt',
  boardgameIdeas: 'id, createdAt',
  links: 'id, read, createdAt, *tags',
  projectStats: 'id, starred, opens',
})

// v11: adds lifeWeeks + lifeEntries — brand-new empty tables, so no backfill
// upgrade needed. lifeEntries is read per week (and per kind within a week).
db.version(11).stores({
  files: 'id, name, createdAt, synced',
  shopItems: 'id, done, createdAt, areaId',
  shopAreas: 'id, createdAt',
  outbox: '++seq, rowId',
  climbSessions: 'id, date',
  climbs: 'id, sessionId, date',
  habits: 'id, createdAt',
  habitChecks: 'id, habitId, day, [habitId+day]',
  todos: 'id, done, createdAt',
  bookIdeas: 'id, createdAt',
  boardgameIdeas: 'id, createdAt',
  links: 'id, read, createdAt, *tags',
  projectStats: 'id, starred, opens',
  lifeWeeks: 'id, importedAt',
  lifeEntries: 'id, week, [week+kind]',
})

// v12: events (project 12) — brand-new empty tables, no upgrade needed.
db.version(12).stores({
  files: 'id, name, createdAt, synced',
  shopItems: 'id, done, createdAt, areaId',
  shopAreas: 'id, createdAt',
  outbox: '++seq, rowId',
  climbSessions: 'id, date',
  climbs: 'id, sessionId, date',
  habits: 'id, createdAt',
  habitChecks: 'id, habitId, day, [habitId+day]',
  todos: 'id, done, createdAt',
  bookIdeas: 'id, createdAt',
  boardgameIdeas: 'id, createdAt',
  links: 'id, read, createdAt, *tags',
  projectStats: 'id, starred, opens',
  lifeWeeks: 'id, importedAt',
  lifeEntries: 'id, week, [week+kind]',
  eventsCache: 'id',
  eventMarks: 'id, state, updatedAt',
  eventPrefs: 'id',
})

// v13: trips (travel ideas + companions) — two brand-new empty tables, so no
// upgrade callback is needed. `*companionIds` is a multiEntry index.
db.version(13).stores({
  files: 'id, name, createdAt, synced',
  shopItems: 'id, done, createdAt, areaId',
  shopAreas: 'id, createdAt',
  outbox: '++seq, rowId',
  climbSessions: 'id, date',
  climbs: 'id, sessionId, date',
  habits: 'id, createdAt',
  habitChecks: 'id, habitId, day, [habitId+day]',
  todos: 'id, done, createdAt',
  bookIdeas: 'id, createdAt',
  boardgameIdeas: 'id, createdAt',
  links: 'id, read, createdAt, *tags',
  projectStats: 'id, starred, opens',
  lifeWeeks: 'id, importedAt',
  lifeEntries: 'id, week, [week+kind]',
  eventsCache: 'id',
  eventMarks: 'id, state, updatedAt',
  eventPrefs: 'id',
  tripIdeas: 'id, done, createdAt, *companionIds',
  tripCompanions: 'id, createdAt',
})

// v14: events — customEvents (hand-added events, owner-only sync). A brand-new
// empty table, so no upgrade callback is needed.
db.version(14).stores({
  files: 'id, name, createdAt, synced',
  shopItems: 'id, done, createdAt, areaId',
  shopAreas: 'id, createdAt',
  outbox: '++seq, rowId',
  climbSessions: 'id, date',
  climbs: 'id, sessionId, date',
  habits: 'id, createdAt',
  habitChecks: 'id, habitId, day, [habitId+day]',
  todos: 'id, done, createdAt',
  bookIdeas: 'id, createdAt',
  boardgameIdeas: 'id, createdAt',
  links: 'id, read, createdAt, *tags',
  projectStats: 'id, starred, opens',
  lifeWeeks: 'id, importedAt',
  lifeEntries: 'id, week, [week+kind]',
  eventsCache: 'id',
  eventMarks: 'id, state, updatedAt',
  eventPrefs: 'id',
  tripIdeas: 'id, done, createdAt, *companionIds',
  tripCompanions: 'id, createdAt',
  customEvents: 'id, start, updatedAt',
})

// v15: eventMarks + eventPrefs start syncing (owner-only, eventMarksSync.ts).
// Same stores; the upgrade queues every mark and the prefs row that already
// exist on this device into the outbox, ONCE. Without it the first signed-in
// pull would treat them as deleted remotely (the engine's pull is source of
// truth for rows with no outbox entry). Queued, they are pushed first and the
// server merges: marks are a union by id with newer updated_at winning (the
// ignore_stale_update trigger), prefs a union of the favourite lists
// (updatedAt 0, see EventPrefs). On a device that never signs in as the owner
// the entries just stay queued or dead-lettered, and the local rows stay.
db.version(15)
  .stores({
    files: 'id, name, createdAt, synced',
    shopItems: 'id, done, createdAt, areaId',
    shopAreas: 'id, createdAt',
    outbox: '++seq, rowId',
    climbSessions: 'id, date',
    climbs: 'id, sessionId, date',
    habits: 'id, createdAt',
    habitChecks: 'id, habitId, day, [habitId+day]',
    todos: 'id, done, createdAt',
    bookIdeas: 'id, createdAt',
    boardgameIdeas: 'id, createdAt',
    links: 'id, read, createdAt, *tags',
    projectStats: 'id, starred, opens',
    lifeWeeks: 'id, importedAt',
    lifeEntries: 'id, week, [week+kind]',
    eventsCache: 'id',
    eventMarks: 'id, state, updatedAt',
    eventPrefs: 'id',
    tripIdeas: 'id, done, createdAt, *companionIds',
    tripCompanions: 'id, createdAt',
    customEvents: 'id, start, updatedAt',
  })
  .upgrade(async (tx) => {
    const ts = Date.now()
    const marks = (await tx.table('eventMarks').toArray()) as EventMark[]
    const entries: OutboxEntry[] = marks.map((m) => ({
      table: 'event_marks',
      op: 'upsert',
      rowId: m.id,
      payload: m,
      ts,
    }))
    const prefs = (await tx.table('eventPrefs').get('prefs')) as EventPrefs | undefined
    if (prefs) {
      const row: EventPrefs = { ...prefs }
      rowShapeUpgrades.eventPrefs(row as unknown as Record<string, unknown>)
      await tx.table('eventPrefs').put(row)
      entries.push({
        table: 'event_prefs',
        op: 'upsert',
        rowId: row.id,
        payload: row,
        ts,
      })
    }
    if (entries.length > 0) await tx.table('outbox').bulkAdd(entries)
  })

// v16: meal diary (synced owner-only since, via mealDiarySync.ts; no schema
// change was needed for that). New table only; nothing is migrated or removed.
db.version(16).stores({
  files: 'id, name, createdAt, synced',
  shopItems: 'id, done, createdAt, areaId',
  shopAreas: 'id, createdAt',
  outbox: '++seq, rowId',
  climbSessions: 'id, date',
  climbs: 'id, sessionId, date',
  habits: 'id, createdAt',
  habitChecks: 'id, habitId, day, [habitId+day]',
  todos: 'id, done, createdAt',
  bookIdeas: 'id, createdAt',
  boardgameIdeas: 'id, createdAt',
  links: 'id, read, createdAt, *tags',
  projectStats: 'id, starred, opens',
  lifeWeeks: 'id, importedAt',
  lifeEntries: 'id, week, [week+kind]',
  eventsCache: 'id',
  eventMarks: 'id, state, updatedAt',
  eventPrefs: 'id',
  tripIdeas: 'id, done, createdAt, *companionIds',
  tripCompanions: 'id, createdAt',
  customEvents: 'id, start, updatedAt',
  meals: 'id, day, createdAt',
})

// v17: the home grid's `starred` and `hidden` leave projectStats (local-only,
// per device) for the new projectPrefs table, which syncs per user
// (projectPrefsSync.ts). projectStats keeps opens/lastOpenedAt and drops its
// `starred` index. The upgrade moves every explicit choice (starred = 1, or
// hidden set either way) into projectPrefs with updatedAt 0 and queues it in
// the outbox ONCE, so the first signed-in pull can't treat it as deleted
// remotely; the server merges updatedAt-0 rows (a star survives, a hidden
// choice fills an unset one) instead of overwriting. starred = 0 with hidden
// unset is no choice at all and is not copied. Nothing else is touched.
db.version(17)
  .stores({
    files: 'id, name, createdAt, synced',
    shopItems: 'id, done, createdAt, areaId',
    shopAreas: 'id, createdAt',
    outbox: '++seq, rowId',
    climbSessions: 'id, date',
    climbs: 'id, sessionId, date',
    habits: 'id, createdAt',
    habitChecks: 'id, habitId, day, [habitId+day]',
    todos: 'id, done, createdAt',
    bookIdeas: 'id, createdAt',
    boardgameIdeas: 'id, createdAt',
    links: 'id, read, createdAt, *tags',
    projectStats: 'id, opens',
    lifeWeeks: 'id, importedAt',
    lifeEntries: 'id, week, [week+kind]',
    eventsCache: 'id',
    eventMarks: 'id, state, updatedAt',
    eventPrefs: 'id',
    tripIdeas: 'id, done, createdAt, *companionIds',
    tripCompanions: 'id, createdAt',
    customEvents: 'id, start, updatedAt',
    meals: 'id, day, createdAt',
    projectPrefs: 'id',
  })
  .upgrade(async (tx) => {
    type LegacyStat = ProjectStat & { starred?: 0 | 1; hidden?: 0 | 1 }
    const stats = (await tx.table('projectStats').toArray()) as LegacyStat[]
    const prefs: ProjectPref[] = []
    for (const s of stats) {
      const starred = s.starred === 1 ? 1 : 0
      const hidden = s.hidden === 0 || s.hidden === 1 ? s.hidden : null
      if (starred === 1 || hidden !== null) prefs.push({ id: s.id, starred, hidden, updatedAt: 0 })
    }
    if (prefs.length > 0) {
      await tx.table('projectPrefs').bulkPut(prefs)
      const ts = Date.now()
      const entries: OutboxEntry[] = prefs.map((p) => ({
        table: 'project_prefs',
        op: 'upsert',
        rowId: p.id,
        payload: p,
        ts,
      }))
      await tx.table('outbox').bulkAdd(entries)
    }
    // Only after the copy: projectStats is opens/lastOpenedAt from here on.
    await tx
      .table('projectStats')
      .toCollection()
      .modify((s: LegacyStat) => {
        delete s.starred
        delete s.hidden
      })
  })

// v18: eventInterest, the owner's 👍 / 👎 on events (eventInterestSync.ts).
// A brand-new empty table: no upgrade callback, nothing else changes.
db.version(18).stores({
  files: 'id, name, createdAt, synced',
  shopItems: 'id, done, createdAt, areaId',
  shopAreas: 'id, createdAt',
  outbox: '++seq, rowId',
  climbSessions: 'id, date',
  climbs: 'id, sessionId, date',
  habits: 'id, createdAt',
  habitChecks: 'id, habitId, day, [habitId+day]',
  todos: 'id, done, createdAt',
  bookIdeas: 'id, createdAt',
  boardgameIdeas: 'id, createdAt',
  links: 'id, read, createdAt, *tags',
  projectStats: 'id, opens',
  lifeWeeks: 'id, importedAt',
  lifeEntries: 'id, week, [week+kind]',
  eventsCache: 'id',
  eventMarks: 'id, state, updatedAt',
  eventPrefs: 'id',
  tripIdeas: 'id, done, createdAt, *companionIds',
  tripCompanions: 'id, createdAt',
  customEvents: 'id, start, updatedAt',
  meals: 'id, day, createdAt',
  projectPrefs: 'id',
  eventInterest: 'id, value',
})

// v19: eventInterestProfile, the owner's interest seed and pins
// (eventInterestProfileSync.ts). A brand-new empty table: no upgrade callback.
db.version(19).stores({
  files: 'id, name, createdAt, synced',
  shopItems: 'id, done, createdAt, areaId',
  shopAreas: 'id, createdAt',
  outbox: '++seq, rowId',
  climbSessions: 'id, date',
  climbs: 'id, sessionId, date',
  habits: 'id, createdAt',
  habitChecks: 'id, habitId, day, [habitId+day]',
  todos: 'id, done, createdAt',
  bookIdeas: 'id, createdAt',
  boardgameIdeas: 'id, createdAt',
  links: 'id, read, createdAt, *tags',
  projectStats: 'id, opens',
  lifeWeeks: 'id, importedAt',
  lifeEntries: 'id, week, [week+kind]',
  eventsCache: 'id',
  eventMarks: 'id, state, updatedAt',
  eventPrefs: 'id',
  tripIdeas: 'id, done, createdAt, *companionIds',
  tripCompanions: 'id, createdAt',
  customEvents: 'id, start, updatedAt',
  meals: 'id, day, createdAt',
  projectPrefs: 'id',
  eventInterest: 'id, value',
  eventInterestProfile: 'id',
})

// v20: lifeDayFocus, today's focus lines (lifeSync.ts). A brand-new empty
// table: no upgrade callback.
db.version(20).stores({
  files: 'id, name, createdAt, synced',
  shopItems: 'id, done, createdAt, areaId',
  shopAreas: 'id, createdAt',
  outbox: '++seq, rowId',
  climbSessions: 'id, date',
  climbs: 'id, sessionId, date',
  habits: 'id, createdAt',
  habitChecks: 'id, habitId, day, [habitId+day]',
  todos: 'id, done, createdAt',
  bookIdeas: 'id, createdAt',
  boardgameIdeas: 'id, createdAt',
  links: 'id, read, createdAt, *tags',
  projectStats: 'id, opens',
  lifeWeeks: 'id, importedAt',
  lifeEntries: 'id, week, [week+kind]',
  eventsCache: 'id',
  eventMarks: 'id, state, updatedAt',
  eventPrefs: 'id',
  tripIdeas: 'id, done, createdAt, *companionIds',
  tripCompanions: 'id, createdAt',
  customEvents: 'id, start, updatedAt',
  meals: 'id, day, createdAt',
  projectPrefs: 'id',
  eventInterest: 'id, value',
  eventInterestProfile: 'id',
  lifeDayFocus: 'id, day',
})

// v21: learning progress (src/projects/learning, synced owner-only by
// learningSync.ts). Brand-new empty
// tables: no upgrade callback.
db.version(21).stores({
  files: 'id, name, createdAt, synced',
  shopItems: 'id, done, createdAt, areaId',
  shopAreas: 'id, createdAt',
  outbox: '++seq, rowId',
  climbSessions: 'id, date',
  climbs: 'id, sessionId, date',
  habits: 'id, createdAt',
  habitChecks: 'id, habitId, day, [habitId+day]',
  todos: 'id, done, createdAt',
  bookIdeas: 'id, createdAt',
  boardgameIdeas: 'id, createdAt',
  links: 'id, read, createdAt, *tags',
  projectStats: 'id, opens',
  lifeWeeks: 'id, importedAt',
  lifeEntries: 'id, week, [week+kind]',
  eventsCache: 'id',
  eventMarks: 'id, state, updatedAt',
  eventPrefs: 'id',
  tripIdeas: 'id, done, createdAt, *companionIds',
  tripCompanions: 'id, createdAt',
  customEvents: 'id, start, updatedAt',
  meals: 'id, day, createdAt',
  projectPrefs: 'id',
  eventInterest: 'id, value',
  eventInterestProfile: 'id',
  lifeDayFocus: 'id, day',
  learningQuiz: 'id, courseId, [courseId+moduleId]',
  learningCards: 'id, courseId, [courseId+moduleId]',
  learningPractice: 'id, courseId, [courseId+moduleId]',
})

// v22: lifeEngines, the monthly Life Engines audit (lifeSync.ts). A brand-new
// empty table: no upgrade callback.
db.version(22).stores({
  files: 'id, name, createdAt, synced',
  shopItems: 'id, done, createdAt, areaId',
  shopAreas: 'id, createdAt',
  outbox: '++seq, rowId',
  climbSessions: 'id, date',
  climbs: 'id, sessionId, date',
  habits: 'id, createdAt',
  habitChecks: 'id, habitId, day, [habitId+day]',
  todos: 'id, done, createdAt',
  bookIdeas: 'id, createdAt',
  boardgameIdeas: 'id, createdAt',
  links: 'id, read, createdAt, *tags',
  projectStats: 'id, opens',
  lifeWeeks: 'id, importedAt',
  lifeEntries: 'id, week, [week+kind]',
  eventsCache: 'id',
  eventMarks: 'id, state, updatedAt',
  eventPrefs: 'id',
  tripIdeas: 'id, done, createdAt, *companionIds',
  tripCompanions: 'id, createdAt',
  customEvents: 'id, start, updatedAt',
  meals: 'id, day, createdAt',
  projectPrefs: 'id',
  eventInterest: 'id, value',
  eventInterestProfile: 'id',
  lifeDayFocus: 'id, day',
  learningQuiz: 'id, courseId, [courseId+moduleId]',
  learningCards: 'id, courseId, [courseId+moduleId]',
  learningPractice: 'id, courseId, [courseId+moduleId]',
  lifeEngines: 'id, month',
})

// v23: learningChecks + learningSketches, local-only Learning state
// (learningLocal.ts: checklist ticks and the photo diary). Brand-new empty
// tables: no upgrade callback, nothing queued.
db.version(23).stores({
  files: 'id, name, createdAt, synced',
  shopItems: 'id, done, createdAt, areaId',
  shopAreas: 'id, createdAt',
  outbox: '++seq, rowId',
  climbSessions: 'id, date',
  climbs: 'id, sessionId, date',
  habits: 'id, createdAt',
  habitChecks: 'id, habitId, day, [habitId+day]',
  todos: 'id, done, createdAt',
  bookIdeas: 'id, createdAt',
  boardgameIdeas: 'id, createdAt',
  links: 'id, read, createdAt, *tags',
  projectStats: 'id, opens',
  lifeWeeks: 'id, importedAt',
  lifeEntries: 'id, week, [week+kind]',
  eventsCache: 'id',
  eventMarks: 'id, state, updatedAt',
  eventPrefs: 'id',
  tripIdeas: 'id, done, createdAt, *companionIds',
  tripCompanions: 'id, createdAt',
  customEvents: 'id, start, updatedAt',
  meals: 'id, day, createdAt',
  projectPrefs: 'id',
  eventInterest: 'id, value',
  eventInterestProfile: 'id',
  lifeDayFocus: 'id, day',
  learningQuiz: 'id, courseId, [courseId+moduleId]',
  learningCards: 'id, courseId, [courseId+moduleId]',
  learningPractice: 'id, courseId, [courseId+moduleId]',
  lifeEngines: 'id, month',
  learningChecks: 'id, courseId, [courseId+moduleId]',
  learningSketches: 'id, courseId, [courseId+moduleId+itemId], createdAt',
})

// v24: learningChecks becomes synced (owner-only, learningSync.ts) and
// learningPosition (where the learner left off) is new. Ticks already on this
// device are queued once so the first pull does not delete them as "not on the
// server".
db.version(24)
  .stores({
    files: 'id, name, createdAt, synced',
    shopItems: 'id, done, createdAt, areaId',
    shopAreas: 'id, createdAt',
    outbox: '++seq, rowId',
    climbSessions: 'id, date',
    climbs: 'id, sessionId, date',
    habits: 'id, createdAt',
    habitChecks: 'id, habitId, day, [habitId+day]',
    todos: 'id, done, createdAt',
    bookIdeas: 'id, createdAt',
    boardgameIdeas: 'id, createdAt',
    links: 'id, read, createdAt, *tags',
    projectStats: 'id, opens',
    lifeWeeks: 'id, importedAt',
    lifeEntries: 'id, week, [week+kind]',
    eventsCache: 'id',
    eventMarks: 'id, state, updatedAt',
    eventPrefs: 'id',
    tripIdeas: 'id, done, createdAt, *companionIds',
    tripCompanions: 'id, createdAt',
    customEvents: 'id, start, updatedAt',
    meals: 'id, day, createdAt',
    projectPrefs: 'id',
    eventInterest: 'id, value',
    eventInterestProfile: 'id',
    lifeDayFocus: 'id, day',
    learningQuiz: 'id, courseId, [courseId+moduleId]',
    learningCards: 'id, courseId, [courseId+moduleId]',
    learningPractice: 'id, courseId, [courseId+moduleId]',
    lifeEngines: 'id, month',
    learningChecks: 'id, courseId, [courseId+moduleId]',
    learningSketches: 'id, courseId, [courseId+moduleId+itemId], createdAt',
    learningPosition: 'id',
  })
  .upgrade(async (tx) => {
    const ts = Date.now()
    const checks = (await tx.table('learningChecks').toArray()) as LearningCheck[]
    await tx
      .table('outbox')
      .bulkAdd(
        checks.map((c): OutboxEntry => ({ table: 'learning_checks', op: 'upsert', rowId: c.id, payload: c, ts })),
      )
  })

// v25: learningReviews, the Ripasso schedule (synced owner-only by learningSync.ts). Brand-new and empty: rows are
// written only on grading, so there is nothing to queue.
db.version(25).stores({
  files: 'id, name, createdAt, synced',
  shopItems: 'id, done, createdAt, areaId',
  shopAreas: 'id, createdAt',
  outbox: '++seq, rowId',
  climbSessions: 'id, date',
  climbs: 'id, sessionId, date',
  habits: 'id, createdAt',
  habitChecks: 'id, habitId, day, [habitId+day]',
  todos: 'id, done, createdAt',
  bookIdeas: 'id, createdAt',
  boardgameIdeas: 'id, createdAt',
  links: 'id, read, createdAt, *tags',
  projectStats: 'id, opens',
  lifeWeeks: 'id, importedAt',
  lifeEntries: 'id, week, [week+kind]',
  eventsCache: 'id',
  eventMarks: 'id, state, updatedAt',
  eventPrefs: 'id',
  tripIdeas: 'id, done, createdAt, *companionIds',
  tripCompanions: 'id, createdAt',
  customEvents: 'id, start, updatedAt',
  meals: 'id, day, createdAt',
  projectPrefs: 'id',
  eventInterest: 'id, value',
  eventInterestProfile: 'id',
  lifeDayFocus: 'id, day',
  learningQuiz: 'id, courseId, [courseId+moduleId]',
  learningCards: 'id, courseId, [courseId+moduleId]',
  learningPractice: 'id, courseId, [courseId+moduleId]',
  lifeEngines: 'id, month',
  learningChecks: 'id, courseId, [courseId+moduleId]',
  learningSketches: 'id, courseId, [courseId+moduleId+itemId], createdAt',
  learningPosition: 'id',
  learningReviews: 'id, courseId',
})

// v26: moneyTotals, the Soldi page's monthly totals per category (synced owner-only by moneySync.ts). Brand-new
// and empty: rows arrive only through the import link.
db.version(26).stores({
  files: 'id, name, createdAt, synced',
  shopItems: 'id, done, createdAt, areaId',
  shopAreas: 'id, createdAt',
  outbox: '++seq, rowId',
  climbSessions: 'id, date',
  climbs: 'id, sessionId, date',
  habits: 'id, createdAt',
  habitChecks: 'id, habitId, day, [habitId+day]',
  todos: 'id, done, createdAt',
  bookIdeas: 'id, createdAt',
  boardgameIdeas: 'id, createdAt',
  links: 'id, read, createdAt, *tags',
  projectStats: 'id, opens',
  lifeWeeks: 'id, importedAt',
  lifeEntries: 'id, week, [week+kind]',
  eventsCache: 'id',
  eventMarks: 'id, state, updatedAt',
  eventPrefs: 'id',
  tripIdeas: 'id, done, createdAt, *companionIds',
  tripCompanions: 'id, createdAt',
  customEvents: 'id, start, updatedAt',
  meals: 'id, day, createdAt',
  projectPrefs: 'id',
  eventInterest: 'id, value',
  eventInterestProfile: 'id',
  lifeDayFocus: 'id, day',
  learningQuiz: 'id, courseId, [courseId+moduleId]',
  learningCards: 'id, courseId, [courseId+moduleId]',
  learningPractice: 'id, courseId, [courseId+moduleId]',
  lifeEngines: 'id, month',
  learningChecks: 'id, courseId, [courseId+moduleId]',
  learningSketches: 'id, courseId, [courseId+moduleId+itemId], createdAt',
  learningPosition: 'id',
  learningReviews: 'id, courseId',
  moneyTotals: 'id, month',
})

// v27: moneyBudgets + moneyBudgetChoices, Soldi budgets set from the dashboard and the per-month pick when
// they disagree with GreenBooks (synced owner-only by moneySync.ts). Brand-new and empty.
db.version(27).stores({
  files: 'id, name, createdAt, synced',
  shopItems: 'id, done, createdAt, areaId',
  shopAreas: 'id, createdAt',
  outbox: '++seq, rowId',
  climbSessions: 'id, date',
  climbs: 'id, sessionId, date',
  habits: 'id, createdAt',
  habitChecks: 'id, habitId, day, [habitId+day]',
  todos: 'id, done, createdAt',
  bookIdeas: 'id, createdAt',
  boardgameIdeas: 'id, createdAt',
  links: 'id, read, createdAt, *tags',
  projectStats: 'id, opens',
  lifeWeeks: 'id, importedAt',
  lifeEntries: 'id, week, [week+kind]',
  eventsCache: 'id',
  eventMarks: 'id, state, updatedAt',
  eventPrefs: 'id',
  tripIdeas: 'id, done, createdAt, *companionIds',
  tripCompanions: 'id, createdAt',
  customEvents: 'id, start, updatedAt',
  meals: 'id, day, createdAt',
  projectPrefs: 'id',
  eventInterest: 'id, value',
  eventInterestProfile: 'id',
  lifeDayFocus: 'id, day',
  learningQuiz: 'id, courseId, [courseId+moduleId]',
  learningCards: 'id, courseId, [courseId+moduleId]',
  learningPractice: 'id, courseId, [courseId+moduleId]',
  lifeEngines: 'id, month',
  learningChecks: 'id, courseId, [courseId+moduleId]',
  learningSketches: 'id, courseId, [courseId+moduleId+itemId], createdAt',
  learningPosition: 'id',
  learningReviews: 'id, courseId',
  moneyTotals: 'id, month',
  moneyBudgets: 'id, category',
  moneyBudgetChoices: 'id, month',
})

// v28: moneyGoals, the Soldi yearly savings goal as a rate of income (synced owner-only by moneySync.ts).
// Brand-new and empty.
db.version(28).stores({
  files: 'id, name, createdAt, synced',
  shopItems: 'id, done, createdAt, areaId',
  shopAreas: 'id, createdAt',
  outbox: '++seq, rowId',
  climbSessions: 'id, date',
  climbs: 'id, sessionId, date',
  habits: 'id, createdAt',
  habitChecks: 'id, habitId, day, [habitId+day]',
  todos: 'id, done, createdAt',
  bookIdeas: 'id, createdAt',
  boardgameIdeas: 'id, createdAt',
  links: 'id, read, createdAt, *tags',
  projectStats: 'id, opens',
  lifeWeeks: 'id, importedAt',
  lifeEntries: 'id, week, [week+kind]',
  eventsCache: 'id',
  eventMarks: 'id, state, updatedAt',
  eventPrefs: 'id',
  tripIdeas: 'id, done, createdAt, *companionIds',
  tripCompanions: 'id, createdAt',
  customEvents: 'id, start, updatedAt',
  meals: 'id, day, createdAt',
  projectPrefs: 'id',
  eventInterest: 'id, value',
  eventInterestProfile: 'id',
  lifeDayFocus: 'id, day',
  learningQuiz: 'id, courseId, [courseId+moduleId]',
  learningCards: 'id, courseId, [courseId+moduleId]',
  learningPractice: 'id, courseId, [courseId+moduleId]',
  lifeEngines: 'id, month',
  learningChecks: 'id, courseId, [courseId+moduleId]',
  learningSketches: 'id, courseId, [courseId+moduleId+itemId], createdAt',
  learningPosition: 'id',
  learningReviews: 'id, courseId',
  moneyTotals: 'id, month',
  moneyBudgets: 'id, category',
  moneyBudgetChoices: 'id, month',
  moneyGoals: 'id',
})

// v29: moneyBalances, the Soldi month-end balances per GreenBooks account (MO17, synced owner-only by
// moneySync.ts). Brand-new and empty.
db.version(29).stores({
  files: 'id, name, createdAt, synced',
  shopItems: 'id, done, createdAt, areaId',
  shopAreas: 'id, createdAt',
  outbox: '++seq, rowId',
  climbSessions: 'id, date',
  climbs: 'id, sessionId, date',
  habits: 'id, createdAt',
  habitChecks: 'id, habitId, day, [habitId+day]',
  todos: 'id, done, createdAt',
  bookIdeas: 'id, createdAt',
  boardgameIdeas: 'id, createdAt',
  links: 'id, read, createdAt, *tags',
  projectStats: 'id, opens',
  lifeWeeks: 'id, importedAt',
  lifeEntries: 'id, week, [week+kind]',
  eventsCache: 'id',
  eventMarks: 'id, state, updatedAt',
  eventPrefs: 'id',
  tripIdeas: 'id, done, createdAt, *companionIds',
  tripCompanions: 'id, createdAt',
  customEvents: 'id, start, updatedAt',
  meals: 'id, day, createdAt',
  projectPrefs: 'id',
  eventInterest: 'id, value',
  eventInterestProfile: 'id',
  lifeDayFocus: 'id, day',
  learningQuiz: 'id, courseId, [courseId+moduleId]',
  learningCards: 'id, courseId, [courseId+moduleId]',
  learningPractice: 'id, courseId, [courseId+moduleId]',
  lifeEngines: 'id, month',
  learningChecks: 'id, courseId, [courseId+moduleId]',
  learningSketches: 'id, courseId, [courseId+moduleId+itemId], createdAt',
  learningPosition: 'id',
  learningReviews: 'id, courseId',
  moneyTotals: 'id, month',
  moneyBudgets: 'id, category',
  moneyBudgetChoices: 'id, month',
  moneyGoals: 'id',
  moneyBalances: 'id, month',
})

// v30: sites, the Siti list of published websites (SI1, synced owner-only by sitiSync.ts).
// Brand-new and empty.
db.version(30).stores({
  files: 'id, name, createdAt, synced',
  shopItems: 'id, done, createdAt, areaId',
  shopAreas: 'id, createdAt',
  outbox: '++seq, rowId',
  climbSessions: 'id, date',
  climbs: 'id, sessionId, date',
  habits: 'id, createdAt',
  habitChecks: 'id, habitId, day, [habitId+day]',
  todos: 'id, done, createdAt',
  bookIdeas: 'id, createdAt',
  boardgameIdeas: 'id, createdAt',
  links: 'id, read, createdAt, *tags',
  projectStats: 'id, opens',
  lifeWeeks: 'id, importedAt',
  lifeEntries: 'id, week, [week+kind]',
  eventsCache: 'id',
  eventMarks: 'id, state, updatedAt',
  eventPrefs: 'id',
  tripIdeas: 'id, done, createdAt, *companionIds',
  tripCompanions: 'id, createdAt',
  customEvents: 'id, start, updatedAt',
  meals: 'id, day, createdAt',
  projectPrefs: 'id',
  eventInterest: 'id, value',
  eventInterestProfile: 'id',
  lifeDayFocus: 'id, day',
  learningQuiz: 'id, courseId, [courseId+moduleId]',
  learningCards: 'id, courseId, [courseId+moduleId]',
  learningPractice: 'id, courseId, [courseId+moduleId]',
  lifeEngines: 'id, month',
  learningChecks: 'id, courseId, [courseId+moduleId]',
  learningSketches: 'id, courseId, [courseId+moduleId+itemId], createdAt',
  learningPosition: 'id',
  learningReviews: 'id, courseId',
  moneyTotals: 'id, month',
  moneyBudgets: 'id, category',
  moneyBudgetChoices: 'id, month',
  moneyGoals: 'id',
  moneyBalances: 'id, month',
  sites: 'id, repo',
})

// v31: siteNotes, the Siti changes/ideas per site (SI3, synced owner-only by sitiSync.ts).
// Brand-new and empty.
db.version(31).stores({
  files: 'id, name, createdAt, synced',
  shopItems: 'id, done, createdAt, areaId',
  shopAreas: 'id, createdAt',
  outbox: '++seq, rowId',
  climbSessions: 'id, date',
  climbs: 'id, sessionId, date',
  habits: 'id, createdAt',
  habitChecks: 'id, habitId, day, [habitId+day]',
  todos: 'id, done, createdAt',
  bookIdeas: 'id, createdAt',
  boardgameIdeas: 'id, createdAt',
  links: 'id, read, createdAt, *tags',
  projectStats: 'id, opens',
  lifeWeeks: 'id, importedAt',
  lifeEntries: 'id, week, [week+kind]',
  eventsCache: 'id',
  eventMarks: 'id, state, updatedAt',
  eventPrefs: 'id',
  tripIdeas: 'id, done, createdAt, *companionIds',
  tripCompanions: 'id, createdAt',
  customEvents: 'id, start, updatedAt',
  meals: 'id, day, createdAt',
  projectPrefs: 'id',
  eventInterest: 'id, value',
  eventInterestProfile: 'id',
  lifeDayFocus: 'id, day',
  learningQuiz: 'id, courseId, [courseId+moduleId]',
  learningCards: 'id, courseId, [courseId+moduleId]',
  learningPractice: 'id, courseId, [courseId+moduleId]',
  lifeEngines: 'id, month',
  learningChecks: 'id, courseId, [courseId+moduleId]',
  learningSketches: 'id, courseId, [courseId+moduleId+itemId], createdAt',
  learningPosition: 'id',
  learningReviews: 'id, courseId',
  moneyTotals: 'id, month',
  moneyBudgets: 'id, category',
  moneyBudgetChoices: 'id, month',
  moneyGoals: 'id',
  moneyBalances: 'id, month',
  sites: 'id, repo',
  siteNotes: 'id, siteId, createdAt',
})

// v32: learningAccess (L23), local-only: which account the learning rows belong to and a guest's cached course
// grants. Brand-new and empty; the first signed-in sync adopts the rows already here.
db.version(32).stores({
  files: 'id, name, createdAt, synced',
  shopItems: 'id, done, createdAt, areaId',
  shopAreas: 'id, createdAt',
  outbox: '++seq, rowId',
  climbSessions: 'id, date',
  climbs: 'id, sessionId, date',
  habits: 'id, createdAt',
  habitChecks: 'id, habitId, day, [habitId+day]',
  todos: 'id, done, createdAt',
  bookIdeas: 'id, createdAt',
  boardgameIdeas: 'id, createdAt',
  links: 'id, read, createdAt, *tags',
  projectStats: 'id, opens',
  lifeWeeks: 'id, importedAt',
  lifeEntries: 'id, week, [week+kind]',
  eventsCache: 'id',
  eventMarks: 'id, state, updatedAt',
  eventPrefs: 'id',
  tripIdeas: 'id, done, createdAt, *companionIds',
  tripCompanions: 'id, createdAt',
  customEvents: 'id, start, updatedAt',
  meals: 'id, day, createdAt',
  projectPrefs: 'id',
  eventInterest: 'id, value',
  eventInterestProfile: 'id',
  lifeDayFocus: 'id, day',
  learningQuiz: 'id, courseId, [courseId+moduleId]',
  learningCards: 'id, courseId, [courseId+moduleId]',
  learningPractice: 'id, courseId, [courseId+moduleId]',
  lifeEngines: 'id, month',
  learningChecks: 'id, courseId, [courseId+moduleId]',
  learningSketches: 'id, courseId, [courseId+moduleId+itemId], createdAt',
  learningPosition: 'id',
  learningReviews: 'id, courseId',
  moneyTotals: 'id, month',
  moneyBudgets: 'id, category',
  moneyBudgetChoices: 'id, month',
  moneyGoals: 'id',
  moneyBalances: 'id, month',
  sites: 'id, repo',
  siteNotes: 'id, siteId, createdAt',
  learningAccess: 'id',
})

// Ask the browser not to evict our data under storage pressure (important on iOS).
export async function requestPersistentStorage(): Promise<boolean> {
  if (navigator.storage?.persist) {
    return navigator.storage.persist()
  }
  return false
}
