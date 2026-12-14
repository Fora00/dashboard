import type { Habit, HabitVerdict, LifeEngineKey } from '../../../lib/db'
import { addDays } from './dates.ts'
import { engineLabel, isEngineKey } from './engines.ts'
import { moneyCatsText } from '../../habits/moneyText.ts'
import { DONE_LABEL, habitLevels, levelsBreakdown, weekMinimoText, type HabitLevel } from '../../habits/habitLevels.ts'

// --- Habits-page habits in the exports (week and month) --------------------------
// One shape for a live habit over a period (a week or a month), filled by the
// views from the Habits recap (habits/habitRecapData.ts `buildRecap`), and the
// Markdown/JSON helpers both exports share. Pure: no React, no Dexie.

/** An experiment habit (kind 'experiment'): the month it runs in, from its cycle start. */
export interface HabitExperiment {
  /** 'YYYY-MM' of the cycle start; null when the cycle has no start date. */
  month: string | null
  start: string | null
  end: string | null
  verdict: HabitVerdict | null
}

/** One limited app in one week of a measured habit (habits/habitMeasure.ts AppWeek). */
export interface MeasuredAppLike {
  app: string
  /** Daily limit, minutes. */
  limit: number
  /** Minutes that week; null = not in the top apps entered (no evidence). */
  weekly: number | null
  allowed: number
  extensions: number
}

/** One category in one week of a money habit (habits/habitMoney.ts MoneyCatWeek). Cents. */
export interface MeasuredCatLike {
  category: string
  /** Monthly limit; null = none (no Soldi budget that month). */
  limit: number | null
  from: 'habit' | 'budget' | null
  /** Spend so far in the month; null = not in Soldi (no evidence). */
  spent: number | null
  allowed: number
  over: number
}

/** What the apps answer proved for one week (habits/habitMeasure.ts WeekEvidence). */
export interface AppsEvidenceLike {
  kind?: 'apps'
  verified: number
  apps: readonly MeasuredAppLike[]
  missing: readonly string[]
  /** Measured weeks: extensions per complete measured day (habits/habitMeasure.ts). */
  days?: Readonly<Record<string, number>>
}

/** What the Soldi totals proved for one week (habits/habitMoney.ts MoneyEvidence). */
export interface MoneyEvidenceLike {
  kind: 'money'
  month: string
  asOf: string
  day: number
  days: number
  /** Categories over their pro-rated share. */
  verified: number
  cats: readonly MeasuredCatLike[]
  missing: readonly string[]
  /** The largest overshoot, % of its share (HB1c). Absent in older callers. */
  overPct?: number
}

/** One week of a measured habit (habits/habitRecapData.ts MeasuredWeek). */
export interface MeasuredWeekLike {
  week: string
  manual: number
  evidence: AppsEvidenceLike | MoneyEvidenceLike | null
  slips: number | null
  hit: boolean | null
  /** Held only at the Minimo (HB1c). Absent in older callers. */
  atMinimo?: boolean
}

/** A measured habit over the period (habits/habitRecapData.ts MeasuredRecap). */
export interface MeasuredLike {
  kind: 'app-limits' | 'money'
  /** app-limits: daily minutes per app; money: monthly cents per category (null = the Soldi budget). */
  limits: readonly { app: string; minutes: number }[] | readonly { category: string; monthly: number | null }[]
  weeks: readonly MeasuredWeekLike[]
  manual: number
  verified: number
  verifiedWeeks: number
  hitWeeks: number
  unverifiedWeeks: number
}

/** One live Habits-page habit over a period (from the habit recap), for the exports. */
export interface LifeHabit {
  /** Habit id: stable across renames. Optional so older callers/tests stay valid. */
  id?: string
  emoji: string
  name: string
  /** 'avoid' = a "don't" habit: it counts slips, not done days. */
  avoid: boolean
  /** The Life Engine the habit feeds; null/absent = untagged. */
  engine?: LifeEngineKey | null
  /** Times per week (1-7; 7 = daily). Absent in older callers. */
  target?: number
  /** "Don't" habits: slips per week tolerated. */
  grace?: number
  /** Set only on experiment habits. */
  experiment?: HabitExperiment
  done: number
  floor: number
  /** Over days (past Pieno, a bonus; counted in `done` too). Absent in older callers. */
  over?: number
  /** The habit's Minimo and Pieno (habits/habitLevels.ts). Absent in older callers. */
  levels?: { minimo: HabitLevel | null; pieno: HabitLevel | null }
  /** The done days by level with their value: "Minimo (10 pagine) x1, Pieno (30 pagine) x3, Over (45 pagine) x1". */
  levelsText?: string
  skip: number
  fail: number
  /** Past, unmarked days. */
  empty: number
  /** Days of the period after today (current period only). */
  future?: number
  expected: number
  /** null when nothing was expected yet. True too when the period was held at the Minimo (atMinimo). */
  hit: boolean | null
  /** Weekly habits with a Minimo in days (HB1c): the days the Minimo asks over the period (habitRecapData). */
  weekMinimo?: number
  /** Held at the minimum ("al minimo"), not missed: a weekly habit below `expected` but at least
   *  `weekMinimo`; a "don't" habit counted per week with slips inside its grace; a measured habit with
   *  extensions within the allowance or spend within its +X%. */
  atMinimo?: boolean
  /** The Minimo the period was judged on (habitLevels.ts weekMinimoText): "≥1", "≤2", "≤10%". */
  minimoText?: string
  graceUsed: number
  /** Overshoot: taps above the goal over the period. */
  extra: number
  /** Reason label -> times, over rest days and misses (the Spock reasons of a habit). */
  reasons: Record<string, number>
  /** Measured ("complex") habits: checked against data; `hit` is then the measured verdict (null = unverified). */
  measured?: MeasuredLike
  /** Marked by data alone in this period (habits/habitAutomatic.ts, from 14/12/2026): no hand ticks. */
  automatic?: 'app-limits' | 'meal-diary' | 'sessions' | 'chat-reach'
  /** HB-AUTO2, 'chat-reach' only: the people reached over the period (the sum of its days, today's partial
   *  count included). */
  reachPeople?: number
  /** HB-AUTO B2: the habit's recorded changes whose day falls in the period (habits/habitVersions.ts), oldest
   *  first; `rebuilt` = reconstructed from Life. Absent when none. */
  changes?: readonly HabitChangeLike[]
}

/** One recorded change of a habit (habits/habitVersions.ts periodChanges). */
export interface HabitChangeLike {
  /** 'YYYY-MM-DD': the day it counts from. */
  day: string
  lines: readonly string[]
  note?: string
  rebuilt?: true
}

/** The fields of a recap row this module reads (habits/habitRecapData.ts RecapRow). */
export interface HabitRecapLike {
  habit: Pick<
    Habit,
    | 'id'
    | 'emoji'
    | 'name'
    | 'direction'
    | 'engine'
    | 'target'
    | 'perDay'
    | 'grace'
    | 'graceScope'
    | 'measureMealMin'
    | 'kind'
    | 'cycleStart'
    | 'cycleEnd'
    | 'verdict'
    | 'measure'
    | 'minimo'
    | 'pieno'
    | 'floor'
    | 'normal'
  >
  /** HB-AUTO B: the rules the period was judged by (its Monday's version), when they differ from `habit`. */
  judged?: HabitRecapLike['habit'] | undefined
  cells: readonly { state: string }[]
  done: number
  floor: number
  over?: number
  levels?: readonly { day: string; state: string; amount?: number | undefined }[]
  skip: number
  fail: number
  empty: number
  expected: number
  hit: boolean | null
  /** HB1c: the period's Minimo in days (weekly habits) and whether the period was held at it. */
  minimo?: number | undefined
  atMinimo?: boolean | undefined
  graceUsed: number
  extra: number
  reasons: Record<string, number>
  measured?: MeasuredLike | undefined
}

/** A recap row as a LifeHabit; `label` turns a stored reason into its display label. */
export function toLifeHabit(r: HabitRecapLike, label: (reason: string) => string = (s) => s): LifeHabit {
  // The rules the period was judged by (HB-AUTO B); id, name and emoji always today's.
  const h = r.judged ? { ...r.judged, id: r.habit.id, name: r.habit.name, emoji: r.habit.emoji } : r.habit
  const avoid = h.direction === 'avoid'
  const future = r.cells.filter((c) => c.state === 'future').length
  const minimoText = weekMinimoText(h, r.minimo)
  return {
    id: h.id,
    emoji: h.emoji,
    name: h.name,
    avoid,
    engine: isEngineKey(h.engine) ? h.engine : null,
    target: h.target ?? 7,
    ...(avoid ? { grace: h.grace ?? 0 } : {}),
    ...(h.kind === 'experiment'
      ? {
          experiment: {
            month: h.cycleStart ? h.cycleStart.slice(0, 7) : null,
            start: h.cycleStart ?? null,
            end: h.cycleEnd ?? null,
            verdict: h.verdict ?? null,
          },
        }
      : {}),
    done: r.done,
    floor: r.floor,
    ...(avoid
      ? {}
      : {
          over: r.over ?? 0,
          levels: habitLevels(h),
          levelsText: levelsBreakdown(h, r.levels ?? []),
        }),
    skip: r.skip,
    fail: r.fail,
    empty: r.empty,
    ...(future ? { future } : {}),
    expected: r.expected,
    hit: r.hit,
    ...(r.minimo !== undefined ? { weekMinimo: r.minimo } : {}),
    ...(r.atMinimo ? { atMinimo: true } : {}),
    ...(minimoText !== null ? { minimoText } : {}),
    graceUsed: r.graceUsed,
    extra: r.extra,
    reasons: Object.fromEntries(Object.entries(r.reasons).map(([k, n]) => [label(k), n])),
    ...(r.measured && h.measure ? { measured: r.measured } : {}),
  }
}

/** The tag shown next to a habit's name: its engine, "complex" when measured, and the experiment month if any. */
export function habitTag(h: Pick<LifeHabit, 'engine' | 'experiment' | 'measured'>): string {
  const parts = [h.engine ? engineLabel(h.engine) : 'no engine']
  if (h.measured) parts.push(h.measured.kind === 'money' ? 'complex: spending limits' : 'complex: app limits')
  if (h.experiment) {
    const e = h.experiment
    parts.push(`experiment${e.month ? ` for ${e.month}` : ''}${e.verdict ? `, verdict ${e.verdict}` : ''}`)
  }
  return `[${parts.join(' · ')}]`
}

/** "📖 Read [Mind]" / "🚭 X (don't) [Physical Health · experiment for 2026-11]". */
export function habitName(h: LifeHabit): string {
  return `${h.emoji} ${h.name}${h.avoid ? " (don't)" : ''} ${habitTag(h)}`
}

/** Why a measured week has no evidence. */
function unverifiedWhy(m: Pick<MeasuredLike, 'kind'>): string {
  return m.kind === 'money' ? 'no Soldi import in the last 7 days' : 'no top apps entered'
}

/** "al minimo (≥1)", "al minimo (≤2)", "al minimo (≤10%)": a period held at its Minimo (HB1c). */
function atMinimoText(h: Pick<LifeHabit, 'minimoText' | 'weekMinimo'>): string {
  const t = h.minimoText ?? (h.weekMinimo !== undefined ? `≥${h.weekMinimo}` : '')
  return t ? `al minimo (${t})` : 'al minimo'
}

export function habitVerdict(
  h: Pick<LifeHabit, 'hit' | 'measured' | 'atMinimo' | 'weekMinimo' | 'minimoText'>,
): string {
  if (h.hit === null) return h.measured ? `unverified (${unverifiedWhy(h.measured)})` : 'not started'
  if (h.atMinimo) return atMinimoText(h)
  return h.hit ? 'target hit' : 'target missed'
}

/** "App A 325m vs 280m allowed: +3; App B not in the top apps (no evidence)". */
function appsText(apps: readonly MeasuredAppLike[], onlyOver = false): string {
  return apps
    .filter((a) => !onlyOver || a.extensions > 0)
    .map((a) =>
      a.weekly === null
        ? `${a.app} not in the top apps (no evidence)`
        : `${a.app} ${a.weekly}m vs ${a.allowed}m allowed (${a.limit ? Math.round(a.allowed / a.limit) : 7} x ${a.limit}m)${a.extensions ? `: +${a.extensions}` : ''}`,
    )
    .join('; ')
}

/** "as of 12/12": the day a money week's spend is pro-rated to. */
const asOfText = (e: MoneyEvidenceLike) => `as of ${e.asOf.slice(8, 10)}/${e.asOf.slice(5, 7)}`

/** The measured part of a week line: ticked vs proven vs counted, or why it is unverified. */
function measuredWeekText(m: MeasuredWeekLike, kind: MeasuredLike['kind'], automatic = false): string {
  if (automatic && m.evidence && m.evidence.kind !== 'money' && m.evidence.days) {
    // An automatic week (from W51): the measured days are the marks.
    const days = Object.values(m.evidence.days)
    const over = days.filter((n) => n > 0).length
    return `automatic, measured ${days.length}/7 days: ${days.length - over} kept, ${over} over (${m.evidence.verified} extension${m.evidence.verified === 1 ? '' : 's'}); ${appsText(m.evidence.apps)}`
  }
  if (automatic && !m.evidence) return 'automatic: no measured day yet'
  if (!m.evidence) return `measured: unverified (${unverifiedWhy({ kind })}); ${m.manual} slips ticked`
  if (m.evidence.kind === 'money') {
    const e = m.evidence
    return `measured: ${m.manual} slips ticked, ${e.verified ? `${e.verified} categor${e.verified === 1 ? 'y' : 'ies'} over the pro-rated limit${e.overPct ? ` (+${e.overPct}% at most)` : ''}` : 'all categories within the pro-rated limit'} ${asOfText(e)} (${moneyCatsText(e)})`
  }
  return `measured: ${m.manual} slips ticked, verified at least ${m.evidence.verified} extensions, counted ${m.slips ?? m.manual} (${appsText(m.evidence.apps)})`
}

function reasonsText(h: LifeHabit): string {
  return Object.entries(h.reasons)
    .map(([r, n]) => `${r} x${n}`)
    .join(', ')
}

/** The weekly target as words: "target 5/week" or, for a "don't" habit, its slip limit. */
function targetText(h: LifeHabit): string {
  if (h.avoid) return `limit ${h.grace ?? 0} slip${h.grace === 1 ? '' : 's'}/week`
  return `target ${h.target ?? 7}/week${h.weekMinimo !== undefined ? `, minimo ${h.weekMinimo}` : ''}`
}

/** Done days with their levels: "5 done (Minimo (10 pagine) x1, Pieno (30 pagine) x4)"; a "don't" habit or
 *  an older caller without levels keeps "(n floor)". Never a bare ◐. */
function doneText(h: LifeHabit): string {
  // A weekly habit's plain days read "Fatto xN": nothing to add to "N done".
  const plain = h.levelsText === `${DONE_LABEL} x${h.done}`
  if (h.levelsText && !plain && (h.floor || h.over || hasMeasure(h))) return `${h.done} done (${h.levelsText})`
  return `${h.done} done${h.floor ? ` (${h.floor} floor)` : ''}`
}

const hasMeasure = (h: LifeHabit) => h.levels?.minimo?.value !== undefined || h.levels?.pieno?.value !== undefined

/** "dd/mm" of a day key. */
const ddmm = (day: string) => `${day.slice(8, 10)}/${day.slice(5, 7)}`

/** "Modifiche: 15/12 Tolleranza: 2 → 4 estensioni al giorno, Limite App A: 15' → 30' (nota: …); 17/12 Archiviata"
 *  for the habit's changes in the period; '' when none. Rebuilt ones say "(ricostruito da Life)". */
export function habitChangesText(changes: readonly HabitChangeLike[] | undefined): string {
  if (!changes?.length) return ''
  return `Modifiche: ${changes
    .map(
      (c) =>
        `${ddmm(c.day)} ${c.lines.join(', ') || 'nota'}${c.note ? ` (nota: ${c.note})` : ''}${c.rebuilt ? ' (ricostruito da Life)' : ''}`,
    )
    .join('; ')}`
}

/** The habit's changes as a sub-line under its export line ('' when none). */
function changesSubLine(h: LifeHabit): string {
  const t = habitChangesText(h.changes)
  return t ? `\n  - ${t}` : ''
}

/** One habit over a week, for the week export's `## Habits` section. */
export function weekHabitLine(h: LifeHabit): string {
  const parts = [
    doneText(h),
    `${h.skip} rest`,
    `${h.fail} ${h.avoid ? 'slipped' : 'missed'}${h.graceUsed ? ` (${h.graceUsed} within grace)` : ''}`,
    `${h.empty} unmarked`,
  ]
  if (h.future) parts.push(`${h.future} to come`)
  const reasons = reasonsText(h)
  const m = h.measured?.weeks[0]
  return `- ${habitName(h)}: ${parts.join(', ')} of 7 days; ${targetText(h)} (${h.expected} expected): ${h.hit === null ? (h.measured ? 'unverified' : 'not started') : h.atMinimo ? atMinimoText(h) : h.hit ? 'hit' : 'missed'}${m && h.measured ? `; ${measuredWeekText(m, h.measured.kind, h.automatic === 'app-limits')}` : ''}${h.automatic === 'meal-diary' ? '; automatic (diary)' : ''}${autoCountText(h, 'week')}${h.extra ? (h.avoid ? `; ${h.extra} slips past the limit` : `; ${h.extra} extra beyond the goal`) : ''}${reasons ? `; reasons: ${reasons}` : ''}${changesSubLine(h)}`
}

/** One habit over a month, for the month export's `## Habits` section. */
export function monthHabitLine(h: LifeHabit): string {
  const reasons = reasonsText(h)
  const auto =
    h.automatic === 'sessions' || h.automatic === 'chat-reach'
      ? autoCountText(h, 'month')
      : h.automatic
        ? `; automatic from 14/12 (${h.automatic === 'meal-diary' ? 'diary' : 'measured days'})`
        : ''
  return `- ${habitName(h)}: ${doneText(h)} of ${h.expected} expected, ${h.skip} rest, ${h.fail} ${h.avoid ? 'slipped' : 'missed'}${h.graceUsed ? ` (${h.graceUsed} within grace)` : ''}, ${h.empty} unmarked${h.extra ? (h.avoid ? `, ${h.extra} slips past the limit (negative overshoot)` : `, ${h.extra} extra beyond the goal`) : ''}; ${habitVerdict(h)}${h.measured ? `; ${measuredMonthText(h.measured)}` : ''}${reasons ? `; reasons: ${reasons}` : ''}${auto}${changesSubLine(h)}`
}

/** HB-AUTO2: "; automatic (Notion sessions)" / "; automatic (chats: 12 people over the week)"; '' otherwise. */
function autoCountText(h: LifeHabit, period: 'week' | 'month'): string {
  if (h.automatic === 'sessions') return '; automatic (Notion sessions)'
  if (h.automatic === 'chat-reach')
    return `; automatic (chats: ${h.reachPeople ?? 0} ${h.reachPeople === 1 ? 'person' : 'people'} over the ${period})`
  return ''
}

/** The measured part of a month line: weeks hit / verified, unverified apart, and the weeks over a limit. */
function measuredMonthText(m: MeasuredLike): string {
  if (m.kind === 'money') {
    const over = m.weeks.flatMap((w) =>
      w.evidence?.kind === 'money' && w.evidence.verified > 0
        ? [`${isoWeekLabel(w.week)} ${asOfText(w.evidence)} ${moneyCatsText(w.evidence, true)}`]
        : [],
    )
    return `measured weeks: ${m.hitWeeks} hit of ${m.verifiedWeeks} verified${m.unverifiedWeeks ? `, ${m.unverifiedWeeks} unverified (${unverifiedWhy(m)})` : ''}; ${m.manual} slips ticked${over.length ? `; over the limit: ${over.join(' | ')}` : ''}`
  }
  const over = m.weeks
    .filter((w) => w.evidence && w.evidence.verified > 0)
    .map((w) => `${isoWeekLabel(w.week)} ${w.evidence?.kind === 'money' ? '' : appsText(w.evidence!.apps, true)}`)
  return `measured weeks: ${m.hitWeeks} hit of ${m.verifiedWeeks} verified${m.unverifiedWeeks ? `, ${m.unverifiedWeeks} unverified (no top apps entered)` : ''}; ${m.manual} slips ticked, verified at least ${m.verified} extensions${over.length ? `; over the limit: ${over.join(' | ')}` : ''}`
}

/** A habit's week as a short total: "📖 Read 5/7 hit", "🚭 X 1 slip/limit 1 hit". */
export function weekHabitTotal(h: LifeHabit, partial: boolean): string {
  const m = h.measured?.weeks[0]
  const slips = m ? (m.slips ?? m.manual) : h.fail
  const proven = !m?.evidence
    ? ''
    : m.evidence.kind === 'money'
      ? ` (${m.evidence.verified} categor${m.evidence.verified === 1 ? 'y' : 'ies'} over)`
      : ` (at least ${m.evidence.verified} verified)`
  const count = h.avoid
    ? `${slips} slip${slips === 1 ? '' : 's'}${proven}/limit ${h.grace ?? 0}`
    : `${h.done}/${h.target ?? 7}`
  const verdict =
    m && !m.evidence
      ? 'unverified'
      : partial
        ? 'so far'
        : h.hit === null
          ? 'not started'
          : h.atMinimo
            ? atMinimoText(h)
            : h.hit
              ? 'hit'
              : 'missed'
  return `${h.emoji} ${h.name} ${count} ${verdict}`
}

/** The habits as the export JSON carries them. */
export function habitsForJson(habits: readonly LifeHabit[]) {
  return habits.map((h) => ({
    id: h.id ?? null,
    emoji: h.emoji,
    name: h.name,
    engine: h.engine ?? null,
    avoid: h.avoid,
    target: h.target ?? 7,
    ...(h.avoid ? { grace: h.grace ?? 0 } : {}),
    experiment: h.experiment ?? null,
    done: h.done,
    floor: h.floor,
    ...(h.levels
      ? {
          over: h.over ?? 0,
          minimo: h.levels.minimo,
          pieno: h.levels.pieno,
          levels: h.levelsText ?? '',
        }
      : {}),
    rest: h.skip,
    missed: h.fail,
    unmarked: h.empty,
    toCome: h.future ?? 0,
    expected: h.expected,
    hit: h.hit,
    ...(h.weekMinimo !== undefined ? { weekMinimo: h.weekMinimo } : {}),
    ...(h.minimoText !== undefined ? { minimoRule: h.minimoText, atMinimo: h.atMinimo ?? false } : {}),
    graceUsed: h.graceUsed,
    extra: h.extra,
    reasons: h.reasons,
    ...(h.automatic ? { automatic: h.automatic } : {}),
    ...(h.automatic === 'chat-reach' ? { reachPeople: h.reachPeople ?? 0 } : {}),
    ...(h.changes?.length ? { changes: h.changes } : {}),
    ...(h.measured
      ? {
          measure: {
            kind: h.measured.kind,
            limits: h.measured.limits,
            slipsTicked: h.measured.manual,
            verifiedMin: h.measured.verified,
            weeksVerified: h.measured.verifiedWeeks,
            weeksHit: h.measured.hitWeeks,
            weeksUnverified: h.measured.unverifiedWeeks,
            weeks: h.measured.weeks.map((w) => ({
              week: w.week,
              slipsTicked: w.manual,
              verified: w.evidence !== null,
              verifiedMin: w.evidence?.verified ?? null,
              counted: w.slips,
              hit: w.hit,
              ...(w.atMinimo !== undefined ? { atMinimo: w.atMinimo } : {}),
              ...(w.evidence?.kind === 'money' && w.evidence.overPct !== undefined
                ? { overPct: w.evidence.overPct }
                : {}),
              ...(w.evidence?.kind === 'money'
                ? { asOf: w.evidence.asOf, categories: w.evidence.cats }
                : { apps: w.evidence?.apps ?? [] }),
            })),
          },
        }
      : {}),
  }))
}

// --- ISO week -------------------------------------------------------------------

/** ISO 8601 week of the week starting on `monday`: { year, week } (the ISO year can differ near New Year). */
export function isoWeek(monday: string): { year: number; week: number } {
  const thursday = addDays(monday, 3)
  const [y, m, d] = thursday.split('-').map(Number) as [number, number, number]
  const t = Date.UTC(y, m - 1, d)
  const jan1 = Date.UTC(y, 0, 1)
  return { year: y, week: Math.floor((t - jan1) / 86_400_000 / 7) + 1 }
}

/** "2026-W47 (16/11)": the ISO week and the Monday as dd/mm. */
export function isoWeekLabel(monday: string): string {
  const { year, week } = isoWeek(monday)
  return `${year}-W${String(week).padStart(2, '0')} (${monday.slice(8, 10)}/${monday.slice(5, 7)})`
}

/** The Mondays whose week starts in the month 'YYYY-MM', up to `upTo` (a day key) when given. */
export function mondaysOf(month: string, upTo?: string): string[] {
  const out: string[] = []
  for (let d = `${month}-01`; d.startsWith(month); d = addDays(d, 1)) {
    if (upTo !== undefined && d > upTo) break
    const [y, m, dd] = d.split('-').map(Number) as [number, number, number]
    if (new Date(Date.UTC(y, m - 1, dd)).getUTCDay() === 1) out.push(d)
  }
  return out
}
