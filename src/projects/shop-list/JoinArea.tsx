import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { supabase, syncEnabled } from '../../lib/sync'
import { friendlyError } from '../../lib/friendlyError'
import { useAuth } from '../../lib/useAuth'
import { syncNow } from '../../lib/shopSync'
import { enableSyncOnJoin } from '../../lib/syncSwitch'
import { Card } from '../../components/Card'
import { OtpLoginForm } from '../../components/OtpLoginForm'
import { PageHeader } from '../../components/PageHeader'

// Landing page for an area invite link (…#/join/<token>). The token is the
// invitation: a new guest enters her email, gets whitelisted for this one
// area (redeem_invite RPC), then signs in with the emailed code. Someone
// already signed in just joins directly.

export function JoinArea() {
  const { token } = useParams()
  const navigate = useNavigate()
  const session = useAuth()
  const [areaName, setAreaName] = useState<string | null | undefined>(undefined)
  const [error, setError] = useState<string | null>(null)
  const joining = useRef(false)

  // Look up which area this invite is for (works signed out).
  useEffect(() => {
    if (!supabase || !token) return
    void supabase.rpc('get_invite', { token }).then(({ data, error: err }) => {
      setAreaName(err ? null : ((data as string | null) ?? null))
    })
  }, [token])

  // Already signed in: join and go straight to the list.
  useEffect(() => {
    if (!supabase || !session || !areaName || !token || joining.current) return
    joining.current = true
    void Promise.resolve(supabase.rpc('join_area', { token }))
      .then(async ({ error: err }) => {
        if (err) {
          joining.current = false
          setError(friendlyError(err))
          return
        }
        // Joining is asking for the shared list: sync on unless already chosen (SY1).
        await enableSyncOnJoin('shop-list').catch(() => {})
        await syncNow()
        void navigate('/shop-list', { replace: true })
      })
      .catch((err: unknown) => {
        joining.current = false
        setError(friendlyError(err))
      })
  }, [session, areaName, token, navigate])

  // Whitelists this email for the area; the form then sends the code.
  async function redeem(guest: string) {
    if (!supabase || !token) throw new Error('Questo link non si può usare adesso.')
    const { error: err } = await supabase.rpc('redeem_invite', { token, guest_email: guest })
    if (err) throw err
  }

  const header = <PageHeader emoji="🔗" title="Invito" subtitle="" />

  if (!syncEnabled || !token) {
    return (
      <div>
        {header}
        <Card className="text-sm text-slate-500 dark:text-slate-400">Questo link non si può usare adesso.</Card>
      </div>
    )
  }

  if (areaName === undefined) return <div>{header}</div>

  if (areaName === null) {
    return (
      <div>
        {header}
        <Card className="text-sm text-slate-500 dark:text-slate-400">
          🚫 Questo link di invito non è valido (forse è stato revocato).
        </Card>
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        emoji="🔗"
        title={`Unisciti a “${areaName}”`}
        subtitle="Hai ricevuto un invito a una lista della spesa condivisa."
      />
      {session ? (
        <Card className="text-sm">
          {error ? (
            <p className="text-rose-600 dark:text-rose-400">{error}</p>
          ) : (
            <p className="text-slate-500 dark:text-slate-400">Accesso alla lista…</p>
          )}
        </Card>
      ) : (
        <Card className="space-y-3 text-sm">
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
