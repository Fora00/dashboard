import { usePersistedState } from '../../lib/safeStorage'

// 👍 / 👎 on exercises (ES15). A 👎 takes the exercise off the list until it is brought back. Kept on this device
// only (localStorage), so it works the same in the solo app, signed out and offline.

export type Vote = 'up' | 'down'
export type Votes = Readonly<Record<string, Vote>>

export function sanitizeVotes(raw: unknown): Votes {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return {}
  return Object.fromEntries(Object.entries(raw).filter((e): e is [string, Vote] => e[1] === 'up' || e[1] === 'down'))
}

/** The same vote again takes it back. */
export function toggleVote(votes: Votes, id: string, vote: Vote): Votes {
  const { [id]: before, ...rest } = votes
  return before === vote ? rest : { ...rest, [id]: vote }
}

export const VOTES_KEY = 'dashboard:esercizi-votes'
export const useVotes = () => usePersistedState<Votes>(VOTES_KEY, {}, sanitizeVotes)
