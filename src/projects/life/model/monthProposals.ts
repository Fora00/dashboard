// OF6: a draft "salire / restare / scendere / chiudere" per live habit, from the month's weekly
// totals, so the Mese page and the month export say what /month would start from. A draft only:
// it never changes a habit. Pure. Below 2 complete weeks the call is only a hint ("indizio").
import type { LifeHabit } from './habits.ts'
import { isoWeekLabel } from './habits.ts'
import type { MonthHabitWeek } from './month.ts'

export type ProposalVerdict = 'sali' | 'resta' | 'scendi' | 'chiudi'

export interface MonthProposal {
  key: string
  emoji: string
  name: string
  verdict: ProposalVerdict
  /** Only a hint: fewer than 2 complete weeks with a verdict. */
  hint: boolean
  /** One line with the numbers behind the call. */
  why: string
}

export const VERDICT_IT: Record<ProposalVerdict, string> = {
  sali: 'Salire',
  resta: 'Restare',
  scendi: 'Scendere',
  chiudi: 'Chiudere',
}

const keyOf = (h: Pick<LifeHabit, 'id' | 'name'>) => h.id ?? h.name
/** A missed week with no mark at all. A week that asked nothing (not born yet) or without data proves nothing. */
const noLog = (h: LifeHabit) => h.hit === false && h.done === 0 && h.fail === 0 && h.skip === 0

export function monthProposals(
  habits: readonly LifeHabit[],
  weeks: readonly MonthHabitWeek[],
  prevMonth: readonly LifeHabit[] = [],
): MonthProposal[] {
  const prev = new Map(prevMonth.map((h) => [keyOf(h), h]))
  return habits.map((h) => {
    const k = keyOf(h)
    const mine = weeks
      .filter((w) => !w.partial)
      .flatMap((w) => {
        const x = w.habits.find((y) => keyOf(y) === k)
        return x ? [{ week: w.week, h: x }] : []
      })
    const judged = mine.map((m) => m.h).filter((x) => x.hit !== null)
    const hits = judged.filter((x) => x.hit).length
    const last2 = mine.slice(-2)
    const p = prev.get(k)
    const before = p && p.expected > 0 ? ` (mese prima ${p.done}/${p.expected})` : ''
    const count = h.avoid ? `${h.fail} sgarri nel mese` : `${h.done}/${h.expected} nel mese`
    let verdict: ProposalVerdict
    if (last2.length === 2 && last2.every((m) => noLog(m.h))) verdict = 'chiudi'
    else if (judged.length >= 1 && hits === judged.length) verdict = 'sali'
    else if (judged.length >= 1 && hits < judged.length / 2) verdict = 'scendi'
    else verdict = 'resta'
    const why =
      verdict === 'chiudi'
        ? `nessun segno nelle ultime 2 settimane (${last2.map((m) => isoWeekLabel(m.week).split(' ')[0]).join(', ')})`
        : `${judged.length ? `obiettivo centrato ${hits} di ${judged.length} settimane` : 'nessuna settimana completa ancora'} · ${count}${before}`
    return { key: k, emoji: h.emoji, name: h.name, verdict, hint: judged.length < 2 && verdict !== 'chiudi', why }
  })
}

/** The `## Draft proposals` section of the month export (empty string when there is nothing). */
export function proposalsMarkdown(props: readonly MonthProposal[]): string {
  if (!props.length) return ''
  return [
    '## Draft proposals (bozza, decidi tu; from the weekly targets)',
    ...props.map(
      (p) => `- ${p.emoji} ${p.name}: ${VERDICT_IT[p.verdict].toLowerCase()}${p.hint ? ' (indizio)' : ''}; ${p.why}`,
    ),
    '',
  ].join('\n')
}
