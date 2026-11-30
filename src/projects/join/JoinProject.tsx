import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { supabase, syncEnabled } from '../../lib/sync'
import { useAuth } from '../../lib/useAuth'
import { projects } from '../../lib/projects'
import { syncProjectAfterJoin } from '../../lib/projectInvites'
import { Button } from '../../components/Button'
import { OtpLoginForm } from '../../components/OtpLoginForm'
import { friendlyError } from '../../lib/friendlyError'
import { Card } from '../../components/Card'
import { InstallHint } from '../../components/InstallHint'
import { PageHeader } from '../../components/PageHeader'
import { runSafe } from '../../lib/runSafe'
import { grantLabel } from '../learning/engine/access'

// Landing page for a per-project invite link (…#/join/p/<token>), the
// project-level twin of shop-list/JoinArea.tsx. The link IS the invitation:
// a new guest enters her email, gets whitelisted for THIS project only
// (redeem_project_invite RPC → a project_members row), signs in with the
// emailed code, and lands on the project. Someone already signed in joins
// directly (join_project). Everything else in the app keeps working signed
// out; this page is the only one that needs the network.

type Lookup =
  | { state: 'loading' }
  | { state: 'ok'; projectId: string }
  | { state: 'invalid' }
  | { state: 'error'; message: string }

export function JoinProject() {
  const { token } = useParams()
  const navigate = useNavigate()
  const session = useAuth()
  const [lookup, setLookup] = useState<Lookup>({ state: 'loading' })
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const joining = useRef(false)

  const projectId = lookup.state === 'ok' ? lookup.projectId : null
  const project = projectId ? projects.find((p) => p.id === projectId) : undefined
  // A Learning link carries its own courses (learning_invites): name them. Best effort, signed out too.
  const [courses, setCourses] = useState<string[] | null>(null)
  useEffect(() => {
    if (!supabase || !token || projectId !== 'learning') return
    let live = true
    void Promise.resolve(supabase.rpc('get_learning_invite_courses', { token }))
      .then(({ data }) => live && Array.isArray(data) && setCourses(data))
      .catch(() => {})
    return () => {
      live = false
    }
  }, [token, projectId])

  // Which project is this invite for? Works signed out (anon RPC). A network
  // failure is kept distinct from a dead link so the guest can retry.
  const load = useCallback(async () => {
    if (!supabase || !token) return
    setLookup({ state: 'loading' })
    try {
      const { data, error: err } = await supabase.rpc('get_project_invite', {
        token,
      })
      if (err) {
        // A malformed token is a dead link, not an outage (22P02 = bad uuid).
        if (err.code === '22P02') setLookup({ state: 'invalid' })
        else setLookup({ state: 'error', message: friendlyError(err) })
        return
      }
      setLookup(data ? { state: 'ok', projectId: data } : { state: 'invalid' })
    } catch (err) {
      setLookup({ state: 'error', message: friendlyError(err) })
    }
  }, [token])

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- fetch-on-mount: load() sets "loading" then syncs the invite lookup from the server
    void load()
  }, [load])

  // Signed in (already, or once the code is verified): join, kick that
  // project's sync, and land on it with the install hint.
  useEffect(() => {
    if (!supabase || !session || !projectId || !token || joining.current) return
    joining.current = true
    void Promise.resolve(supabase.rpc('join_project', { token }))
      .then(({ error: err }) => {
        if (err) {
          joining.current = false
          setError(friendlyError(err))
          return
        }
        syncProjectAfterJoin(projectId)
        const path = projects.find((p) => p.id === projectId)?.path ?? '/'
        void navigate(path, { replace: true, state: { joined: true } })
      })
      .catch((err: unknown) => {
        joining.current = false
        setError(friendlyError(err))
      })
  }, [session, projectId, token, navigate, attempt])

  // Whitelists this email for the project (a project_members row); the form then sends the code.
  async function redeem(guest: string) {
    if (!supabase || !token) throw new Error('Questo link non si può usare adesso.')
    const { error: err } = await supabase.rpc('redeem_project_invite', { token, guest_email: guest })
    if (err) throw err
  }

  const header = <PageHeader emoji="🔗" title="Invito" />

  if (!syncEnabled || !token) {
    return (
      <div>
        {header}
        <Card className="text-sm text-slate-500 dark:text-slate-400">Questo link non si può usare adesso.</Card>
      </div>
    )
  }

  if (lookup.state === 'loading') {
    return (
      <div>
        {header}
        <Card className="text-sm text-slate-500 dark:text-slate-400">Controllo l’invito…</Card>
      </div>
    )
  }

  if (lookup.state === 'error') {
    return (
      <div>
        {header}
        <Card className="space-y-3 text-sm">
          <p className="text-slate-500 dark:text-slate-400">📡 {lookup.message}</p>
          <Button variant="ghost" onClick={() => void runSafe(load)()}>
            Riprova
          </Button>
        </Card>
      </div>
    )
  }

  if (lookup.state === 'invalid') {
    return (
      <div>
        {header}
        <Card className="text-sm text-slate-500 dark:text-slate-400">
          🚫 Questo link di invito non è valido (forse è stato rigenerato). Chiedine uno nuovo.
        </Card>
      </div>
    )
  }

  const name = project?.name ?? 'un progetto condiviso'

  return (
    <div>
      <PageHeader
        emoji={project?.emoji ?? '🔗'}
        title={`Unisciti a ${name}`}
        subtitle="Hai ricevuto un invito a un progetto condiviso sulla dashboard di Francesco."
      />
      <InstallHint />
      {session ? (
        <Card className="space-y-3 text-sm">
          {error ? (
            <>
              <p className="text-rose-600 dark:text-rose-400">{error}</p>
              <Button
                variant="ghost"
                onClick={() => {
                  setError(null)
                  setAttempt((n) => n + 1)
                }}
              >
                Riprova
              </Button>
            </>
          ) : (
            <p className="text-slate-500 dark:text-slate-400">Accesso al progetto…</p>
          )}
        </Card>
      ) : (
        <Card className="space-y-3 text-sm">
          {project?.description && <p className="text-slate-600 dark:text-slate-300">{project.description}</p>}
          {courses && courses.length > 0 && (
            <p className="text-slate-600 dark:text-slate-300">
              Corsi: <span className="font-medium">{grantLabel(courses)}</span>
            </p>
          )}
          <OtpLoginForm
            intro="Inserisci la tua email: ti mandiamo un codice di accesso di 6 cifre."
            sendLabel="Continua"
            confirmLabel="Entra"
            beforeSend={redeem}
          />
        </Card>
      )}
    </div>
  )
}
