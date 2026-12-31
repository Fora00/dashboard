import { readJSON, removeKey, writeJSON } from './safeStorage'

// The heading you had reached in each Learning lesson, by its position in the lesson. On this device only: it is a
// scroll position, and the synced position (learningSync.ts setPosition) already says which module and tab.
// Forgotten with the course's progress, and when the rows of the device change hands.

const KEY = 'learning.lesson-place'

type Places = Record<string, number>

const clean = (raw: unknown): Places =>
  raw && typeof raw === 'object'
    ? Object.fromEntries(Object.entries(raw).filter(([, n]) => Number.isInteger(n) && (n as number) >= 0))
    : {}

const read = () => readJSON<Places>(KEY, clean, {})

/** The heading to go back to, or undefined for the top. */
export const lessonPlace = (courseId: string, moduleId: string): number | undefined => read()[`${courseId}:${moduleId}`]

/** `heading` undefined = back at the top. */
export function setLessonPlace(courseId: string, moduleId: string, heading: number | undefined): void {
  const places = read()
  const key = `${courseId}:${moduleId}`
  if (places[key] === heading) return
  if (heading === undefined) delete places[key]
  else places[key] = heading
  writeJSON(KEY, places)
}

/** Forgets one course's places, or all of them. */
export function forgetLessonPlaces(courseId?: string): void {
  if (courseId === undefined) return removeKey(KEY)
  writeJSON(KEY, Object.fromEntries(Object.entries(read()).filter(([k]) => !k.startsWith(`${courseId}:`))))
}
