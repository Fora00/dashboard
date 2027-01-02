import { expect, test } from '@playwright/test'

// The non-negotiable: signed out and offline, every page works against Dexie.

test('a link added offline survives a reload', async ({ page, context }) => {
  await page.goto('#/links')
  const input = page.getByLabel('Indirizzo del link')
  await expect(input).toBeVisible()

  // Wait for the service worker so the shell is cached, then cut the network.
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined))
  await context.setOffline(true)

  await input.fill('example.org/francobolli')
  await page.getByRole('button', { name: 'Aggiungi', exact: true }).click()
  await expect(page.getByText(/francobolli/).first()).toBeVisible()

  await page.reload()
  await expect(page.getByText(/francobolli/).first()).toBeVisible()
})

test('every route renders without an error screen, signed out', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  for (const path of [
    '',
    'habits',
    'links',
    'tarocchi',
    'zine',
    'cucina',
    'esercizi',
    'giochi',
    'viaggi',
    'viaggi/ferrara',
    'strumenti',
    'local-transfer',
    'soldi',
    'siti',
    'life',
    'learning',
    'meal-diary',
    'events',
    'events/interests',
    'settings',
  ]) {
    await page.goto(`#/${path}`)
    await expect(page.locator('#main-content')).toBeVisible()
    await expect(page.getByText(/qualcosa è andato storto/i)).toHaveCount(0)
  }
  expect(errors).toEqual([])
})

test('the settings backup exports a file', async ({ page }) => {
  await page.goto('#/settings')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Esporta backup' }).click()
  expect((await download).suggestedFilename()).toMatch(/^dashboard-backup-\d{4}-\d{2}-\d{2}\.json$/)
})
