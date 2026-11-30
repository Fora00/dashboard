import { enginesFor } from './engines'
import { refreshGrants } from './learningAccess'
import { enableSyncOnJoin } from './syncSwitch'

// Per-project invite links (#/join/p/<token>). The token is the project's
// share_token in public.project_invites (owner-only; handed out by the
// project_invite_token RPC). See supabase/migrations/20260930150000_project_invites.sql.

export const APP_URL = 'https://fora00.github.io/dashboard/'

/** Same page for a project's single link and for a Learning per-course link (learning_invites). */
export function projectInviteUrl(token: string): string {
  return `${APP_URL}#/join/p/${token}`
}

export function projectUrl(path: string): string {
  return `${APP_URL}#${path}`
}

export { shareOrCopy } from './share'

// Right after a guest joins a project, kick its engines (lib/engines.ts) so
// the newly visible rows arrive without waiting for the next
// reconnect/foreground. The engine's cycle guard makes a call during an
// in-flight cycle a no-op, so the kick runs twice (see syncProjectAfterJoin).
// local-transfer has no engine: it lists remote files when its page mounts.
const beforeJoinSync: Record<string, () => Promise<unknown>> = {
  // The link's courses: fetch the new grants first (the course filter reads them), then pull their rows.
  learning: refreshGrants,
}

function syncAfterJoin(projectId: string): (() => Promise<void>) | undefined {
  const list = enginesFor(projectId)
  if (list.length === 0) return undefined
  return async () => {
    await beforeJoinSync[projectId]?.()
    await Promise.all(list.map((e) => e.syncNow()))
  }
}

export function syncProjectAfterJoin(projectId: string): void {
  // Joining is asking for the shared data: sync on unless already chosen (SY1).
  void enableSyncOnJoin(projectId).catch(() => {})
  const run = syncAfterJoin(projectId)
  if (!run) return
  void run().catch(() => {})
  // The sign-in itself starts every engine; if that first cycle raced the
  // membership insert (or was still running, making the call above a no-op),
  // this second pass picks the rows up.
  setTimeout(() => void run().catch(() => {}), 2500)
}
