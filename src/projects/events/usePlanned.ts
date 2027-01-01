import { useLiveQuery } from 'dexie-react-hooks'
import { loadMarked } from './loadMarked'
import { goingOn, plannedBetween } from './planned'
import type { PlannedEvent } from './types'

// Live reads of planned.ts for the other projects. Dexie only: signed out and offline too.

/** Saved and "Ci vado" events from day `from` to day `to`; undefined while loading. */
export function usePlannedEvents(from: string, to: string): PlannedEvent[] | undefined {
  return useLiveQuery(
    async () => plannedBetween((await loadMarked(Date.now(), { likes: true })).marked, from, to),
    [from, to],
  )
}

/** The "Ci vado" events of `day`, or the ones only saved; undefined while loading. */
export function useGoingOn(day: string, state: PlannedEvent['state'] = 'going'): PlannedEvent[] | undefined {
  return useLiveQuery(
    async () => goingOn((await loadMarked(Date.now(), { likes: true })).marked, day, state),
    [day, state],
  )
}
