import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { normalizeEmail } from '../lib/email'
import { friendlyError } from '../lib/friendlyError'
import { requestLoginCode, verifyLoginCode } from '../lib/sync'
import { Button } from './Button'
import { INPUT } from './field'

// The one email -> code sign-in form (C7), used by SyncCard and the two invite
// pages (JoinProject, JoinArea). Email OTP, not magic links: on iOS a link
// opens Safari instead of the installed PWA. The email is normalised once
// (lib/email.ts) and that same string is used for the request and the verify.
//
// The code step is a numeric field with autocomplete="one-time-code" so iOS
// offers the code from Mail above the keyboard; it takes focus as soon as it
// appears, and pasted "123 456" is cleaned to digits.

const CODE_LENGTH = 6

interface Props {
  /** Shown above the email field (e.g. "Accedi per sincronizzare…"). */
  intro?: ReactNode
  /** Email step button (default "Invia codice"). */
  sendLabel?: string
  /** Code step button (default "Accedi"). */
  confirmLabel?: string
  /** Runs before the code is sent, with the normalised email (invite pages
   *  redeem the invitation here, which whitelists the email). */
  beforeSend?: (email: string) => Promise<void>
  /** After a successful verify (the session arrives through useAuth). */
  onSignedIn?: () => void
}

export function OtpLoginForm({
  intro,
  sendLabel = 'Invia codice',
  confirmLabel = 'Accedi',
  beforeSend,
  onSignedIn,
}: Props) {
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [stage, setStage] = useState<'email' | 'code'>('email')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const codeInput = useRef<HTMLInputElement>(null)
  const normalized = normalizeEmail(email)

  useEffect(() => {
    if (stage === 'code') codeInput.current?.focus()
  }, [stage])

  async function send(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await beforeSend?.(normalized)
      await requestLoginCode(normalized)
      setStage('code')
    } catch (err) {
      setError(friendlyError(err))
    } finally {
      setBusy(false)
    }
  }

  async function confirm(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await verifyLoginCode(normalized, code)
      setCode('')
      setStage('email')
      setBusy(false)
      onSignedIn?.()
    } catch (err) {
      setError(friendlyError(err))
      setBusy(false)
    }
  }

  function restart() {
    setStage('email')
    setCode('')
    setError(null)
  }

  return (
    <div className="space-y-3">
      {stage === 'email' ? (
        <>
          {intro && <p className="text-slate-500 dark:text-slate-400">{intro}</p>}
          <form onSubmit={(e) => void send(e)} className="flex gap-2">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nome@esempio.it"
              aria-label="Email"
              autoComplete="email"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              required
              className={INPUT}
            />
            <Button type="submit" disabled={busy || !normalized}>
              {busy ? '…' : sendLabel}
            </Button>
          </form>
        </>
      ) : (
        <>
          <p className="text-slate-500 dark:text-slate-400">
            Controlla la posta: inserisci il codice di {CODE_LENGTH} cifre inviato a{' '}
            <span className="text-slate-800 dark:text-slate-200">{normalized}</span>.
          </p>
          <form onSubmit={(e) => void confirm(e)} className="flex gap-2">
            <input
              ref={codeInput}
              type="text"
              inputMode="numeric"
              pattern={`[0-9]{${CODE_LENGTH}}`}
              value={code}
              // Strip spaces/non-digits so a pasted "123 456" (iOS Mail) works. No maxLength on purpose:
              // the browser would cut the paste to "123 45" before this runs; the slice caps it instead.
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, CODE_LENGTH))}
              placeholder={`Codice di ${CODE_LENGTH} cifre`}
              aria-label="Codice di accesso"
              autoComplete="one-time-code"
              required
              className={INPUT}
            />
            <Button type="submit" disabled={busy || code.length < CODE_LENGTH}>
              {busy ? '…' : confirmLabel}
            </Button>
          </form>
          <button
            type="button"
            onClick={restart}
            className="min-h-10 text-slate-500 underline-offset-2 hover:underline dark:text-slate-400"
          >
            Usa un’altra email
          </button>
        </>
      )}
      {error && <p className="text-rose-600 dark:text-rose-400">{error}</p>}
    </div>
  )
}
