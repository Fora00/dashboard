import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'

// C7 shared sign-in form (OtpLoginForm in SyncCard): the email is normalised (trim + lowercase) for both the
// code request and the verify, the code field is the iOS one-time-code numeric field and cleans a pasted
// "123 456", and a verified code signs in (the card switches to the signed-in state). No real account: every
// request to the Supabase host is answered here.

const USER_ID = '00000000-0000-4000-8000-0000000000cc'

/** The build's Supabase URL; unset = the build has no sync, skip. */
function supabaseUrl(): string | undefined {
  if (process.env.VITE_SUPABASE_URL) return process.env.VITE_SUPABASE_URL
  try {
    return /^VITE_SUPABASE_URL=(.*)$/m
      .exec(readFileSync(new URL('../.env.local', import.meta.url), 'utf8'))?.[1]
      ?.trim()
      .replace(/^["']|["']$/g, '')
  } catch {
    return undefined
  }
}

const url = supabaseUrl()

test.skip(!url, 'the build has no Supabase config: there is no sign-in form')

test('sign-in form: normalised email, numeric one-time code, signs in', async ({ page }) => {
  const host = new URL(url!).hostname
  const otpBodies: unknown[] = []
  const verifyBodies: unknown[] = []
  await page.routeWebSocket(new RegExp(host.replace(/\./g, '\\.')), (ws) => ws.close())
  await page.route(
    (u) => u.hostname === host,
    async (route) => {
      const req = route.request()
      const path = new URL(req.url()).pathname
      if (path.endsWith('/auth/v1/otp')) {
        otpBodies.push(req.postDataJSON())
        return route.fulfill({ json: {} })
      }
      if (path.endsWith('/auth/v1/verify')) {
        verifyBodies.push(req.postDataJSON())
        return route.fulfill({
          json: {
            access_token: 'e2e-not-a-real-token',
            refresh_token: 'e2e-not-a-real-token',
            token_type: 'bearer',
            expires_in: 3600,
            expires_at: Math.floor(Date.now() / 1000) + 3600,
            user: { id: USER_ID, email: 'guest@example.com', aud: 'authenticated', role: 'authenticated' },
          },
        })
      }
      if (path.endsWith('/rpc/is_owner')) return route.fulfill({ json: false })
      if (path.includes('/rest/v1/')) return route.fulfill({ json: req.method() === 'GET' ? [] : null })
      return route.abort('internetdisconnected')
    },
  )

  await page.goto('#/links')
  await page.getByRole('button', { name: 'Sincronizzazione: accedi per sincronizzare' }).click()
  await page.getByRole('textbox', { name: 'Email' }).fill('  Guest@Example.COM ')
  await page.getByRole('button', { name: 'Invia codice' }).click()

  const code = page.getByRole('textbox', { name: 'Codice di accesso' })
  await expect(code).toBeFocused()
  await expect(code).toHaveAttribute('autocomplete', 'one-time-code')
  await expect(code).toHaveAttribute('inputmode', 'numeric')
  await expect(page.getByText('guest@example.com')).toBeVisible()
  expect(otpBodies).toEqual([expect.objectContaining({ email: 'guest@example.com' })])

  await code.fill('123 456')
  await expect(code).toHaveValue('123456')
  await page.getByRole('button', { name: 'Accedi', exact: true }).click()

  await expect(page.getByText(/Accesso come|Sincronizzato come/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Esci' })).toBeVisible()
  expect(verifyBodies).toEqual([expect.objectContaining({ email: 'guest@example.com', token: '123456' })])
})
