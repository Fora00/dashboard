import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

// L23: Learning shared per course. A signed-in GUEST granted only "Disegno da zero" sees only that course (home,
// areas, direct links), her answers persist, and the grants are cached so it still works offline after the first
// sign-in. No real account and no data leaves the browser: the session is a made-up one in localStorage and every
// request to the Supabase host is answered here (grants, is_owner) or aborted (offline).

const GUEST_ID = '00000000-0000-4000-8000-0000000000aa'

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

async function signInAsGuest(page: Page, grants: 'serve' | 'offline', courses = ['disegno']) {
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
  await page.routeWebSocket(new RegExp(host.replace(/\./g, '\\.')), (ws) => ws.close())
  await page.route(
    (u) => u.hostname === host,
    async (route) => {
      const path = new URL(route.request().url()).pathname
      if (grants === 'serve' && path.endsWith('/rest/v1/learning_course_grants'))
        return route.fulfill({ json: courses.map((course_id) => ({ course_id })) })
      if (grants === 'serve' && path.endsWith('/rest/v1/rpc/is_owner')) return route.fulfill({ json: false })
      return route.abort('internetdisconnected')
    },
  )
}

test.skip(!url, 'the build has no Supabase config: there is no signed-in guest to simulate')

test('a guest with one granted course sees only it, and her answer persists', async ({ page }) => {
  await signInAsGuest(page, 'serve')

  await page.goto('#/learning')
  // Only the area holding her course, with only that course in it.
  await expect(page.getByRole('link', { name: /Creatività/ })).toBeVisible()
  await expect(page.getByRole('link', { name: /Sviluppo/ })).toHaveCount(0)
  await expect(page.getByRole('link', { name: /Lingue/ })).toHaveCount(0)
  await page.getByRole('link', { name: /Creatività/ }).click()
  await expect(page.getByRole('link', { name: /Disegno/ })).toBeVisible()

  // Not granted: a direct link says so instead of opening the course; Vocabolario is its own grant.
  await page.goto('#/learning/backend-interview-lab')
  await expect(page.getByText('Questo corso non è condiviso con te')).toBeVisible()
  await page.goto('#/learning/vocabolario')
  await expect(page.getByText('Questo corso non è condiviso con te')).toBeVisible()

  // Her own course works and an answer survives a reload.
  await page.goto('#/learning/disegno')
  await expect(page.getByRole('progressbar', { name: /^Progresso complessivo/ }).first()).toBeVisible()
  await page
    .getByRole('link', { name: /Il segno/ })
    .first()
    .click()
  await page.getByRole('tab', { name: /^Quiz/ }).click()
  const first = page.locator('fieldset').first().getByRole('button').first()
  await first.click()
  await expect(first).toBeDisabled()
  await page.reload()
  await page.getByRole('tab', { name: /^Quiz/ }).click()
  await expect(page.locator('fieldset').first().getByRole('button').first()).toBeDisabled()

  // Learning shows on her home grid (she holds a grant).
  await page.goto('#/')
  await expect(page.getByRole('link', { name: /Learning/ }).first()).toBeVisible()
})

test('the grants are cached: offline after the first sign-in she still sees only her course', async ({ context }) => {
  const online = await context.newPage()
  await signInAsGuest(online, 'serve')
  await online.goto('#/learning')
  await expect(online.getByRole('link', { name: /Creatività/ })).toBeVisible()
  await online.close()

  // Same browser profile (IndexedDB kept), now nothing reaches the server.
  const offline = await context.newPage()
  await signInAsGuest(offline, 'offline')
  await offline.goto('#/learning')
  await expect(offline.getByRole('link', { name: /Creatività/ })).toBeVisible()
  await expect(offline.getByRole('link', { name: /Sviluppo/ })).toHaveCount(0)
  await offline.goto('#/learning/spagnolo')
  await expect(offline.getByText('Questo corso non è condiviso con te')).toBeVisible()
})

test('Vocabolario shows a guest only the languages of her courses (Tedesco only -> only German)', async ({ page }) => {
  await signInAsGuest(page, 'serve', ['tedesco', 'vocabolario'])
  // Another account on this device had chosen Spanish only: the guest still gets German.
  await page.addInitScript(() => localStorage.setItem('learning.vocab.langs', '["es"]'))

  await page.goto('#/learning/vocabolario')
  await expect(page.getByRole('heading', { name: /Vocabolario/ })).toBeVisible()
  // One language: no picker, and no other language anywhere on the page.
  await expect(page.getByRole('group', { name: 'Lingue' })).toHaveCount(0)
  await page.getByRole('link', { name: /Cibo/ }).first().click()
  await expect(page.getByLabel('Tedesco').first()).toBeVisible()
  for (const other of ['Spagnolo', 'Francese', 'Russo']) await expect(page.getByLabel(other)).toHaveCount(0)
})
