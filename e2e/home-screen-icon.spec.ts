import { expect, test, type Page } from '@playwright/test'

// IC4 experiment: on a project page the manifest link, apple-touch-icon and
// Home Screen title point at that project, so "Add to Home Screen" makes an
// app that opens it; Home keeps the main app's (the current install).

const head = (page: Page) =>
  page.evaluate(() => ({
    manifest: document.querySelector('link[rel="manifest"]')?.getAttribute('href'),
    icon: document.querySelector('link[rel="apple-touch-icon"]')?.getAttribute('href'),
    icons: document.querySelectorAll('link[rel="apple-touch-icon"]').length,
    title: document.querySelector('meta[name="apple-mobile-web-app-title"]')?.getAttribute('content'),
  }))

test('a project page links its own manifest, icon and name; Home the app ones', async ({ page, request }) => {
  await page.goto('#/')
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
  const app = await head(page)
  expect(app.manifest).toMatch(/\/dashboard\/manifest\.webmanifest$/)
  expect(app).toMatchObject({ icon: '/dashboard/icons/apple-touch-icon.png', icons: 1, title: 'Dashboard' })
  const appManifest = await (await request.get(app.manifest!)).json()
  expect(appManifest.start_url).toBe('.')
  expect(appManifest.short_name).toBe('Dashboard')

  await page.goto('#/climbing')
  await expect.poll(async () => (await head(page)).manifest).toBe('/dashboard/manifests/climbing.webmanifest')
  expect(await head(page)).toMatchObject({
    icon: '/dashboard/icons/projects/climbing.png',
    icons: 1,
    title: 'Climbing',
  })

  const res = await request.get('manifests/climbing.webmanifest')
  expect(res.ok()).toBe(true)
  const m = await res.json()
  expect(m).toMatchObject({
    name: 'Climbing',
    start_url: '/dashboard/#/climbing',
    scope: '/dashboard/',
    id: '/dashboard/app/climbing',
    display: 'standalone',
  })
  expect(m.icons[0].src).toBe('/dashboard/icons/projects/climbing.png')
  expect((await request.get(m.icons[0].src)).ok()).toBe(true)

  // Sub-page keeps the project; back on Home the app manifest returns.
  await page.goto('#/todo')
  await expect.poll(async () => (await head(page)).manifest).toBe('/dashboard/manifests/todo.webmanifest')
  await page.goto('#/')
  await expect.poll(async () => (await head(page)).manifest).toBe(app.manifest)
  expect(await head(page)).toMatchObject({ icon: '/dashboard/icons/apple-touch-icon.png', title: 'Dashboard' })
})

test("a project's start_url opens that project, also offline", async ({ page, context, request }) => {
  const { start_url } = await (await request.get('manifests/climbing.webmanifest')).json()
  // What a Home Screen launch does: load start_url fresh (the last-route restore must not override it).
  await page.goto('#/habits')
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined))
  await page.reload() // now controlled by the service worker
  await context.setOffline(true)
  await page.goto('about:blank') // a cold load, not a hash change
  await page.goto(`http://localhost:4173${start_url}`)
  await expect(page).toHaveURL(/#\/climbing$/)
  await expect.poll(async () => (await head(page)).title).toBe('Climbing')
  // The manifest itself is precached, so it can be read offline too.
  const offlineManifest = await page.evaluate(() =>
    fetch('/dashboard/manifests/climbing.webmanifest').then((r) => r.json() as Promise<{ name: string }>),
  )
  expect(offlineManifest.name).toBe('Climbing')
})
