import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

/** The build's Supabase URL (the sign-in storage key derives from it); undefined = the build has no sync. */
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

/** A made-up owner session with the owner answer cached and the server unreachable: nothing leaves the browser. */
async function signInAsOfflineOwner(page: Page): Promise<void> {
  const host = new URL(url!).hostname
  const id = '00000000-0000-4000-8000-0000000000aa'
  const session = {
    access_token: 'e2e-not-a-real-token',
    refresh_token: 'e2e-not-a-real-token',
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 365 * 86_400,
    user: { id, email: 'owner@example.com', aud: 'authenticated', role: 'authenticated' },
  }
  await page.addInitScript(
    ([key, value, ownerKey]) => {
      localStorage.setItem(key!, value!)
      localStorage.setItem(ownerKey!, '1')
    },
    [`sb-${host.split('.')[0]}-auth-token`, JSON.stringify(session), `dashboard.is-owner.${id}`],
  )
  await page.routeWebSocket(new RegExp(host.replace(/\./g, '\\.')), (ws) => ws.close())
  await page.route(
    (u) => u.hostname === host,
    (route) => route.abort('internetdisconnected'),
  )
}

test('signed out: the landing page shows the projects as icons', async ({ page }) => {
  await page.goto('')
  const main = page.locator('#main-content')
  await expect(main.getByRole('heading', { name: 'Progetti', level: 1 })).toBeVisible()
  await main.getByRole('link', { name: 'Cucina' }).click()
  await expect(page).toHaveURL(/#\/cucina\/glossario$/) // no recipes here: Cucina opens on Alimenti
})

test('owner: the app opens on Life, the menu changes project, a star moves it on top', async ({ page, isMobile }) => {
  test.skip(!url, 'the build has no Supabase config: there is no signed-in owner to simulate')
  await signInAsOfflineOwner(page)
  await page.goto('')
  await expect(page).toHaveURL(/#\/life$/)
  await expect(page.getByRole('heading', { name: /Focus di oggi/ })).toBeVisible()

  const openMenu = async () => {
    if (isMobile) await page.getByRole('button', { name: 'Apri menu' }).click()
  }
  const nav = page.getByRole('navigation', { name: 'Progetti' })
  await openMenu()
  await expect(nav.getByText('Preferiti')).toHaveCount(0)
  await nav.getByRole('link', { name: 'Settings' }).click()
  await expect(page).toHaveURL(/#\/settings$/)
  // Choosing a project closes the phone menu.
  await expect(page.getByRole('dialog', { name: 'Menu' })).toHaveCount(0)

  await page.getByRole('button', { name: 'Preferito: Cucina' }).click()
  await openMenu()
  await expect(nav.getByText('Preferiti')).toBeVisible()
  await expect(nav.getByRole('link').first()).toHaveAccessibleName('Cucina')
  await nav.getByRole('link', { name: 'Cucina' }).click()
  await expect(page).toHaveURL(/#\/cucina\/ricettario$/)
})
