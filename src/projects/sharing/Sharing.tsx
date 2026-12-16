import { confirm } from '../../lib/confirm'
import { friendlyError } from '../../lib/friendlyError'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { INPUT } from '../../components/field'
import { supabase, syncEnabled } from '../../lib/sync'
import { useAuth } from '../../lib/useAuth'
import { useOwner } from '../../lib/useOwner'
import type { ProjectMeta } from '../../lib/projects'
import { publicProjects, shareable } from './shareable'
import { APP_URL, projectInviteUrl, projectUrl, shareOrCopy } from '../../lib/projectInvites'
import { Button } from '../../components/Button'
import { ProjectIcon } from '../../components/ProjectIcon'
import { runSafe } from '../../lib/runSafe'
import { grantLabel } from '../learning/engine/access'
import { GuestCard } from './GuestCard'
import { ProjectInviteRow, PublicLinkRow } from './InviteRows'
import { LearningInvites } from './LearningInvites'
import { listBox, type Guest, type LearningInvite } from './shared'
import { Card } from '../../components/Card'
import { Chip } from '../../components/Chip'
import { PageHeader } from '../../components/PageHeader'
import { EmptyState } from '../../components/EmptyState'
import { SyncCard } from '../../components/SyncCard'

// Owner-only guest management: whitelist an email and pick which projects it
// can use. Guests then just open the app and sign in with their email — the
// code email is sent automatically. All writes go through RLS policies that
// only allow the owner, so this page is a convenience, not a security gate.

// Learning is shared per course (learning_course_grants) with its own per-course links (learning_invites), not
// the single project link; every other invitable project keeps one link each.
const LEARNING_ID = 'learning'
const learningProject = shareable.find((p) => p.id === LEARNING_ID)
const singleLinkProjects = shareable.filter((p) => p.id !== LEARNING_ID)

const learningInviteText = (courses: string, token: string) =>
  `Join my 🎓 Learning (${courses}) on my dashboard — open the link and sign in with your email: ${projectInviteUrl(token)}`

export function Sharing() {
  const session = useAuth()
  const owner = useOwner()
  const [guests, setGuests] = useState<Guest[] | null>(null)
  const [learningInvites, setLearningInvites] = useState<LearningInvite[]>([])
  const [email, setEmail] = useState('')
  const [selected, setSelected] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Per-project feedback after a share/copy ("Copied").
  const [notice, setNotice] = useState<{ id: string; text: string } | null>(null)

  const load = useCallback(async () => {
    if (!supabase) return
    const [allowed, members, grants, invites] = await Promise.all([
      supabase.from('allowed_emails').select('email').eq('role', 'guest'),
      supabase.from('project_members').select('project_id, email'),
      supabase.from('learning_course_grants').select('email, course_id'),
      supabase.from('learning_invites').select('id, share_token, course_ids, created_at').order('created_at'),
    ])
    if (allowed.error || members.error) {
      setError(friendlyError((allowed.error ?? members.error)!))
      return
    }
    // The Learning tables are best effort: before their migration is applied they just read as empty.
    setLearningInvites(
      (invites.error ? [] : invites.data).map((i) => ({ id: i.id, token: i.share_token, courses: i.course_ids })),
    )
    const course = new Map<string, string[]>()
    for (const g of grants.error ? [] : grants.data) course.set(g.email, [...(course.get(g.email) ?? []), g.course_id])
    const proj = new Map<string, string[]>()
    for (const g of allowed.data) proj.set(g.email, [])
    for (const m of members.data) proj.get(m.email)?.push(m.project_id)
    setGuests(
      [...proj.entries()].map(([e, p]) => ({
        email: e,
        memberships: p,
        courses: (course.get(e) ?? []).sort(),
      })),
    )
  }, [])

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- fetch-on-mount: syncs guest lists from the server once the owner is known
    if (owner) void load()
  }, [owner, load])

  async function run(action: () => Promise<void>) {
    if (!supabase) return
    setBusy(true)
    setError(null)
    try {
      await action()
      await load()
    } catch (err) {
      setError(friendlyError(err))
    } finally {
      setBusy(false)
    }
  }

  async function invite(e: FormEvent) {
    e.preventDefault()
    const guest = email.trim().toLowerCase()
    if (!guest) return
    await run(async () => {
      const { error: e1 } = await supabase!
        .from('allowed_emails')
        .upsert({ email: guest, role: 'guest' }, { onConflict: 'email', ignoreDuplicates: true })
      if (e1) throw e1
      if (selected.length > 0) {
        const rows = selected.map((project_id) => ({
          project_id,
          email: guest,
        }))
        const { error: e2 } = await supabase!.from('project_members').upsert(rows, {
          onConflict: 'project_id,email',
          ignoreDuplicates: true,
        })
        if (e2) throw e2
      }
      setEmail('')
    })
  }

  async function toggleMembership(guest: Guest, projectId: string) {
    await run(async () => {
      const has = guest.memberships.includes(projectId)
      // Removal goes through revoke_project_guest: it also undoes an
      // invite-created whitelist row when no access is left, and rotates the
      // project's invite link so the old one can't re-add the guest.
      const { error: err } = has
        ? await supabase!.rpc('revoke_project_guest', {
            pid: projectId,
            guest_email: guest.email,
          })
        : await supabase!.from('project_members').insert({ project_id: projectId, email: guest.email })
      if (err) throw err
    })
  }

  // The guest's Learning courses, exactly (set_learning_courses also keeps her a 'learning' member).
  async function setCourses(guest: Guest, courses: string[]) {
    await run(async () => {
      const { error: err } = await supabase!.rpc('set_learning_courses', {
        guest_email: guest.email,
        course_ids: courses,
      })
      if (err) throw err
    })
  }

  async function removeGuest(guest: Guest) {
    await run(async () => {
      // Revoke through the RPCs first so every invite link that could re-add
      // this guest (each project they're in) is rotated.
      for (const pid of guest.memberships) {
        const { error: err } = await supabase!.rpc('revoke_project_guest', {
          pid,
          guest_email: guest.email,
        })
        if (err) throw err
      }
      // Then drop whatever is left, including an owner-invited whitelist row.
      if (guest.courses.length > 0) {
        const { error: eg } = await supabase!.from('learning_course_grants').delete().eq('email', guest.email)
        if (eg) throw eg
      }
      const { error: e1 } = await supabase!.from('project_members').delete().eq('email', guest.email)
      if (e1) throw e1
      const { error: e2 } = await supabase!.from('allowed_emails').delete().eq('email', guest.email)
      if (e2) throw e2
    })
  }

  async function shareAppLink() {
    const text = `You're invited to my dashboard — open it and sign in with your email: ${APP_URL}`
    await shareOrCopy(text).catch(() => {})
  }

  // Share (or copy) a text and confirm it next to the project row.
  async function shareFor(id: string, text: string) {
    const outcome = await shareOrCopy(text)
    if (outcome === 'copied') setNotice({ id, text: 'Link copied' })
    else if (outcome === 'shared') setNotice({ id, text: 'Shared' })
  }

  async function shareInvite(p: ProjectMeta) {
    await run(async () => {
      const { data, error: err } = await supabase!.rpc('project_invite_token', {
        pid: p.id,
      })
      if (err) throw err
      if (!data) throw new Error('Could not get the invite link.')
      await shareFor(
        p.id,
        `Join my ${p.emoji} ${p.name} on my dashboard — open the link and sign in with your email: ${projectInviteUrl(data)}`,
      )
    })
  }

  // Rotate the project's token: every previously sent link dies (guests who
  // already joined keep access), then share the fresh one.
  async function resetInvite(p: ProjectMeta) {
    const ok = await confirm({
      title: `Reset the ${p.name} invite link?`,
      body: 'Links you already sent stop working. Guests who already joined keep access.',
      confirmLabel: 'Reset',
      danger: true,
    })
    if (!ok) return
    await run(async () => {
      const { data, error: err } = await supabase!.rpc('rotate_project_invite', { pid: p.id })
      if (err) throw err
      if (!data) throw new Error('Could not reset the invite link.')
      setNotice({ id: p.id, text: 'Old link reset' })
      await shareFor(
        p.id,
        `Join my ${p.emoji} ${p.name} on my dashboard — open the link and sign in with your email: ${projectInviteUrl(data)}`,
      )
    })
  }

  // A new Learning link bound to these courses, shared right away. false = it could not be made.
  async function createLearningInvite(courses: string[]): Promise<boolean> {
    let ok = false
    await run(async () => {
      const { data, error: err } = await supabase!.rpc('create_learning_invite', { course_ids: courses })
      if (err) throw err
      if (!data) throw new Error('Could not create the invite link.')
      ok = true
      await shareFor('learning:new', learningInviteText(grantLabel(courses), data))
    })
    return ok
  }

  async function shareLearningInvite(inv: LearningInvite) {
    await shareFor(inv.id, learningInviteText(grantLabel(inv.courses), inv.token)).catch((err) =>
      setError(friendlyError(err)),
    )
  }

  async function resetLearningInvite(inv: LearningInvite) {
    const ok = await confirm({
      title: 'Reset this Learning link?',
      body: `${grantLabel(inv.courses)}. The link you already sent stops working. Guests who already joined keep their courses.`,
      confirmLabel: 'Reset',
      danger: true,
    })
    if (!ok) return
    await run(async () => {
      const { data, error: err } = await supabase!.rpc('rotate_learning_invite', { invite_id: inv.id })
      if (err) throw err
      if (!data) throw new Error('Could not reset the invite link.')
      setNotice({ id: inv.id, text: 'Old link reset' })
      await shareFor(inv.id, learningInviteText(grantLabel(inv.courses), data))
    })
  }

  async function deleteLearningInvite(inv: LearningInvite) {
    const ok = await confirm({
      title: 'Delete this Learning link?',
      body: `${grantLabel(inv.courses)}. The link stops working. Guests who already joined keep their courses.`,
      confirmLabel: 'Delete',
      danger: true,
    })
    if (!ok) return
    await run(async () => {
      const { error: err } = await supabase!.rpc('delete_learning_invite', { invite_id: inv.id })
      if (err) throw err
    })
  }

  async function sharePublic(p: ProjectMeta) {
    await shareFor(p.id, `${p.emoji} ${p.name}: ${projectUrl(p.path)}`).catch((err) => setError(friendlyError(err)))
  }

  const header = <PageHeader emoji="👥" title="Sharing" subtitle="Guests and their project access." />

  if (!syncEnabled) {
    return (
      <div>
        {header}
        <Card className="text-sm text-slate-500 dark:text-slate-400">
          ☁️ Cloud sync isn't configured in this build, so there's nothing to share.
        </Card>
      </div>
    )
  }

  if (!session) {
    return (
      <div>
        {header}
        <SyncCard />
      </div>
    )
  }

  if (owner === false) {
    return (
      <div>
        {header}
        <Card className="text-sm text-slate-500 dark:text-slate-400">
          🔒 Only the dashboard owner can manage sharing.
        </Card>
      </div>
    )
  }

  if (owner === undefined) return <div>{header}</div>

  return (
    <div>
      {header}

      <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-8">
        <div className="min-w-0">
          <form onSubmit={invite} className="mb-6 space-y-3">
            <div className="flex gap-2">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="guest@example.com"
                aria-label="Guest email"
                autoComplete="off"
                required
                className={INPUT}
              />
              <Button type="submit" disabled={busy || !email.trim() || selected.length === 0}>
                Invite
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {shareable.map((p) => {
                const on = selected.includes(p.id)
                return (
                  <Chip
                    key={p.id}
                    active={on}
                    onClick={() => setSelected((s) => (on ? s.filter((id) => id !== p.id) : [...s, p.id]))}
                  >
                    <ProjectIcon project={p} size="sm" /> {p.name}
                  </Chip>
                )
              })}
            </div>
          </form>

          {error && <p className="mb-4 text-sm text-rose-600 dark:text-rose-400">{error}</p>}

          {guests === null ? null : guests.length === 0 ? (
            <EmptyState
              emoji="🫥"
              title="No guests yet"
              hint="Invite someone above, then send them the app link — they sign in with their email and a code."
            />
          ) : (
            <ul className="space-y-3">
              {guests.map((g) => (
                <GuestCard
                  key={g.email}
                  guest={g}
                  busy={busy}
                  onRemove={() => void runSafe(removeGuest)(g)}
                  onToggleMembership={(pid) => void runSafe(toggleMembership)(g, pid)}
                  onSetCourses={(courses) => void runSafe(setCourses)(g, courses)}
                />
              ))}
            </ul>
          )}
        </div>
        <div className="min-w-0">
          <section className="mt-6 lg:mt-0 lg:mb-6">
            <h2 className="mb-1 text-sm font-semibold">Invite links</h2>
            <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
              One link per project. Whoever opens it enters their email and gets that project only. Removing a guest
              resets the link; Reset kills links you already sent. Learning has one link per set of courses (removing a
              Learning guest resets all of them).
            </p>
            <div className={listBox}>
              {learningProject && (
                <LearningInvites
                  project={learningProject}
                  invites={learningInvites}
                  busy={busy}
                  notice={notice}
                  onCreate={createLearningInvite}
                  onShare={(inv) => void runSafe(shareLearningInvite)(inv)}
                  onReset={(inv) => void runSafe(resetLearningInvite)(inv)}
                  onDelete={(inv) => void runSafe(deleteLearningInvite)(inv)}
                />
              )}
              {singleLinkProjects.map((p) => (
                <ProjectInviteRow
                  key={p.id}
                  project={p}
                  notice={notice?.id === p.id ? notice.text : null}
                  busy={busy}
                  onReset={() => void runSafe(resetInvite)(p)}
                  onInvite={() => void runSafe(shareInvite)(p)}
                />
              ))}
            </div>
          </section>

          {publicProjects.length > 0 && (
            <section className="mt-6 lg:mt-0 lg:mb-6">
              <h2 className="mb-1 text-sm font-semibold">Public — no invite needed</h2>
              <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
                Anyone with the plain link can use these, no sign-in.
              </p>
              <div className={listBox}>
                {publicProjects.map((p) => (
                  <PublicLinkRow
                    key={p.id}
                    project={p}
                    notice={notice?.id === p.id ? notice.text : null}
                    onShare={() => void runSafe(sharePublic)(p)}
                  />
                ))}
              </div>
            </section>
          )}

          <Card className="mt-6 flex items-center justify-between gap-3 text-sm text-slate-500 dark:text-slate-400">
            <span>Send guests the app link — they sign in with their email.</span>
            <Button variant="ghost" onClick={() => void runSafe(shareAppLink)()}>
              Share link
            </Button>
          </Card>
        </div>
      </div>
    </div>
  )
}
