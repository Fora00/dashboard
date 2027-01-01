import type { HeadsAnswer, HeadsCardState } from '../../lib/db'
import { daysBetween } from '../../lib/dates'
import { schedule } from '../learning/engine/review'
import { CARD_HEADS, type Dilemma, type HeadsCard, type HeadsContent } from './types'

// The daily round: 4 cards + 1 dilemma, then it is over. Pure: the page stores the picked round, so it stays the same
// all day whatever is kept or skipped meanwhile.

export const ROUND_CARDS = 4
/** Of the 4, at most these come back from the kept ones while there are new cards. */
const ROUND_RETURNS = 2
/** A dilemma can be taken again after this many days, to compare the two choices. */
export const DILEMMA_AGAIN_DAYS = 90

export interface RoundPick {
  cards: string[]
  dilemma: string | null
}

export function pickRound(
  content: HeadsContent,
  states: readonly HeadsCardState[],
  answers: readonly HeadsAnswer[],
  today: string,
): RoundPick {
  const byId = new Map(states.map((s) => [s.id, s]))
  const due = content.cards
    .filter((c) => byId.get(c.id)?.state === 'kept' && byId.get(c.id)!.due <= today)
    .sort((a, b) => byId.get(a.id)!.due.localeCompare(byId.get(b.id)!.due))
  const fresh = freshInTurn(content.cards, byId)
  const back = due.slice(0, Math.max(ROUND_RETURNS, ROUND_CARDS - fresh.length))
  const cards = [...back, ...fresh].slice(0, ROUND_CARDS).map((c) => c.id)
  return { cards, dilemma: pickDilemma(content.dilemmas, answers, today) }
}

/** Unseen cards, one head after the other, starting from the head seen least; inside a head, the order of its file. */
function freshInTurn(cards: readonly HeadsCard[], byId: ReadonlyMap<string, HeadsCardState>): HeadsCard[] {
  const queues = CARD_HEADS.map((head) => {
    const own = cards.filter((c) => c.head === head)
    const fresh = own.filter((c) => !byId.has(c.id))
    return { seen: own.length - fresh.length, fresh }
  }).sort((a, b) => a.seen - b.seen)
  const out: HeadsCard[] = []
  for (let i = 0; queues.some((q) => i < q.fresh.length); i++) {
    for (const q of queues) if (q.fresh[i]) out.push(q.fresh[i]!)
  }
  return out
}

function pickDilemma(dilemmas: readonly Dilemma[], answers: readonly HeadsAnswer[], today: string): string | null {
  const last = new Map<string, string>()
  for (const a of answers) if (a.day > (last.get(a.dilemmaId) ?? '')) last.set(a.dilemmaId, a.day)
  const unseen = dilemmas.find((d) => !last.has(d.id))
  if (unseen) return unseen.id
  const again = dilemmas
    .filter((d) => daysBetween(last.get(d.id)!, today) >= DILEMMA_AGAIN_DAYS)
    .sort((a, b) => last.get(a.id)!.localeCompare(last.get(b.id)!))
  return again[0]?.id ?? null
}

/** A kept card comes back after 3, 7, 21, 60 and 120 days (Learning's review steps); a skipped one never. */
export function decide(
  id: string,
  keep: boolean,
  before: HeadsCardState | undefined,
  today: string,
  now: number,
): HeadsCardState {
  if (!keep) return { id, state: 'skipped', step: 0, due: today, day: today, updatedAt: now }
  const next = schedule(before?.state === 'kept' ? before.step : 0, 'easy', today)
  return { id, state: 'kept', ...next, day: today, updatedAt: now }
}
