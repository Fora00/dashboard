import { readFileSync } from 'node:fs'
import { expect, test, type Page, type Request } from '@playwright/test'

// SY1 sync switch: a signed-in GUEST starts with cloud sync OFF (role default), so a link she adds stays on her
// device and nothing is written to the links table; turning "Sincronizza tra dispositivi" on stores the choice
// (project_prefs.sync = true) and pushes the row. No real account and no data leaves the browser: the session is
// a made-up one in localStorage and every request to the Supabase host is answered here (like learning-guest).

const GUEST_ID = '00000000-0000-4000-8000-0000000000bb'

/** The build's Supabase URL (the sign-in storage key derives from it); unset = the build has no sync, skip. */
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

/** Signs in a fake guest and fakes the server: every select answers [], every write succeeds and is recorded. */
async function signInAsGuest(page: Page): Promise<{ writes: Request[]; prefsPulled: () => boolean }> {
  const host = new URL(url!).hostname
  const storageKey = `sb-${host.split('.')[0]}-auth-token`
  const session = {
    access_token: 'e2e-not-a-real-token',
    refresh_token: 'e2e-not-a-real-token',
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 365 * 86_400,
    user: { id: GUEST_ID, email: 'guest@example.com', aud: 'authenticated', role: 'authenticated' },
  }
  await page.addInitScript(
    ([key, value, ownerKey]) => {
      localStorage.setItem(key!, value!)
      localStorage.setItem(ownerKey!, '0')
    },
    [storageKey, JSON.stringify(session), `dashboard.is-owner.${GUEST_ID}`],
  )
  const writes: Request[] = []
  let pulled = false
  await page.routeWebSocket(new RegExp(host.replace(/\./g, '\\.')), (ws) => ws.close())
  await page.route(
    (u) => u.hostname === host,
    async (route) => {
      const req = route.request()
      const path = new URL(req.url()).pathname
      if (path.endsWith('/rpc/is_owner')) return route.fulfill({ json: false })
      if (!path.includes('/rest/v1/')) return route.abort('internetdisconnected')
      if (req.method() === 'GET') {
        if (path.endsWith('/rest/v1/project_prefs')) pulled = true
        return route.fulfill({ json: [] })
      }
      if (path.includes('/rest/v1/rpc/')) return route.fulfill({ json: null })
      writes.push(req)
      return route.fulfill({ status: 201, json: [] })
    },
  )
  return { writes, prefsPulled: () => pulled }
}

const tableWrites = (writes: Request[], table: string) =>
  writes.filter((r) => new URL(r.url()).pathname.endsWith(`/rest/v1/${table}`))

test.skip(!url, 'the build has no Supabase config: there is no signed-in guest to simulate')

test('guest: sync is off by default (nothing written), turning it on pushes the rows', async ({ page }) => {
  const { writes, prefsPulled } = await signInAsGuest(page)

  await page.goto('#/links')
  // The sync settings are behind the ☁️ beside the title.
  const cloud = page.getByRole('button', { name: /^Sincronizzazione/ })
  await expect(cloud).toHaveAccessibleName('Sincronizzazione: solo su questo dispositivo')
  await cloud.click()
  const toggle = page.getByRole('switch', { name: /Sincronizza tra dispositivi/ })
  await expect(toggle).toHaveAttribute('aria-checked', 'false')
  await expect(page.getByText('Solo su questo dispositivo').first()).toBeVisible()

  await page.getByRole('button', { name: 'Chiudi' }).click()
  await page.getByRole('textbox', { name: 'Indirizzo del link' }).fill('example.org/latte-e2e')
  await page.getByRole('button', { name: 'Aggiungi', exact: true }).click()
  await expect(page.getByText(/latte-e2e/).first()).toBeVisible()
  // The switch had its fresh answer (prefs pulled), and a sync cycle ran: still nothing written to links.
  await expect.poll(prefsPulled).toBe(true)
  await page.evaluate(() => window.dispatchEvent(new Event('online')))
  await page.waitForTimeout(1000)
  expect(tableWrites(writes, 'links')).toHaveLength(0)

  // Turn it on: the choice is stored on the account, then the link goes up.
  const pushed = page.waitForRequest(
    (r) => r.method() === 'POST' && new URL(r.url()).pathname.endsWith('/rest/v1/links'),
  )
  await cloud.click()
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-checked', 'true')
  const req = await pushed
  expect(req.postData()).toContain('latte-e2e')
  const prefs = tableWrites(writes, 'project_prefs').map((r) => r.postDataJSON() as { id: string; sync?: boolean })
  expect(prefs.flat()).toContainEqual(expect.objectContaining({ id: 'links', sync: true }))
})
