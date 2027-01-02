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

/** A Local Transfer Storage object waiting to be removed from the cloud
 *  (transferSync.ts): queued by a delete, removed on the next signed-in,
 *  online pass, so an offline delete never leaves the object behind. */
export interface TransferDelete {
  /** The object's Storage path ("<uid>/<id>_<name>", or legacy "<id>_<name>"). */
  path: string
  /** The file's local id: a re-upload of the same file cancels the removal. */
  fileId: string
  queuedAt: number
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
  normal?: string | undefined // the usual version (Pieno's text)
  floor?: string | undefined // the smallest version that still counts (Minimo's text)
  // HB1 levels: the precise Minimo and Pieno ({ value, unit }, e.g. 10 pagine,
  // 30 min). Their text stays in `floor` / `normal` (one source for the words,
  // old clients keep editing it): habits/habitLevels.ts derives the full level
  // { value?, unit?, text? }, so an old habit shows its floor text as Minimo
  // with no value until one is set. Not indexed: no Dexie version bump.
  minimo?: HabitLevelTarget | undefined
  pieno?: HabitLevelTarget | undefined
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
  // 'meal-diary' (2026-12-01): a habit to DO, ticked by itself on every day
  // the meal diary (meals) has at least measureMealMin entries (default 1).
  // Only counts are read, never meal text. Days without entries stay
  // unmarked; a stored check (rest, missed, done) always wins. The automatic
  // ticks are never stored: see habits/habitMealDiary.ts.
  measureMealMin?: number | undefined
  // HB-AUTO2 (2026-12-14): 'sessions' = a habit to DO marked by the sessions
  // the owner logs in Notion (life_auto_days, per day and sport): a day with
  // >= 1 done session of `measureSport` is done, 2+ is Over. 'chat-reach' = a
  // habit to DO marked by the people reached in 1:1 chats that day
  // (life_auto_days): Pieno = measureMealMin people (default 4; the column is
  // the generic "count a day for Pieno" of a count-based measure), Minimo =
  // minimo { scope 'taps', unit 'persone' }, more = Over. Both automatic only
  // (habits/habitAutomatic.ts), see habits/habitAutoDays.ts.
  measureSport?: HabitSport | undefined
}
export type HabitMeasure = 'app-limits' | 'meal-diary' | 'sessions' | 'chat-reach'
/** The sport of a 'sessions' habit (Notion: Arrampicata / Corsa). */
export type HabitSport = 'climb' | 'run'
export interface HabitAppLimit {
  app: string
  minutes: number
}
// A level's measure (HB1): value > 0 (max MAX_LEVEL_VALUE), unit short free text
// (max MAX_LEVEL_UNIT_LENGTH, may be empty). Caps in lib/habitCaps.ts.
// HB1c (2026-12-02): a Minimo can be a count instead of a quantity. `scope`
// 'taps' = taps a day on a multi-tap habit (unit 'tocchi'), 'week' = done days
// a week on a habit with a weekly target below 7 (unit 'giorni');
// value is then an integer. A meal-diary habit's Minimo is entries a day with
// scope 'taps' (unit 'voci'). Absent = a quantity (every HB1 row). Their Pieno
// is implicit (perDay / target / measureMealMin / clean): habits/habitLevels.ts
// derives it, nothing is stored. "Don't" habits counted in slips keep their
// limit in grace / graceScope (one source), not here.
// HB1d (2026-12-02): a multi-tap habit with a weekly target below 7 has BOTH
// Minimi: the taps a day in value (scope 'taps') and the done days a week in
// `weekDays` (1..target-1), an extra key of the same jsonb (no migration: the
// server check ignores extra keys). Old rows without it are unchanged.
export type HabitLevelScope = 'taps' | 'week'
export interface HabitLevelTarget {
  value: number
  unit: string
  scope?: HabitLevelScope | undefined
  /** HB1d: with scope 'taps' (or, UP1, no scope: a quantity) on a habit with target < 7, its Minimo in done
   *  days a week. */
  weekDays?: number | undefined
}
// Levels of a day (HB1): 'floor' = Minimo (◐), 'done' = Pieno (●), 'over' =
// Over (★, past Pieno: counts as done, a bonus in stats). 'skip' = rest,
// 'fail' = missed. "Don't" habits have no Over.
// 'unverified' is in memory only, never stored or synced: a past day of an automatic habit whose data has not
// come from the Mac (habits/habitAppLimitsDays.ts), from 4/1/2027. Neither done nor missed.
export type HabitDayState = 'done' | 'floor' | 'over' | 'skip' | 'fail' | 'unverified'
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
  // Absent = done (Pieno, the normal version). 'floor' = only the minimum
  // (Minimo), counts as done. 'over' = past Pieno (Over), counts as done.
  // 'skip' = a conscious rest day (neither done nor a miss). 'fail' = a day
  // marked missed on purpose.
  status?: HabitDayState | undefined
  // How much on an 'over' day, in the habit's Pieno unit (optional; only with 'over').
  amount?: number | undefined
  // Gap reason on a 'fail' day: 'anchor' | 'energy' | 'plan' | 'other'.
  note?: string | undefined
  // Taps so far on a multi-tap day (habit.perDay > 1).
  count?: number | undefined
  // In memory only, never stored or synced: a 'meal-diary' habit's automatic
  // tick on a day the meal diary has entries (habitMealDiary.ts), or an
  // 'app-limits' habit's mark on a complete measured day (habitAppLimitsDays.ts),
  // or a 'sessions' / 'chat-reach' habit's mark from life_auto_days (habitAutoDays.ts).
  auto?: 'meal-diary' | 'app-limits' | 'sessions' | 'chat-reach' | undefined
}

// HB-AUTO B (2026-12-14): one row per change of a habit's rules, the habit's
// history and its "Storico" in one table. `rules` is the snapshot of
// every field that judges the habit (plus the logged-only ones) AFTER the change;
// `before` the snapshot just before it (absent on 'create'). A change counts
// for DAYS from `validFrom` on; a WEEK is judged by the version valid on its
// Monday (habits/habitVersions.ts habitAsOf). Written only by lib/habitSync.ts
// (form, import, archive) and the habit-history import ('ricostruito'), never
// edited by hand. Every save is its own row. Synced with
// the habits (is_member('habits')), see supabase/migrations/*_habit_versions.sql.
export type HabitVersionKind = 'create' | 'edit' | 'archive' | 'unarchive' | 'note'
export type HabitVersionSource = 'form' | 'import' | 'script' | 'ricostruito'
/** The fields of a habit a version snapshots (habits/habitVersions.ts RULE_KEYS). */
export type HabitRules = Partial<
  Pick<
    Habit,
    | 'name'
    | 'emoji'
    | 'direction'
    | 'target'
    | 'perDay'
    | 'grace'
    | 'graceScope'
    | 'measure'
    | 'measureLimits'
    | 'measureMealMin'
    | 'measureSport'
    | 'minimo'
    | 'pieno'
    | 'floor'
    | 'normal'
    | 'kind'
    | 'cycleStart'
    | 'cycleEnd'
    | 'verdict'
    | 'engine'
    | 'why'
    | 'social'
    | 'anchor'
  >
>
export interface HabitVersion {
  id: string
  habitId: string
  /** 'YYYY-MM-DD': the first day these rules count. */
  validFrom: string
  kind: HabitVersionKind
  rules: HabitRules
  before?: HabitRules | undefined
  /** Plain Italian lines: "Tolleranza: 2 → 4 estensioni al giorno". */
  changes: string[]
  note?: string | undefined
  source: HabitVersionSource
  createdAt: number
  updatedAt: number
}

// One line of the meal diary. Cloud-syncable via the generic engine, owner-only
// (src/lib/mealDiarySync.ts).
export type MealKind = 'breakfast' | 'lunch' | 'dinner' | 'snack'
// Soldi (/soldi): one month's total for one GreenBooks category, mirrored from
// ~/life/money/data/monthly-totals.csv by the import link (sync:soldi:link).
// The CSV is the source of truth; the app never edits a row by hand. id is
// `${month}:${category}`. Amounts are integer cents, signed (+ in, - out);
// budget is that month's limit, signed like amount, null when none. Owner-only
// synced table `money_totals` (src/lib/moneySync.ts). kind 'auto' = income or
// spend by the sign of the category's total over the period shown.
export type MoneyKind = 'income' | 'spend' | 'oneoff' | 'pass' | 'auto'
// The month view's top level (moneyGroups.ts): need / want for money out,
// debiti (loans) and gestioni (reconciliation) never count as spend.
export type MoneyUber = 'need' | 'want' | 'debiti' | 'gestioni'

export interface MoneyTotal {
  id: string
  month: string // YYYY-MM
  category: string
  kind: MoneyKind
  amount: number // cents
  budget: number | null // cents
  // Sent by the link from the map in ~/life (never in GreenBooks or the repo).
  // Absent on rows imported before 12/12/2026; null = no macro / no uber.
  macro?: string | null
  uber?: MoneyUber | null
  // The category's emoji in GreenBooks, sent by the link. Absent before 19/12/2026; null = none.
  emoji?: string | null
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
// import link (sync:patrimonio:link). The CSV is the source of truth; the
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

// Soldi (MO20, the month view's category rows): one GreenBooks transaction,
// mirrored from ~/life/money/data/transactions.csv by the import link
// (sync:transazioni:link). The CSV is the source of truth; the app never edits a
// row by hand. id is `${month}:${n}`, n = 1-based position in the month by
// date, account, title, amount (txCsv.ts), so an import replaces each month
// wholesale. amount is signed integer cents. Transfers are never here.
// Owner-only synced table `money_transactions` (src/lib/moneySync.ts).
export interface MoneyTransaction {
  id: string
  month: string // YYYY-MM
  date: string // YYYY-MM-DD
  account: string
  category: string
  title: string
  note: string // '' when none
  amount: number // cents, signed
  updatedAt: number
}

// Soldi (MO22, /soldi/ricorrenti): the owner's choice on one recurring payment
// found by src/projects/money/recurring.ts. id is the normalized title (the
// detector's grouping key). 'confirmed' keeps it in the list even when the
// thresholds would drop it; 'hidden' moves it to "Nascosti". No row = no
// choice. Owner-only synced table `money_recurring_choices` (moneySync.ts).
export type MoneyRecurringPick = 'confirmed' | 'hidden'
export interface MoneyRecurringChoice {
  id: string
  choice: MoneyRecurringPick
  updatedAt: number
}

// Soldi (MO28, the month view's "Spese insolite"): one unusual-spending flag
// the owner dismissed ("Ok, lo so"). id is the flag's stable id
// (src/projects/money/unusual.ts); no row = shown. Owner-only synced table
// `money_unusual_dismissals` (moneySync.ts).
export interface MoneyUnusualDismissal {
  id: string
  updatedAt: number
}

// Siti (/siti, SI1): one website the owner publishes. Rows with a `repo` come
// from GitHub via the import link (npm run sync:sites:link → /siti/import), which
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

// Heads (/heads, a trial): on this device only. In the backup file like every local table, and not in "remove private
// data" (privateData.ts), which promises a cloud copy these rows do not have.
/** What was decided on a card: kept ones come back on `due`, skipped ones never. */
export interface HeadsCardState {
  id: string // the card's id (projects/heads/content)
  state: 'kept' | 'skipped'
  step: number // Learning's review step
  due: string // YYYY-MM-DD
  day: string // the day it was decided
  updatedAt: number
}

/** One choice in a dilemma, one per day, so a later one can be compared with it. */
export interface HeadsAnswer {
  id: string // `${dilemmaId}:${day}`
  dilemmaId: string
  choiceId: string
  day: string
  updatedAt: number
}

/** The round picked for a day: it does not change once opened. */
export interface HeadsRound {
  day: string
  cards: string[]
  dilemma: string | null
  updatedAt: number
}

// Board games history (/giochi): on this device only, replaced whole by each import of the BG Stats file
// (projects/giochi/bgstats.ts). Games are kept as they were logged; each game's section reads its own meaning out of them
// (projects/spirit-island/reader.ts). It holds the names of the people at the table: no cloud table without asking.
export interface BoardPlay {
  id: string // the play's uuid in BG Stats
  game: string // the game's BoardGameGeek id, else its name
  name: string // the game's name
  at: string // local time as BG Stats writes it, YYYY-MM-DD HH:mm
  minutes: number | null
  place: string
  coop: boolean // everyone wins or loses together
  alone: boolean // the owner's alone, also when the other seats have a name
  seats: { player: string; role: string; score: string; winner: boolean }[]
  variant: string
  comment: string
}

/** One line of a trip's imported plan. */
export interface TripPlanStep {
  time?: string // HH:MM
  title: string
  note?: string
  link?: string // http(s) only
}

/** The visitor's own plan for a trip (/viaggi), from the file they import (projects/viaggi/tripPlan.ts). This device only. */
export interface TripPlan {
  id: string // the trip
  date: string // YYYY-MM-DD
  plan: TripPlanStep[]
  notes: string[]
}

/** owned = here now, coming = preordered, past = had once, other = only played or listed. */
export type BoardGameStatus = 'owned' | 'coming' | 'past' | 'other'

/** A title of the same BG Stats export (giochi): what the owner has on the shelf, and how it is scored. This device only. */
export interface BoardGame {
  id: string // as BoardPlay.game
  name: string
  owned: boolean // a copy is here now; preordered, wished and sold copies are not
  // Absent on rows imported before 2027-01-02: read it through statusOf (projects/giochi/owned.ts).
  status?: BoardGameStatus
  forTrade?: boolean // an owned copy the owner would swap or sell
  expansion: boolean
  minPlayers: number | null
  maxPlayers: number | null
  minMinutes: number | null
  maxMinutes: number | null
  lowWins: boolean // the lowest score wins
  rating: number | null // the owner's, 1 to 10
  since: string // the day BG Stats first had it as owned, YYYY-MM-DD; '' = not known or not owned
  price: { amount: number; currency: string } | null // as typed in BG Stats, where it was
}

// Tarocchi (tarocchi, owner-only sync by tarocchiSync.ts): one reading of the
// Major Arcana. cards[i] = card id 0..21 in position i of the spread,
// reversed[i] = that card came out upside down (same length as cards).
export type TarotSpreadId = 'one' | 'three' | 'yesno' | 'celtic'

export interface TarotReading {
  id: string
  spread: TarotSpreadId
  question: string
  cards: number[]
  reversed: boolean[]
  notes: string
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
  /** Optional engine attention of the week (counts from ~/life, no text but the
   *  lens note), absent on older plans. Read it with weekEngines() (model/attention.ts). */
  engines?: LifeWeekEngines
}

/** Key of a week's attention share: one of the 7 Life Engines, or Me / System. */
export type LifeAttentionKey = LifeEngineKey | 'me' | 'system'

export interface LifeWeekEngines {
  /** Integer % per key (0-100, sum ≤ ~100), only the keys given, in canonical order. */
  attention: Partial<Record<LifeAttentionKey, number>>
  /** The week's lens engine, or null. */
  lens: LifeEngineKey | null
  /** Why that lens, one line, trimmed (≤ LIFE_CAPS.engineLensNote); '' when none. */
  lensNote: string
}

/** A share per attention key: integer % (0-100), only the keys given. */
export type LifeAttentionShares = Partial<Record<LifeAttentionKey, number>>

/** Physical Health counts of one week (EA1b, the lens trend and HB5d). */
export interface LifeEngineWeekHealth {
  climbs: number
  /** Planned climbs in the past never ticked: maybe done, maybe skipped. */
  climbsUnticked: number
  climbMin: number
  /** Mean vote of the week's climbs (one decimal), null when none was voted. */
  climbVote: number | null
  runs: number
  runKm: number
  /** Days with a meal logged, null when the Mac could not read the diary. */
  mealDays: number | null
}

// Engine history of one week (EA1b): counts computed on the Mac
// (~/life/_sync/engines-history.py), imported through the hub (#/import?engines=)
// and synced owner-only (lifeSync.ts, remote life_engine_weeks). Independent of
// the week plans: past weeks have no plan. `id` IS the week's Monday
// ('YYYY-MM-DD', like LifeWeek.week); re-importing a week replaces its row.
// Pure helpers and caps: src/projects/life/model/engineHistory.ts.
// Life screen time (12/12/2026): one measured day from ~/life/_sync/screentime/
// dashboard.json (Mac + iPhone Screen Time, night, Claude Code sessions), carried
// by `npm run sync:screen:link` into the import hub (#/import?screen=…) and
// upserted by day, never deleted (the dashboard keeps the history after macOS
// purges it). Durations in seconds. id = the day 'YYYY-MM-DD'. Pure helpers,
// caps and the contract: src/projects/life/model/screenDays.ts.
export interface LifeScreenClaude {
  active: number
  messages: number
  sessions: number
  night_messages: number
  projects: Record<string, number>
}

export interface LifeScreenDayData {
  /** Today: still growing. */
  partial: boolean
  mac: number
  iphone: number
  /** Often 0 (barely used); 0 for days imported before the field existed. */
  ipad: number
  /** Screen time between 23:00 and 05:59. */
  night: number
  claude: LifeScreenClaude
  categories: Record<string, { mac: number; iphone: number; ipad: number }>
  apps: {
    iphone: Record<string, number>
    ipad: Record<string, number>
    mac: Record<string, number>
    web: Record<string, number>
  }
}

export interface LifeScreenDay {
  id: string
  data: LifeScreenDayData
  updatedAt: number
}

// HB-AUTO2 (14/12/2026): per-day counts made on the Mac for the automatic
// habits, carried by `npm run sync:auto:link` into the import hub
// (#/import?auto-days=…) and upserted by day, merged per source (a link with
// only the sessions never touches `reach`), never deleted. `climb` / `run` =
// sessions done that day in Notion (~/life/_sync/notion-sessions), `reach` =
// people reached in 1:1 chats (~/life/_sync/chats-reach; today still growing).
// Counts only: never names or text. id = the day 'YYYY-MM-DD'. Pure helpers,
// caps and the contracts: src/projects/life/model/autoDays.ts.
export interface LifeAutoDayData {
  climb?: number | undefined
  run?: number | undefined
  reach?: number | undefined
}

export interface LifeAutoDay {
  id: string
  data: LifeAutoDayData
  updatedAt: number
}

// Cucina glossario (CU7, 15/12/2026): the owner's star and one free note per
// glossary food. id = the food id of src/projects/cucina/foods.ts (kebab-case),
// so there is at most one row per food. A row with favourite false and an empty
// note is kept (never deleted): last-writer-wins needs no tombstones. Owner-only
// synced table `cucina_food_notes` (src/lib/cucinaNotesSync.ts); works signed
// out on Dexie alone.
export interface CucinaFoodNote {
  id: string
  favourite: boolean
  note: string
  updatedAt: number
}

// Cucina ricettario (CU14, 24/12/2026): the owner's recipes and "Il Menu", eight
// places (one per course) with at most one dish each. Every recipe has a course;
// it is in the Menu while menuFrom is set and menuTo is null, so a replaced dish
// keeps its dates. Ingredients and steps are plain text, one per line: the links
// to the glossary are worked out when shown (src/projects/cucina/recipes.ts).
// Owner-only synced table `cucina_recipes` (src/lib/cucinaRecipesSync.ts).
export type CourseId =
  | 'antipasto'
  | 'zuppa'
  | 'pesce'
  | 'carne'
  | 'piatto-principale'
  | 'insalata'
  | 'dolce'
  | 'bevanda'

/** One time the owner made the dish: the day and a vote, 1 to 5. */
export interface RecipeCook {
  id: string
  day: string
  vote: number
}

/** What a recipe said before an edit. */
export interface RecipeVersion {
  id: string
  /** When it was replaced. */
  savedAt: number
  /** Why it changed, optional. */
  why: string
  ingredients: string
  steps: string
  note: string
}

export interface CucinaRecipe {
  id: string
  name: string
  course: CourseId
  ingredients: string
  steps: string
  note: string
  /** Where the recipe comes from: a book, a site, "famiglia". Names of people stay in ~/life. */
  source: string
  /** The owner has made it: only these can enter the Menu. */
  cooked: boolean
  /** 1 (easy) to 5 (hard), null = not set. */
  difficulty: number | null
  /** How many portions the ingredients make. */
  servings: number
  /** Per portion, typed by the owner; null = worked out from the ingredients. */
  kcal: number | null
  proteinG: number | null
  carbsG: number | null
  fatG: number | null
  cooks: RecipeCook[]
  /** Oldest first. Missing on rows stored before versions existed. */
  versions?: RecipeVersion[]
  /** A "maybe" for its place in the Menu. */
  maybe: boolean
  menuFrom: number | null
  menuTo: number | null
  createdAt: number
  updatedAt: number
}

// Cucina dispensa (CU16, 24/12/2026): what is in the house. id = a glossary food id, or
// "altro-<name>" for the rest. 'low' and 'out' are the shopping list ("Da comprare").
// Owner-only synced table `cucina_pantry` (src/lib/cucinaPantrySync.ts).
export type PantryStatus = 'ok' | 'low' | 'out'

export interface PantryItem {
  id: string
  name: string
  status: PantryStatus
  /** 'YYYY-MM-DD', null = no date. */
  expires: string | null
  updatedAt: number
}

// Cucina manuale (CU21, 30/12/2026): the owner's how-to cards (cleaning, storing…), plain text.
// Owner-only synced table `cucina_manual` (src/lib/cucinaManualSync.ts).
export type ManualCategory = 'pulizia' | 'conservazione' | 'organizzazione' | 'altro'

export interface CucinaManualCard {
  id: string
  title: string
  category: ManualCategory
  body: string
  /** A glossary food id (src/projects/cucina/foods.ts), null = about no food in particular. */
  foodId: string | null
  createdAt: number
  updatedAt: number
}

export interface LifeEngineWeek {
  id: string
  week: string
  /** What was done in ~/life: changelog lines and their share per engine. */
  work: { lines: number; share: LifeAttentionShares }
  /** What he talked about (messages to Claude Code in ~/life, from W45). */
  talk: { messages: number; share: LifeAttentionShares }
  /** Habit checks done per engine. */
  habitsDone: Partial<Record<LifeEngineKey, number>>
  health: LifeEngineWeekHealth
  updatedAt: number
}

export interface LifePlaybook {
  section: string // the playbook section it comes from
  practice: string // the line chosen
  plan?: string // when / how it will be used, one sentence
  // The week's mini habit (2026-12-20): what counts as Minimo and as Pieno, in
  // words. Absent = a plain daily tick (older plans).
  minimo?: string
  pieno?: string
}

// One row per week. `id` IS the week (the engine addresses rows by id); the
// `week` field duplicates it for readability. Replaced wholesale on import.
export interface LifeWeek {
  id: string
  week: string
  plan: LifePlan
  /** When the plan was imported; below 0 = a week started in the app, minus
   *  the time it was started (lifeSync.weekMerge.ts). */
  importedAt: number
  updatedAt: number
  /** Only on this device: written here and not yet compared with the server's
   *  copy, so never sent as is (lifeSync.weekDelivery.ts). */
  pending?: true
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
  | 'note'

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
  // `level`: which version was done that day (absent = a plain tick).
  value: { note?: string; level?: LifePlaybookLevel }
}
export type LifePlaybookLevel = 'minimo' | 'pieno'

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

export type LifeNoteTarget = 'settimana' | 'mese'

// A note for later (OF7): jotted during the week, read by /settimana (target 'settimana') or
// /month (target 'mese') through the exports. Random uuid id, ref always 'note'; `week` = the
// week it was written in, `day` = the day. Not part of a week summary; only the owner ticks it.
export interface LifeNoteEntry extends LifeEntryBase {
  kind: 'note'
  value: { text: string; target: LifeNoteTarget; done: boolean }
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

// A Streaks habit, id `streak:${ref}`: retired (2026-11-18). Nothing writes or
// shows these rows; the ones already stored stay and keep syncing.
export interface LifeStreakEntry extends LifeEntryBase {
  kind: 'streak'
  value: LifeStreakValue
}

// A retired kind (2026-12-30). Nothing writes or shows these rows; the ones
// already stored stay where they are and are skipped.
export interface LifeChoreEntry extends LifeEntryBase {
  kind: 'chore'
  value: { name: string }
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
  | LifeNoteEntry

// Esercizi's own workouts (ES16). Synced owner-only by eserciziSync.ts; for everybody else (signed out, the solo app)
// they stay on the device. Exercises are kept with their name, so a log survives an exercise leaving the library.
export type WorkoutGoal = 'forza' | 'arrampicata' | 'mobilita'
export type WorkoutKey = 'A' | 'B'
/** Weight or band: "kg:12", "lungo:medio", '' = none (projects/esercizi/workout/load.ts). */
export type WorkoutLoad = '' | `kg:${number}` | `${'lungo' | 'corto'}:${'leggero' | 'medio' | 'duro'}`
export type WorkoutEffort = 'easy' | 'ok' | 'hard'
export type WorkoutUnit = 'reps' | 'seconds' | 'breaths'

export interface WorkoutPlanItem {
  /** Exercise id. */
  id: string
  name: string
  sets: number
  warmup: boolean
}
/** A suggestion accepted: holds until the exercise is done again (`at`, ms). */
export interface WorkoutAdjust {
  amount: number
  load: WorkoutLoad
  at: number
}
/** One row: the plan in use, the same on every device. */
export interface WorkoutPlan {
  id: 'plan'
  goal: WorkoutGoal
  /** Workouts a week. */
  days: number
  minutes: number
  workouts: { key: WorkoutKey; items: WorkoutPlanItem[] }[]
  /** By exercise id. */
  adjust: Record<string, WorkoutAdjust>
  createdAt: number
  updatedAt: number
}

export interface WorkoutSet {
  amount: number
  load: WorkoutLoad
}
export interface WorkoutEntry {
  /** Exercise id. */
  id: string
  name: string
  unit: WorkoutUnit
  /** "per lato"…, '' with one side. */
  per: string
  warmup: boolean
  sets: WorkoutSet[]
  effort: WorkoutEffort | null
}
/** A workout done. */
export interface WorkoutSession {
  id: string
  /** Local day it started, 'YYYY-MM-DD'. */
  day: string
  title: string
  /** Which of one's own workouts; null = a recommended set (`setId`). */
  workout: WorkoutKey | null
  setId: string | null
  /** Minutes it really took, pauses left out. */
  minutes: number
  startedAt: number
  endedAt: number
  entries: WorkoutEntry[]
  updatedAt: number
}

export interface WorkoutRunItem {
  id: string
  name: string
  unit: WorkoutUnit
  sides: number
  per: string
  /** Seconds one repetition or breath takes, for the estimate. */
  pace: number
  /** Seconds between sets. */
  rest: number
  warmup: boolean
  /** One per set. */
  amounts: number[]
  load: WorkoutLoad
}
/** The workout being done now (projects/esercizi/workout/run.ts): at most one row, on this device only. */
export interface WorkoutRun {
  id: 'current'
  /** The id its session will have. */
  sessionId: string
  title: string
  workout: WorkoutKey | null
  setId: string | null
  /** The time chosen. */
  minutes: number
  items: WorkoutRunItem[]
  step: number
  /** When the running countdown ends; null = none. */
  stepEndsAt: number | null
  /** While paused: ms the countdown still had. */
  stepLeft: number | null
  startedAt: number
  pausedMs: number
  pausedAt: number | null
  /** Set when the last step is over or the person stopped: only the check before saving is left. */
  finishedAt: number | null
  /** 'ask' = the chosen time ran out and the person has not said what to do; 'on' = they go on. */
  timeUp: 'no' | 'ask' | 'on'
  /** Last sign of life of the page. */
  seenAt: number
  /** One per item. */
  done: { sets: WorkoutSet[]; effort: WorkoutEffort | null }[]
}

// Remote (Supabase) table name → the LOCAL row shape that travels through the
// outbox for it. The single source of truth for what the generic sync engine
// can push: `engine.upsert('todos', row)` only accepts a Todo, so a payload
// can't drift onto the wrong table. Add one line here per new synced table.
export interface OutboxMap {
  habits: Habit
  habit_checks: HabitCheck
  habit_versions: HabitVersion
  links: LinkItem
  life_weeks: LifeWeek
  life_entries: LifeEntry
  life_day_focus: LifeDayFocus
  life_engines: LifeEngine
  life_engine_weeks: LifeEngineWeek
  life_screen_days: LifeScreenDay
  life_auto_days: LifeAutoDay
  learning_quiz: LearningQuizAnswer
  learning_cards: LearningCard
  learning_practice: LearningPractice
  learning_checks: LearningCheck
  learning_position: LearningPosition
  learning_reviews: LearningReview
  meal_entries: MealEntry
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
  money_transactions: MoneyTransaction
  money_recurring_choices: MoneyRecurringChoice
  money_unusual_dismissals: MoneyUnusualDismissal
  sites: Site
  site_notes: SiteNote
  tarot_readings: TarotReading
  cucina_food_notes: CucinaFoodNote
  cucina_recipes: CucinaRecipe
  cucina_pantry: PantryItem
  cucina_manual: CucinaManualCard
  esercizi_plan: WorkoutPlan
  esercizi_sessions: WorkoutSession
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
  /** The file's ETag, to ask only for a changed one (events/refresh.ts). */
  etag?: string | null
  /** Events of earlier copies that ended in the last days: events.json drops them after one (events/refresh.ts). */
  past?: EventItem[]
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
  // 'weekly': every 7 days from the day of `start` to the day of `end` (events/custom.ts weeklyRun). Absent = one event.
  repeat?: 'weekly' | null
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
  transferDeletes: EntityTable<TransferDelete, 'path'>
  outbox: EntityTable<OutboxEntry, 'seq'>
  habits: EntityTable<Habit, 'id'>
  habitChecks: EntityTable<HabitCheck, 'id'>
  habitVersions: EntityTable<HabitVersion, 'id'>
  links: EntityTable<LinkItem, 'id'>
  projectStats: EntityTable<ProjectStat, 'id'>
  lifeWeeks: EntityTable<LifeWeek, 'id'>
  lifeEntries: EntityTable<LifeEntry, 'id'>
  lifeDayFocus: EntityTable<LifeDayFocus, 'id'>
  lifeEngines: EntityTable<LifeEngine, 'id'>
  lifeEngineWeeks: EntityTable<LifeEngineWeek, 'id'>
  lifeScreenDays: EntityTable<LifeScreenDay, 'id'>
  lifeAutoDays: EntityTable<LifeAutoDay, 'id'>
  cucinaFoodNotes: EntityTable<CucinaFoodNote, 'id'>
  cucinaRecipes: EntityTable<CucinaRecipe, 'id'>
  cucinaPantry: EntityTable<PantryItem, 'id'>
  cucinaManual: EntityTable<CucinaManualCard, 'id'>
  eserciziPlan: EntityTable<WorkoutPlan, 'id'>
  eserciziSessions: EntityTable<WorkoutSession, 'id'>
  eserciziRun: EntityTable<WorkoutRun, 'id'>
  headsCards: EntityTable<HeadsCardState, 'id'>
  headsAnswers: EntityTable<HeadsAnswer, 'id'>
  headsRounds: EntityTable<HeadsRound, 'day'>
  boardPlays: EntityTable<BoardPlay, 'id'>
  boardGames: EntityTable<BoardGame, 'id'>
  tripPlans: EntityTable<TripPlan, 'id'>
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
  moneyTransactions: EntityTable<MoneyTransaction, 'id'>
  moneyRecurringChoices: EntityTable<MoneyRecurringChoice, 'id'>
  moneyUnusualDismissals: EntityTable<MoneyUnusualDismissal, 'id'>
  sites: EntityTable<Site, 'id'>
  siteNotes: EntityTable<SiteNote, 'id'>
  learningAccess: EntityTable<LearningAccessRow, 'id'>
  tarotReadings: EntityTable<TarotReading, 'id'>
}

/** Pure, in-place row-shape upgrades keyed by Dexie table name: the backfills
 *  the version upgrades below apply to rows written before a shape change.
 *  Each only fills a field that is missing, so it is idempotent. Shared with
 *  backup restore (backup.ts): a file exported before a change is brought to
 *  the current shape before it is merged, like the rows on a device would be. */
type RowShapeUpgrade = (row: Record<string, unknown>) => void
export const rowShapeUpgrades = {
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

// Schema history. Each version lists ONLY the tables it adds or changes: Dexie
// carries every other table over from the version before (a table is removed
// only by declaring it `null`). So the current schema of a table is its last
// mention below. Never edit or drop a published version; append a new one.
// db.upgrade.test.ts checks the final schema and the upgrade paths.
db.version(1).stores({
  files: 'id, name, createdAt, synced',
  shopItems: 'id, done, createdAt',
})

db.version(2).stores({
  outbox: '++seq, rowId',
})

db.version(3)
  .stores({
    shopItems: 'id, done, createdAt, areaId',
    shopAreas: 'id, createdAt',
  })
  .upgrade(async (tx) => {
    // Shop list (removed in v46): pre-area items went to the default area.
    const defaultArea = '00000000-0000-0000-0000-000000000001'
    await tx.table('shopAreas').add({ id: defaultArea, name: 'Groceries', createdAt: Date.now() })
    await tx
      .table('shopItems')
      .toCollection()
      .modify((r: Record<string, unknown>) => {
        if (r.areaId === undefined) r.areaId = defaultArea
      })
  })

db.version(4).stores({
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
  .stores({})
  .upgrade(async (tx) => {
    await tx
      .table('todos')
      .toCollection()
      .modify((r: Record<string, unknown>) => {
        if (r.updatedAt === undefined) r.updatedAt = typeof r.createdAt === 'number' ? r.createdAt : Date.now()
      })
  })

// v6: adds bookIdeas — a brand-new empty table, so no backfill upgrade needed.
db.version(6).stores({
  bookIdeas: 'id, createdAt',
})

// v7: adds boardgameIdeas — a brand-new empty table, so no backfill upgrade needed.
db.version(7).stores({
  boardgameIdeas: 'id, createdAt',
})

// v8: adds links — a brand-new empty table, so no backfill upgrade needed.
db.version(8).stores({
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
    links: 'id, read, createdAt, *tags',
  })
  .upgrade(async (tx) => {
    await tx.table('links').toCollection().modify(rowShapeUpgrades.links)
  })

// v10: adds projectStats — a brand-new empty table, so no backfill upgrade
// needed. Deliberately local-only: never added to OutboxTable/OutboxPayload.
db.version(10).stores({
  projectStats: 'id, starred, opens',
})

// v11: adds lifeWeeks + lifeEntries — brand-new empty tables, so no backfill
// upgrade needed. lifeEntries is read per week (and per kind within a week).
db.version(11).stores({
  lifeWeeks: 'id, importedAt',
  lifeEntries: 'id, week, [week+kind]',
})

// v12: events (project 12) — brand-new empty tables, no upgrade needed.
db.version(12).stores({
  eventsCache: 'id',
  eventMarks: 'id, state, updatedAt',
  eventPrefs: 'id',
})

// v13: trips (travel ideas + companions) — two brand-new empty tables, so no
// upgrade callback is needed. `*companionIds` is a multiEntry index.
db.version(13).stores({
  tripIdeas: 'id, done, createdAt, *companionIds',
  tripCompanions: 'id, createdAt',
})

// v14: events — customEvents (hand-added events, owner-only sync). A brand-new
// empty table, so no upgrade callback is needed.
db.version(14).stores({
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
  .stores({})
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
    projectStats: 'id, opens',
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
  eventInterest: 'id, value',
})

// v19: eventInterestProfile, the owner's interest seed and pins
// (eventInterestProfileSync.ts). A brand-new empty table: no upgrade callback.
db.version(19).stores({
  eventInterestProfile: 'id',
})

// v20: lifeDayFocus, today's focus lines (lifeSync.ts). A brand-new empty
// table: no upgrade callback.
db.version(20).stores({
  lifeDayFocus: 'id, day',
})

// v21: learning progress (src/projects/learning, synced owner-only by
// learningSync.ts). Brand-new empty
// tables: no upgrade callback.
db.version(21).stores({
  learningQuiz: 'id, courseId, [courseId+moduleId]',
  learningCards: 'id, courseId, [courseId+moduleId]',
  learningPractice: 'id, courseId, [courseId+moduleId]',
})

// v22: lifeEngines, the monthly Life Engines audit (lifeSync.ts). A brand-new
// empty table: no upgrade callback.
db.version(22).stores({
  lifeEngines: 'id, month',
})

// v23: learningChecks + learningSketches, local-only Learning state
// (learningLocal.ts: checklist ticks and the photo diary). Brand-new empty
// tables: no upgrade callback, nothing queued.
db.version(23).stores({
  learningChecks: 'id, courseId, [courseId+moduleId]',
  learningSketches: 'id, courseId, [courseId+moduleId+itemId], createdAt',
})

// v24: learningChecks becomes synced (owner-only, learningSync.ts) and
// learningPosition (where the learner left off) is new. Ticks already on this
// device are queued once so the first pull does not delete them as "not on the
// server".
db.version(24)
  .stores({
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
  learningReviews: 'id, courseId',
})

// v26: moneyTotals, the Soldi page's monthly totals per category (synced owner-only by moneySync.ts). Brand-new
// and empty: rows arrive only through the import link.
db.version(26).stores({
  moneyTotals: 'id, month',
})

// v27: moneyBudgets + moneyBudgetChoices, Soldi budgets set from the dashboard and the per-month pick when
// they disagree with GreenBooks (synced owner-only by moneySync.ts). Brand-new and empty.
db.version(27).stores({
  moneyBudgets: 'id, category',
  moneyBudgetChoices: 'id, month',
})

// v28: moneyGoals, the Soldi yearly savings goal as a rate of income (synced owner-only by moneySync.ts).
// Brand-new and empty.
db.version(28).stores({
  moneyGoals: 'id',
})

// v29: moneyBalances, the Soldi month-end balances per GreenBooks account (MO17, synced owner-only by
// moneySync.ts). Brand-new and empty.
db.version(29).stores({
  moneyBalances: 'id, month',
})

// v30: sites, the Siti list of published websites (SI1, synced owner-only by sitiSync.ts).
// Brand-new and empty.
db.version(30).stores({
  sites: 'id, repo',
})

// v31: siteNotes, the Siti changes/ideas per site (SI3, synced owner-only by sitiSync.ts).
// Brand-new and empty.
db.version(31).stores({
  siteNotes: 'id, siteId, createdAt',
})

// v32: learningAccess (L23), local-only: which account the learning rows belong to and a guest's cached course
// grants. Brand-new and empty; the first signed-in sync adopts the rows already here.
db.version(32).stores({
  learningAccess: 'id',
})

// v33: transferDeletes (D5), local-only: Local Transfer cloud objects still to be removed (transferSync.ts).
// Brand-new and empty.
db.version(33).stores({
  transferDeletes: 'path, fileId',
})

// v34: giftIdeas + giftPeople, Idee regalo (synced owner-only by giftIdeasSync.ts). Brand-new and empty.
db.version(34).stores({
  giftIdeas: 'id, createdAt, *personIds',
  giftPeople: 'id, createdAt',
})

// v35: places, Posti da provare (synced, shared through project_members by placesSync.ts). Brand-new and empty.
db.version(35).stores({
  places: 'id, createdAt, *tags',
})

// v36: climbWishlist, Vie da fare (synced owner-only by climbWishlistSync.ts). Brand-new and empty.
db.version(36).stores({
  climbWishlist: 'id, createdAt, *tags',
})

// v37: tarotReadings, Tarocchi (synced owner-only by tarocchiSync.ts). Brand-new and empty.
db.version(37).stores({
  tarotReadings: 'id, createdAt',
})

// v38: lifeEngineWeeks, the Life engine history per week (EA1b, synced owner-only by lifeSync.ts). Brand-new
// and empty: rows arrive only through the import hub.
db.version(38).stores({
  lifeEngineWeeks: 'id',
})

// v39: lifeScreenDays, measured screen time per day (synced owner-only by lifeSync.ts). Brand-new and empty:
// rows arrive only through the import hub.
db.version(39).stores({
  lifeScreenDays: 'id',
})

// v40: moneyTransactions, the Soldi single transactions per month (MO20, synced owner-only by moneySync.ts).
// Brand-new and empty: rows arrive only through the import link.
db.version(40).stores({
  moneyTransactions: 'id, month',
})

// v41: moneyRecurringChoices, the owner's confirm/hide on a Soldi recurring payment (MO22, synced owner-only
// by moneySync.ts). Brand-new and empty.
db.version(41).stores({
  moneyRecurringChoices: 'id',
})

// v42: moneyUnusualDismissals, the Soldi unusual-spending flags the owner dismissed (MO28, synced owner-only
// by moneySync.ts). Brand-new and empty.
db.version(42).stores({
  moneyUnusualDismissals: 'id',
})

// v43: habitVersions, the history of each habit's rules (HB-AUTO B, synced with the habits by habitSync.ts).
// Brand-new and empty: no version = every day judged by the current row, as before.
db.version(43).stores({
  habitVersions: 'id, habitId, validFrom',
})

// v44: lifeAutoDays, per-day counts for the automatic habits (Notion sessions, chats reached; HB-AUTO2, synced
// owner-only by lifeSync.ts). Brand-new and empty: rows arrive only through the import hub.
db.version(44).stores({
  lifeAutoDays: 'id',
})

// v45: cucinaFoodNotes, the owner's star + note per glossary food (CU7, synced owner-only by cucinaNotesSync.ts).
// Brand-new and empty.
db.version(45).stores({
  cucinaFoodNotes: 'id',
})

// v46 (KS5, 2026-12-16): the unused projects were removed (Todo, Shop List,
// Climbing, Trips, Idee regalo, Book ideas, Boardgame ideas, Posti da provare,
// Vie da fare; the cloud copy is in the 2026-12-16 backup). null deletes the
// tables and their rows on every device.
db.version(46).stores({
  todos: null,
  shopItems: null,
  shopAreas: null,
  climbSessions: null,
  climbs: null,
  tripIdeas: null,
  tripCompanions: null,
  giftIdeas: null,
  giftPeople: null,
  bookIdeas: null,
  boardgameIdeas: null,
  places: null,
  climbWishlist: null,
})

// v47: cucinaRecipes, the owner's recipes and the Menu (CU14, synced owner-only by cucinaRecipesSync.ts).
// Brand-new and empty.
db.version(47).stores({
  cucinaRecipes: 'id, course',
})

// v48: cucinaPantry, what is in the house (CU16, synced owner-only by cucinaPantrySync.ts).
// Brand-new and empty.
db.version(48).stores({
  cucinaPantry: 'id',
})

// v49: cucinaManual, the owner's how-to cards (CU21, synced owner-only by cucinaManualSync.ts).
// Brand-new and empty.
db.version(49).stores({
  cucinaManual: 'id, foodId',
})

// v50: Esercizi's own workouts (ES16): the plan and the workouts done (synced owner-only by eserciziSync.ts) and the
// one being done now (this device only). Brand-new and empty.
db.version(50).stores({
  eserciziPlan: 'id',
  eserciziSessions: 'id, startedAt',
  eserciziRun: 'id',
})

// v51: Heads, a trial (ROADMAP "Heads", step 1): this device only, no sync yet. Brand-new and empty.
db.version(51).stores({
  headsCards: 'id',
  headsAnswers: 'id',
  headsRounds: 'day',
})

// v52: spiritPlays, the Spirit Island games read from a BG Stats export: this device only. Brand-new and empty.
db.version(52).stores({
  spiritPlays: 'id, at',
})

// v53: boardPlays, the games of every title from the same export (this device only), in place of spiritPlays: a new
// import fills it, and each game's section reads its own.
db.version(53).stores({
  spiritPlays: null,
  boardPlays: 'id, at, game',
})

// From here on a version never drops a table that may hold rows kept only on this device: v53 did, and the games imported
// under v52 were gone after the update. Add beside it, or copy the rows over in upgrade().

// v54: boardGames, the titles of the same export with the owned copies (this device only). Empty until the next import.
db.version(54).stores({
  boardGames: 'id',
})

// v55: tripPlans, the plan imported for a trip (this device only). Brand-new and empty.
db.version(55).stores({
  tripPlans: 'id',
})

// Ask the browser not to evict our data under storage pressure (important on iOS).
export async function requestPersistentStorage(): Promise<boolean> {
  if (navigator.storage?.persist) {
    return navigator.storage.persist()
  }
  return false
}

/** At launch, only when installed on the Home Screen / Dock (RV2): there the
 *  browser grants it without a prompt, and that is where the owner's data lives.
 *  In a plain tab the button in Settings asks instead. Never throws. */
export async function persistWhenInstalled(): Promise<void> {
  try {
    const installed =
      (navigator as Navigator & { standalone?: boolean }).standalone === true ||
      window.matchMedia('(display-mode: standalone)').matches
    if (installed && !(await navigator.storage?.persisted?.())) await requestPersistentStorage()
  } catch {
    // Not supported or refused: storage stays "best effort", as before.
  }
}
