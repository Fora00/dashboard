import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type HeadsAnswer, type HeadsCardState, type HeadsRound } from '../../lib/db'
import { loadContent } from './content'
import { decide, pickRound } from './round'
import type { HeadsContent } from './types'

// Reads and writes of Heads, on this device only (no sync in the trial).

export interface HeadsData {
  content: HeadsContent
  round: HeadsRound
  states: Map<string, HeadsCardState>
  answers: HeadsAnswer[]
}

/** Today's round, picked and stored at the first opening of the day. Two tabs opening together agree on one. */
async function ensureRound(content: HeadsContent, today: string): Promise<void> {
  await db.transaction('rw', db.headsRounds, db.headsCards, db.headsAnswers, async () => {
    if (await db.headsRounds.get(today)) return
    const pick = pickRound(content, await db.headsCards.toArray(), await db.headsAnswers.toArray(), today)
    await db.headsRounds.put({ day: today, ...pick, updatedAt: Date.now() })
  })
}

/** undefined while loading; 'error' when the content could not be read. */
export function useHeads(today: string): HeadsData | 'error' | undefined {
  const [content, setContent] = useState<HeadsContent | 'error'>()
  useEffect(() => {
    let live = true
    loadContent()
      .then(async (c) => {
        await ensureRound(c, today)
        if (live) setContent(c)
      })
      .catch(() => live && setContent('error'))
    return () => {
      live = false
    }
  }, [today])
  const rows = useLiveQuery(
    async () => ({
      round: await db.headsRounds.get(today),
      states: await db.headsCards.toArray(),
      answers: await db.headsAnswers.toArray(),
    }),
    [today],
  )
  if (content === 'error') return 'error'
  if (!content || !rows?.round) return undefined
  return {
    content,
    round: rows.round,
    states: new Map(rows.states.map((s) => [s.id, s])),
    answers: rows.answers.sort((a, b) => a.day.localeCompare(b.day)),
  }
}

export async function decideCard(id: string, keep: boolean, today: string): Promise<void> {
  await db.transaction('rw', db.headsCards, async () => {
    const before = await db.headsCards.get(id)
    // A second tap the same day changes the decision, it does not move the card on twice.
    if (before?.day === today && (before.state === 'kept') === keep) return
    await db.headsCards.put(decide(id, keep, before, today, Date.now()))
  })
}

export async function answerDilemma(dilemmaId: string, choiceId: string, today: string): Promise<void> {
  await db.headsAnswers.put({ id: `${dilemmaId}:${today}`, dilemmaId, choiceId, day: today, updatedAt: Date.now() })
}
