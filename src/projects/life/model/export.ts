import type { LifeAnswer, LifeEngineWeek, LifeEntry, LifePlan, LifeQuestion, MealEntry } from '../../../lib/db'
import type { PlannedEvent } from '../../events/types'
import { engineExportLines, weekAttention } from './attentionView.ts'
import { withCheckinIds } from './checkinIds.ts'
import { dayKey, weekDays } from './dates.ts'
import { parseApps } from '../../../lib/appUsage.ts'
import { fenceFor } from './fence.ts'
import { habitsForJson, isoWeekLabel, weekHabitLine, type LifeHabit } from './habits.ts'
import { describeLearningActivity, type LearningWeek } from './learning.ts'
import { summarizeMealsWeek } from './meals.ts'
import { SCREEN_QUESTIONS } from './screenTime.ts'
import { summarizeWeek } from './summary.ts'
import { summarizeUpgrades, upgradesForExport } from './upgrades.ts'
import { notesMarkdown } from './notes.ts'

// --- Export ---------------------------------------------------------------------

const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function formatAnswer(q: LifeQuestion | undefined, a: LifeAnswer): string {
  if (a === null) return '—'
  if (typeof a === 'boolean') return a ? 'yes' : 'no'
  if (q?.type === 'scale5') return `${a}/5`
  if (q?.type === 'apps')
    return (
      parseApps(a)
        .map((r) => `${r.app} ${r.minutes}m`)
        .join(', ') || '—'
    )
  if (q?.type === 'duration' && typeof a === 'number') {
    const h = Math.floor(a / 60)
    const m = a % 60
    return h && m ? `${h}h ${m}m` : h ? `${h}h` : `${m}m`
  }
  return String(a)
}

/** The kinds that live across weeks and ride along in every export: habit ideas, the Upgrade list, notes for later. */
const ACROSS_WEEKS: ReadonlySet<LifeEntry['kind']> = new Set(['idea', 'upgrade', 'note'])

/** The entries a week's export reads: its own, plus the lists that live across weeks (an open note of an
 *  earlier week still has to reach /settimana). */
export function exportEntries(all: readonly LifeEntry[], week: string): LifeEntry[] {
  return all.filter((e) => e.week === week || ACROSS_WEEKS.has(e.kind))
}

/** Markdown for the week: focus, the live Habits-page habits (when given), Sunday, check-ins,
 *  tasks, food (the meal diary's entries of the week, when given), entries removed from the plan, and the raw JSON in a <details>
 *  block. `today` (a day key) only marks overdue check-ins. `engineWeek` is the week's own engine
 *  history row: the only source of its engine shares, the plan's are the weeks before (RV10). */
export function buildExportMarkdown(
  planIn: LifePlan,
  entries: readonly LifeEntry[],
  today: string = dayKey(new Date()),
  meals: readonly MealEntry[] = [],
  savedEvents: {
    /** Next week's, from events' own reader (events/planned.ts plannedBetween). */
    events: readonly PlannedEvent[]
    favouriteCategories: readonly string[]
  } = {
    events: [],
    favouriteCategories: [],
  },
  learning: LearningWeek | null = null,
  habits: readonly LifeHabit[] = [],
  engineWeek: LifeEngineWeek | null = null,
): string {
  const plan = withCheckinIds(planIn)
  const s = summarizeWeek(plan, entries, today)
  const mine = entries.filter((e) => e.week === plan.week)
  // ISO week + Monday first, so /settimana can name the saved file without computing it.
  const out: string[] = [`# Life week ${isoWeekLabel(plan.week)} · Week of ${plan.week}`, '']
  // When it was done: the local day the keyed entry was last written on.
  const doneOn = (kind: LifeEntry['kind'], ref: string): string => {
    const e = mine.find((x) => x.kind === kind && x.ref === ref)
    return e ? ` (${DAY_NAMES[(new Date(`${e.day}T12:00:00Z`).getUTCDay() + 6) % 7]} ${e.day})` : ''
  }

  if (plan.focus.length) {
    out.push('## Focus', '')
    for (const f of plan.focus)
      out.push(
        s.focusCancelled.has(f.id)
          ? `- [-] ${f.title} (cancelled)`
          : `- [${s.focusDone.has(f.id) ? 'x' : ' '}] ${f.title}${s.focusDone.has(f.id) ? doneOn('focus', f.id) : ''}`,
      )
    out.push('')
  }

  if (s.playbook) {
    const pb = plan.playbook!
    out.push('## Playbook', '')
    out.push(`- Section: ${oneLine(pb.section)}`, `- Practice: ${oneLine(pb.practice)}`)
    if (pb.plan) out.push(`- Plan: ${oneLine(pb.plan)}`)
    if (pb.minimo && pb.pieno) {
      const pieno = new Set(s.playbook.entries.filter((e) => e.value.level === 'pieno').map((e) => e.day)).size
      out.push(`- Minimo: ${oneLine(pb.minimo)}`, `- Pieno: ${oneLine(pb.pieno)}`)
      out.push(`- Days: ${s.playbook.days.length}/7 (Pieno ${pieno}, Minimo ${s.playbook.days.length - pieno})`)
    }
    const uses = s.playbook.total
    out.push(
      `- Uses: ${uses}${uses ? ` (${s.playbook.days.map((d) => `${DAY_NAMES[weekDays(plan.week).indexOf(d)] ?? ''} ${d}`.trim()).join(', ')})` : ''}`,
    )
    // One line per day: that day's notes collapsed together.
    for (const d of s.playbook.days) {
      const notes = s.playbook.entries
        .filter((e) => e.day === d && e.value.note?.trim())
        .map((e) => oneLine(e.value.note!))
      if (notes.length) out.push(`  - ${d}: ${notes.join(' · ')}`)
    }
    out.push('')
  }

  out.push(...engineExportLines(plan, engineWeek))

  if (habits.length) {
    out.push('## Habits (live, from the Habits page)', '')
    for (const h of habits) out.push(weekHabitLine(h))
    out.push('')
  }

  if (plan.sundayCheck.length) {
    out.push('## Sunday check', '')
    for (const q of plan.sundayCheck) out.push(`- ${q.label}: ${formatAnswer(q, s.answers.get(q.id) ?? null)}`)
    out.push('')
  }

  if (plan.recap?.length) {
    out.push('## Recap', '')
    for (const r of plan.recap) out.push(`- ${recapLine(r)}`)
    out.push('')
  }

  const notes = notesMarkdown(entries, 'settimana')
  if (notes) out.push(notes)

  const upgrades = summarizeUpgrades(entries, plan.week)
  if (upgrades.openCount || upgrades.doneThisWeek.length || upgrades.droppedThisWeek.length) {
    const line = (e: (typeof upgrades.quick)[number]) => `  - ${oneLine(e.value.text)} (added ${e.week})`
    out.push('## Upgrade list', '')
    if (upgrades.quick.length) out.push('- Open, quick:', ...upgrades.quick.map(line))
    if (upgrades.big.length) out.push('- Open, bigger:', ...upgrades.big.map(line))
    if (upgrades.doneThisWeek.length)
      out.push(
        '- Done this week:',
        ...upgrades.doneThisWeek.map(
          (e) => `  - ${oneLine(e.value.text)} (${e.value.size}, ${e.value.doneAt ?? e.day})`,
        ),
      )
    if (upgrades.droppedThisWeek.length)
      out.push('- Dropped this week:', ...upgrades.droppedThisWeek.map((e) => `  - ${oneLine(e.value.text)}`))
    out.push('')
  }

  if (s.screen.size) {
    out.push('## Screen time', '')
    for (const q of SCREEN_QUESTIONS) {
      if (s.screen.has(q.id)) out.push(`- ${q.label}: ${formatAnswer(q, s.screen.get(q.id) ?? null)}`)
    }
    out.push('')
  }

  if (s.checkins.length) {
    out.push('## Check-ins', '')
    for (const c of s.checkins) {
      const flag = c.overdue ? ' (overdue)' : ''
      const note = c.note ? ` — ${oneLine(c.note)}` : ''
      out.push(
        `- [${c.done ? 'x' : ' '}] ${c.checkin.date} ${c.checkin.label}${flag}${c.done ? doneOn('checkin', c.checkin.id) : ''}${note}`,
      )
    }
    out.push('')
  }

  if (plan.tasks.length) {
    out.push('## Tasks', '')
    for (const t of plan.tasks) {
      out.push(
        `- ${t.title}${s.sentTaskIds.has(t.id) ? ` (sent to Things${doneOn('sent', t.id).replace(' (', ', ').replace(')', '')})` : ''}`,
      )
    }
    out.push('')
  }

  const food = summarizeMealsWeek(meals, plan.week, today)
  if (food.days.length) {
    const approx = food.approximate ? '≈ ' : ''
    out.push('## Food', '')
    if (food.average) {
      const a = food.average
      out.push(
        `- Average over ${food.fullDays} full day${food.fullDays === 1 ? '' : 's'}: ${approx}${a.kcal} kcal · P ${a.proteinG} · C ${a.carbsG} · F ${a.fatG}`,
      )
    } else {
      out.push(
        food.days.some((d) => d.totals.counted > 0)
          ? '- No average: no finished day has calories on every entry'
          : '- Entries logged, no calories or macros entered',
      )
    }
    for (const d of food.days) {
      const t = d.totals
      const label = DAY_NAMES[weekDays(plan.week).indexOf(d.day)] ?? d.day
      const sum = t.counted
        ? `${t.approximate ? '≈ ' : ''}${t.kcal} kcal · P ${t.proteinG} · C ${t.carbsG} · F ${t.fatG}${t.uncounted ? ` (${t.uncounted} without values)` : ''}`
        : 'no values'
      out.push(`- ${label} ${d.day}: ${sum}`)
      for (const m of d.entries) {
        const kcal = m.kcal === null ? '' : ` — ${m.estimated ? '≈ ' : ''}${m.kcal} kcal`
        out.push(`  - ${m.meal}: ${oneLine(m.text)}${m.weighed ? ' (weighed)' : ''}${kcal}`)
      }
    }
    out.push('')
  }

  if (learning?.courses.length) {
    out.push('## Learning', '')
    for (const c of learning.courses) {
      out.push(
        `- ${c.emoji ? `${c.emoji} ` : ''}${c.title}: ${c.noProgress ? '' : c.percent === null ? 'progress not available (course not on this device) · ' : `${c.percent}% overall (${c.done}/${c.total}) · `}this week: ${describeLearningActivity(c)}${c.days.length ? ` on ${c.days.length} day${c.days.length === 1 ? '' : 's'}` : ''}`,
      )
      if (c.next) out.push(`  - next: ${c.next.title} (${c.next.percent}%)`)
    }
    out.push('')
  }

  const saved = savedEvents
  if (saved.events.length || saved.favouriteCategories.length) {
    out.push('## Saved events next week', '')
    for (const { event: e, state, at, timed, notice } of saved.events) {
      const day = at.slice(0, 10)
      const dow = DAY_NAMES[(new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7]
      const time = timed ? ` ${at.slice(11, 16)}` : ''
      const where = [e.venue, e.city].filter(Boolean).join(', ')
      const flags = [
        state === 'going' && 'going',
        notice === 'cancelled' && 'CANCELLED',
        notice === 'unlisted' && 'no longer listed, check',
      ].filter(Boolean)
      out.push(
        `- ${dow} ${day}${time} · ${oneLine(e.title)}${where ? ` — ${oneLine(where)}` : ''}${flags.map((f) => ` [${f}]`).join('')}`,
      )
    }
    if (saved.favouriteCategories.length) out.push(`Favourite categories: ${saved.favouriteCategories.join(', ')}`)
    out.push('')
  }

  if (s.removed.length) {
    out.push('## Removed from plan', '')
    for (const e of s.removed) out.push(`- ${describeRemoved(e)} (removed from plan)`)
    out.push('')
  }

  // Trackers are retired (2026-12-01): the plan goes out without them, and
  // their +1s, Spock whys and ideas stay stored but are never exported
  // (upgrades and streaks have their own sections; the other old kinds none).
  const NOT_IN_JSON: readonly LifeEntry['kind'][] = ['tracker', 'why', 'idea', 'upgrade', 'streak', 'chore', 'note']
  const json = {
    plan: {
      ...plan,
      trackers: [],
      sundayCheck: plan.sundayCheck.map(({ tracker: _tracker, ...q }) => q),
      ...(plan.engines
        ? { engines: { ...plan.engines, attention: weekAttention(plan, engineWeek).shares ?? {} } }
        : {}),
    },
    entries: mine
      .filter((e) => !NOT_IN_JSON.includes(e.kind))
      .slice()
      .sort((a, b) => a.createdAt - b.createdAt)
      // `at` is the moment it was first logged (ISO, UTC), `day` the local day.
      .map(({ kind, ref, day, value, createdAt }) => ({
        kind,
        ref,
        day,
        at: new Date(createdAt).toISOString(),
        value,
      })),
    // Present only when the diary has entries this week.
    ...(food.days.length
      ? {
          meals: food.days.flatMap((d) =>
            d.entries.map(({ day, meal, text, weighed, mood, grams, kcal, proteinG, carbsG, fatG, estimated }) => ({
              day,
              meal,
              text,
              weighed: weighed === true,
              mood: mood ?? null,
              grams,
              kcal,
              proteinG,
              carbsG,
              fatG,
              estimated,
            })),
          ),
        }
      : {}),
    // Present only when the Habits page has live habits.
    ...(habits.length ? { habits: habitsForJson(habits) } : {}),
    // Present only when the Upgrade list has something to say (open items, done/dropped this week).
    ...(upgrades.openCount || upgrades.doneThisWeek.length || upgrades.droppedThisWeek.length
      ? { upgrades: upgradesForExport(upgrades) }
      : {}),
    // Present only when there are saved events next week.
    ...(saved.events.length
      ? {
          savedEvents: saved.events.map(({ event: e, state, at, notice }) => ({
            id: e.id,
            title: e.title,
            // `at` is the occurrence in the week: of a series, that date and not the first one.
            at,
            start: e.start,
            end: e.end,
            allDay: e.allDay,
            city: e.city,
            venue: e.venue,
            url: e.url,
            category: e.category,
            state,
            ...(notice ? { notice } : {}),
          })),
        }
      : {}),
  }
  const jsonText = JSON.stringify(json, null, 2)
  const fence = fenceFor(jsonText)
  out.push('<details>', '<summary>JSON</summary>', '', `${fence}json`, jsonText, fence, '', '</details>', '')
  return out.join('\n')
}

function recapLine(r: NonNullable<LifePlan['recap']>[number]): string {
  const parts: string[] = []
  if (r.weeks) parts.push(`${r.weeks.map((w) => `${w.done}/${w.of}`).join(', ')} (oldest to newest)`)
  if (r.returns !== undefined) parts.push(`${r.returns} return${r.returns === 1 ? '' : 's'}`)
  if (r.points?.length) {
    const first = r.points[0]!.value
    const last = r.points[r.points.length - 1]!.value
    parts.push(`${first} → ${last}${r.unit ? ` ${r.unit}` : ''}`)
  }
  if (r.criterion) parts.push(`${r.criterion.text}: ${r.criterion.met} of ${r.criterion.of}`)
  if (r.closed) parts.push('closed on purpose')
  return `${r.label}: ${parts.join(' · ')}`
}

/** A note on one Markdown list line (newlines would break the list). */
function oneLine(s: string): string {
  return s.trim().replace(/\s*\n+\s*/g, ' / ')
}

function describeRemoved(e: LifeEntry): string {
  switch (e.kind) {
    case 'tracker':
      return `tracker ${e.ref}: +1 on ${e.day}`
    case 'focus':
      return `focus ${e.ref}: done`
    case 'sunday':
      return `Sunday ${e.ref}: ${formatAnswer(undefined, e.value.answer)}`
    case 'sent':
      return `task ${e.ref}: sent to Things`
    case 'playbook':
      return `playbook: used on ${e.day}${e.value.note?.trim() ? ` — ${oneLine(e.value.note)}` : ''}`
    case 'why':
      return `why not ${e.ref}: ${oneLine(e.value.reason)}`
    case 'upgrade':
      return `upgrade: ${oneLine(e.value.text)}`
    case 'streak':
      return `streak ${e.ref}: ${oneLine(e.value.name)}`
    case 'chore':
      return e.ref // retired: summarizeWeek never lists these old rows
    case 'idea':
      return `idea ${e.ref}: ${oneLine(e.value.text)}`
    case 'note':
      return `note for /${e.value.target === 'mese' ? 'month' : 'settimana'}: ${oneLine(e.value.text)}`
    case 'checkin': {
      const parts = [e.value.done ? 'done' : null, e.value.note?.trim() ? oneLine(e.value.note) : null]
      return `check-in ${e.ref}: ${parts.filter(Boolean).join(' — ')}`
    }
  }
}
