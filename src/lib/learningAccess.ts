import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo } from 'react'
import { db, type OutboxTable } from './db'
import { forgetLessonPlaces } from './lessonPlace'
import { supabase } from './sync'
import { useAuth } from './useAuth'
import { useOwner } from './useOwner'
import { resolveAccess, type CourseAccess } from '../projects/learning/engine/access'

// Learning per user and per course (L23). Two device-local facts, both in db.learningAccess (local-only, never
// synced, not in the backup):
//
//   * WHOSE learning rows this device holds. The learning_* tables are per user on the server (user_id =
//     auth.uid(), supabase/migrations/20261129130000_learning_per_user.sql) but the local Dexie rows carry no
//     user. The first account that syncs here adopts what is on the device (rows made signed out included, as
//     before); a DIFFERENT account signing in later first clears the local learning rows and their outbox
//     entries, so the previous user's progress is never pushed as the new user's. Her own copy is on the server
//     and comes back when she signs in again; only changes she never synced are lost (they could not be sent
//     without her session). Runs at sign-in, sync on or off (startLearningSync), and inside the learning
//     engine's lock (cloudSync beforeSync) before every flush and pull. The photo diary (learningSketches) is device-only and not touched.
//
//   * WHICH courses a guest was granted (learning_course_grants), cached per user so the course filter works
//     offline after the first signed-in fetch. Signed out and the owner see everything (engine/access.ts).

/** The synced learning tables' remotes (their outbox entries carry learning rows). */
export const LEARNING_REMOTES: ReadonlySet<OutboxTable> = new Set<OutboxTable>([
  'learning_quiz',
  'learning_cards',
  'learning_practice',
  'learning_checks',
  'learning_position',
  'learning_reviews',
])

const learningTables = () => [
  db.learningQuiz,
  db.learningCards,
  db.learningPractice,
  db.learningChecks,
  db.learningPosition,
  db.learningReviews,
]

const USER_ROW = 'user'
const grantsKey = (userId: string) => `grants:${userId}`

/**
 * Make the local learning rows `userId`'s before syncing them. 'same' = they already are; 'adopted' = nobody had
 * synced here yet, the rows on the device become this user's; 'cleared' = they were another user's and are gone
 * (rows and outbox entries, one transaction).
 */
export async function claimLearningRows(userId: string): Promise<'same' | 'adopted' | 'cleared'> {
  return db.transaction('rw', [...learningTables(), db.outbox, db.learningAccess], async () => {
    const mark = await db.learningAccess.get(USER_ROW)
    if (mark?.userId === userId) return 'same'
    if (mark) {
      for (const t of learningTables()) await t.clear()
      const seqs = (await db.outbox.toArray()).filter((e) => LEARNING_REMOTES.has(e.table)).map((e) => e.seq!)
      await db.outbox.bulkDelete(seqs)
      forgetLessonPlaces()
    }
    await db.learningAccess.put({ id: USER_ROW, userId, at: Date.now() })
    return mark ? 'cleared' : 'adopted'
  })
}

/** claimLearningRows for whoever is signed in; nothing when signed out (works offline: the session is stored). */
export async function claimForSession(): Promise<void> {
  const userId = supabase && (await supabase.auth.getSession()).data.session?.user.id
  if (userId) await claimLearningRows(userId)
}

/** The cached grants of `userId`, or undefined if they were never fetched on this device. */
export async function cachedGrants(userId: string): Promise<string[] | undefined> {
  return (await db.learningAccess.get(grantsKey(userId)))?.courses
}

export async function writeGrants(userId: string, courses: readonly string[]): Promise<void> {
  await db.learningAccess.put({
    id: grantsKey(userId),
    userId,
    courses: [...new Set(courses)].sort(),
    at: Date.now(),
  })
}

/**
 * Fetch the signed-in user's grants and cache them. Returns true when they changed. Any failure (offline, error,
 * the session switched meanwhile) keeps the cache as it is. The owner's own fetch simply returns no rows.
 */
export async function refreshGrants(): Promise<boolean> {
  if (!supabase) return false
  const session = (await supabase.auth.getSession()).data.session
  const userId = session?.user.id
  const email = session?.user.email?.toLowerCase()
  if (!userId || !email) return false
  const { data, error } = await supabase.from('learning_course_grants').select('course_id').eq('email', email)
  if (error || !Array.isArray(data)) return false
  if ((await supabase.auth.getSession()).data.session?.user.id !== userId) return false
  const next = [...new Set(data.map((r) => r.course_id).filter((c): c is string => typeof c === 'string'))].sort()
  const prev = await cachedGrants(userId)
  if (prev && prev.join(',') === next.join(',')) return false
  await writeGrants(userId, next)
  return true
}

/** Asks for the grants now; false when they are still unknown on this device (offline, or the request failed). */
export async function askGrants(): Promise<boolean> {
  const userId = supabase && (await supabase.auth.getSession()).data.session?.user.id
  if (!userId) return true
  await refreshGrants().catch(() => false)
  return (await cachedGrants(userId)) !== undefined
}

/** Refresh the grants now, on reconnect and on foreground while signed in; `onChange` after a change. */
export function startLearningAccess(onChange: () => void): () => void {
  if (!supabase || typeof window === 'undefined') return () => {}
  const run = () =>
    void refreshGrants()
      .then((changed) => changed && onChange())
      .catch(() => {})
  const onVisible = () => {
    if (document.visibilityState === 'visible') run()
  }
  run()
  window.addEventListener('online', run)
  document.addEventListener('visibilitychange', onVisible)
  return () => {
    window.removeEventListener('online', run)
    document.removeEventListener('visibilitychange', onVisible)
  }
}

/** The signed-in user's cached grants row: undefined while Dexie loads, null when none (or signed out). */
function useGrantsRow(userId: string | undefined) {
  return useLiveQuery(
    async () => (userId ? ((await db.learningAccess.get(grantsKey(userId))) ?? null) : null),
    [userId],
  )
}

/**
 * Which courses this viewer sees: everything signed out and for the owner, a guest's grants otherwise (cached,
 * so it works offline). undefined while it cannot tell yet: show nothing rather than flash every course.
 */
export function useCourseAccess(): CourseAccess | undefined {
  const session = useAuth()
  const owner = useOwner()
  const userId = session?.user.id
  const row = useGrantsRow(userId)
  const signedIn = session === undefined ? undefined : session !== null
  // `row` matters only through these two, so a re-read of the same grants keeps the same object.
  const loading = row === undefined
  const key = row?.courses?.join(',')
  return useMemo(() => {
    if (signedIn && owner !== true && loading) return undefined
    return resolveAccess({ signedIn, owner, grants: key === undefined ? undefined : key ? key.split(',') : [] })
  }, [signedIn, owner, key, loading])
}

/** Whether a signed-in guest holds at least one Learning grant (cached): Learning then shows on her home grid. */
export function useHasLearningGrants(): boolean {
  const session = useAuth()
  const row = useGrantsRow(session?.user.id)
  return (row?.courses?.length ?? 0) > 0
}
