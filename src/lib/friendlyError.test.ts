import { describe, expect, it } from 'vitest'
import { normalizeEmail } from './email'
import { NETWORK_MESSAGE, errorMessage, friendlyError } from './friendlyError'

describe('normalizeEmail', () => {
  it('trims and lowercases', () => {
    expect(normalizeEmail('  Anna.Rossi@Example.COM \n')).toBe('anna.rossi@example.com')
    expect(normalizeEmail('a@b.it')).toBe('a@b.it')
  })
})

describe('errorMessage', () => {
  it('reads Error, plain objects and strings', () => {
    expect(errorMessage(new Error('boom'))).toBe('boom')
    expect(errorMessage({ message: 'rls', code: '42501' })).toBe('rls')
    expect(errorMessage('plain')).toBe('plain')
  })
})

describe('friendlyError', () => {
  it('turns fetch failures (Chrome and Safari) into a connection message', () => {
    expect(friendlyError(new TypeError('Failed to fetch'))).toBe(NETWORK_MESSAGE)
    expect(friendlyError({ message: 'TypeError: Load failed' })).toBe(NETWORK_MESSAGE)
    expect(friendlyError('NetworkError when attempting to fetch resource.')).toBe(NETWORK_MESSAGE)
  })

  it('appends the caller hint only to network failures', () => {
    expect(friendlyError(new Error('Failed to fetch'), 'La sincronizzazione resta spenta.')).toBe(
      `${NETWORK_MESSAGE} La sincronizzazione resta spenta.`,
    )
    expect(friendlyError(new Error('rls'), 'La sincronizzazione resta spenta.')).toBe('rls')
  })

  it('translates the usual OTP errors', () => {
    expect(friendlyError({ message: 'Token has expired or is invalid' })).toMatch(/Codice scaduto/)
    expect(friendlyError({ message: 'Email rate limit exceeded' })).toMatch(/Troppe richieste/)
    expect(friendlyError({ message: 'For security purposes, you can only request this after 42 seconds.' })).toMatch(
      /Troppe richieste/,
    )
  })

  it('passes server texts written for people through unchanged', () => {
    expect(friendlyError({ message: 'This account is not invited any more.' })).toBe(
      'This account is not invited any more.',
    )
  })
})
