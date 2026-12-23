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
import { MoreMenu } from '../../components/MoreMenu'
import { SectionTitle } from '../../components/SectionTitle'
import { FOLD_CARD, Fold } from '../../components/Fold'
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
const hasLearning = shareable.some((p) => p.id === LEARNING_ID)
const singleLinkProjects = shareable.filter((p) => p.id !== LEARNING_ID)

const learningInviteText = (courses: string, token: string) =>
  `Entra nel mio 🎓 Learning (${courses}) sulla mia dashboard: apri il link e accedi con la tua email: ${projectInviteUrl(token)}`

const projectInviteText = (p: ProjectMeta, token: string) =>
  `Entra nel mio ${p.emoji} ${p.name} sulla mia dashboard: apri il link e accedi con la tua email: ${projectInviteUrl(token)}`

export function Sharing() {
  const session = useAuth()
  const owner = useOwner()
  const [guests, setGuests] = useState<Guest[] | null>(null)
  const [learningInvites, setLearningInvites] = useState<LearningInvite[]>([])
  const [email, setEmail] = useState('')
  const [inviting, setInviting] = useState(false)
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
    const links = guest.memberships.length > 0
    const ok = await confirm({
      title: `Rimuovere ${guest.email}?`,
      body: `Non potrà più vedere progetti e corsi condivisi.${links ? ' I link d’invito dei suoi progetti smettono di funzionare per tutti: chi è già entrato resta.' : ''}`,
      confirmLabel: 'Rimuovi',
      danger: true,
    })
    if (!ok) return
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
    const text = `Ti invito sulla mia dashboard: aprila e accedi con la tua email: ${APP_URL}`
    await shareOrCopy(text).catch(() => {})
  }

  // Share (or copy) a text and confirm it next to the project row.
  async function shareFor(id: string, text: string) {
    const outcome = await shareOrCopy(text)
    if (outcome === 'copied') setNotice({ id, text: 'Link copiato' })
    else if (outcome === 'shared') setNotice({ id, text: 'Condiviso' })
  }

  async function shareInvite(p: ProjectMeta) {
    await run(async () => {
      const { data, error: err } = await supabase!.rpc('project_invite_token', {
        pid: p.id,
      })
      if (err) throw err
      if (!data) throw new Error('Non riesco a ottenere il link d’invito.')
      await shareFor(p.id, projectInviteText(p, data))
    })
  }

  // Rotate the project's token: every previously sent link dies (guests who
  // already joined keep access), then share the fresh one.
  async function resetInvite(p: ProjectMeta) {
    const ok = await confirm({
      title: `Reimpostare il link d’invito di ${p.name}?`,
      body: 'I link che hai già mandato smettono di funzionare. Chi è già entrato mantiene l’accesso.',
      confirmLabel: 'Reimposta',
      danger: true,
    })
    if (!ok) return
    await run(async () => {
      const { data, error: err } = await supabase!.rpc('rotate_project_invite', { pid: p.id })
      if (err) throw err
      if (!data) throw new Error('Non riesco a reimpostare il link d’invito.')
      setNotice({ id: p.id, text: 'Vecchio link annullato' })
      await shareFor(p.id, projectInviteText(p, data))
    })
  }

  // A new Learning link bound to these courses, shared right away. false = it could not be made.
  async function createLearningInvite(courses: string[]): Promise<boolean> {
    let ok = false
    await run(async () => {
      const { data, error: err } = await supabase!.rpc('create_learning_invite', { course_ids: courses })
      if (err) throw err
      if (!data) throw new Error('Non riesco a creare il link d’invito.')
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
      title: 'Reimpostare questo link di Learning?',
      body: `${grantLabel(inv.courses)}. Il link che hai già mandato smette di funzionare. Chi è già entrato mantiene i suoi corsi.`,
      confirmLabel: 'Reimposta',
      danger: true,
    })
    if (!ok) return
    await run(async () => {
      const { data, error: err } = await supabase!.rpc('rotate_learning_invite', { invite_id: inv.id })
      if (err) throw err
      if (!data) throw new Error('Non riesco a reimpostare il link d’invito.')
      setNotice({ id: inv.id, text: 'Vecchio link annullato' })
      await shareFor(inv.id, learningInviteText(grantLabel(inv.courses), data))
    })
  }

  async function deleteLearningInvite(inv: LearningInvite) {
    const ok = await confirm({
      title: 'Eliminare questo link di Learning?',
      body: `${grantLabel(inv.courses)}. Il link smette di funzionare. Chi è già entrato mantiene i suoi corsi.`,
      confirmLabel: 'Elimina',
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

  const header = <PageHeader emoji="👥" title="Sharing" />

  if (!syncEnabled) {
    return (
      <div>
        {header}
        <Card className="text-sm text-slate-500 dark:text-slate-400">
          ☁️ La sincronizzazione cloud non è configurata in questa versione: non c’è niente da condividere.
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
          🔒 Solo il proprietario della dashboard gestisce le condivisioni.
        </Card>
      </div>
    )
  }

  if (owner === undefined) return <div>{header}</div>

  // With nobody yet, the form is the page.
  const formOpen = inviting || guests?.length === 0
  const safe = <A extends unknown[]>(fn: (...args: A) => unknown) => runSafe(fn, 'Operazione non riuscita')

  return (
    <div>
      <PageHeader emoji="👥" title="Sharing">
        <div className="flex items-center gap-1">
          <Button variant="ghost" aria-expanded={formOpen} onClick={() => setInviting((v) => !v)}>
            ＋ Invita
          </Button>
          <MoreMenu items={[{ label: 'Condividi il link dell’app', onSelect: () => void safe(shareAppLink)() }]} />
        </div>
      </PageHeader>

      {error && <p className="mb-4 text-sm text-rose-600 dark:text-rose-400">{error}</p>}

      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        <div className="min-w-0 space-y-6">
          {formOpen && (
            <Card>
              <form onSubmit={invite} className="space-y-3">
                <div className="flex gap-2">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ospite@esempio.it"
                    aria-label="Email dell’ospite"
                    autoComplete="off"
                    required
                    className={INPUT}
                  />
                  <Button type="submit" disabled={busy || !email.trim() || selected.length === 0}>
                    Invita
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2" role="group" aria-label="Progetti da dare">
                  {shareable.map((p) => {
                    const on = selected.includes(p.id)
                    return (
                      <Chip
                        key={p.id}
                        active={on}
                        className="inline-flex items-center gap-1.5"
                        onClick={() => setSelected((s) => (on ? s.filter((id) => id !== p.id) : [...s, p.id]))}
                      >
                        <ProjectIcon project={p} size="sm" /> {p.name}
                      </Chip>
                    )
                  })}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Poi mandagli il link dell’app (⋯): accede con la sua email e un codice.
                </p>
              </form>
            </Card>
          )}

          {guests !== null && (
            <section>
              <SectionTitle>Chi ha accesso</SectionTitle>
              {guests.length === 0 ? (
                <EmptyState emoji="🫥" title="Ancora nessun ospite" />
              ) : (
                <ul className={listBox}>
                  {guests.map((g) => (
                    <GuestCard
                      key={g.email}
                      guest={g}
                      busy={busy}
                      onRemove={() => void safe(removeGuest)(g)}
                      onToggleMembership={(pid) => void safe(toggleMembership)(g, pid)}
                      onSetCourses={(courses) => void safe(setCourses)(g, courses)}
                    />
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>

        <section className="min-w-0">
          <SectionTitle>Link</SectionTitle>
          <div className={FOLD_CARD}>
            <Fold title="Invito a un progetto" summary="un link ciascuno">
              <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">
                Chi apre il link scrive la sua email e riceve solo quel progetto. Rimuovere un ospite reimposta il link.
              </p>
              <ul className="-mx-4 divide-y divide-slate-200 border-t border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                {singleLinkProjects.map((p) => (
                  <ProjectInviteRow
                    key={p.id}
                    project={p}
                    notice={notice?.id === p.id ? notice.text : null}
                    busy={busy}
                    onReset={() => void safe(resetInvite)(p)}
                    onInvite={() => void safe(shareInvite)(p)}
                  />
                ))}
              </ul>
            </Fold>
            {hasLearning && (
              <Fold title="Invito a Learning" summary={`per corso · ${learningInvites.length} link`}>
                <LearningInvites
                  invites={learningInvites}
                  busy={busy}
                  notice={notice}
                  onCreate={createLearningInvite}
                  onShare={(inv) => void safe(shareLearningInvite)(inv)}
                  onReset={(inv) => void safe(resetLearningInvite)(inv)}
                  onDelete={(inv) => void safe(deleteLearningInvite)(inv)}
                />
              </Fold>
            )}
            {publicProjects.length > 0 && (
              <Fold title="Pubblici, senza invito">
                <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">
                  Chiunque abbia il link li usa, senza accedere.
                </p>
                <ul className="-mx-4 divide-y divide-slate-200 border-t border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                  {publicProjects.map((p) => (
                    <PublicLinkRow
                      key={p.id}
                      project={p}
                      notice={notice?.id === p.id ? notice.text : null}
                      onShare={() => void safe(sharePublic)(p)}
                    />
                  ))}
                </ul>
              </Fold>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
