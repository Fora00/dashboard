// One place that turns an error from Supabase (or anything thrown) into a
// readable Italian line (C7). Supabase errors are often plain objects, not
// Error instances, so the message is read off whatever arrives; server texts
// written for people (e.g. "This account is not invited any more.") pass
// through unchanged.

/** The message of anything thrown: Error, a `{ message }` object, or a string. */
export function errorMessage(err: unknown): string {
  if (err instanceof Error) return err.message
  if (err && typeof err === 'object' && 'message' in err) return String((err as { message: unknown }).message)
  return String(err)
}

export const NETWORK_MESSAGE = 'Server non raggiungibile: controlla la connessione e riprova.'

/**
 * A readable message for `err`. Network failures (supabase-js reports them as
 * "TypeError: Failed to fetch", Safari as "Load failed") read as a connection
 * problem, with `networkHint` appended when the caller has more to say (e.g.
 * "La sincronizzazione resta spenta."). Known auth errors are translated.
 */
export function friendlyError(err: unknown, networkHint?: string): string {
  const message = errorMessage(err)
  if (/failed to fetch|load failed|network/i.test(message)) {
    return networkHint ? `${NETWORK_MESSAGE} ${networkHint}` : NETWORK_MESSAGE
  }
  if (/token has expired or is invalid|otp.*(expired|invalid)/i.test(message)) {
    return 'Codice scaduto o non valido: controlla l’ultima email o richiedine uno nuovo.'
  }
  if (/rate limit|only request this after|too many requests/i.test(message)) {
    return 'Troppe richieste: aspetta un minuto e riprova.'
  }
  return message
}
