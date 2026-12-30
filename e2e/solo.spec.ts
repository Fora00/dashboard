import { expect, test } from '@playwright/test'

// SH2: a project alone at app/only/<id>/, to send to other people.
const URL = 'app/only/esercizi/'

test('Esercizi alone: works, installs as itself, and leads nowhere else', async ({ page, request }) => {
  await page.goto(URL)
  await expect(page).toHaveTitle('Esercizi')
  await expect(page.getByTestId('exercise-card').first()).toBeVisible()

  const href = await page.locator('link[rel="manifest"]').getAttribute('href')
  expect(href).toBe('/dashboard/app/only/esercizi/app.webmanifest')
  const manifest = await (await request.get(href!)).json()
  expect(manifest.scope).toBe('/dashboard/app/only/esercizi/')
  for (const icon of manifest.icons) expect((await request.get(icon.src)).headers()['content-type']).toBe('image/png')

  await page.getByTestId('exercise-card').first().click()
  await expect(page.getByText('non sostituiscono un istruttore')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Apri menu' })).toHaveCount(0)
  const links = await page.locator('a').evaluateAll((as) => as.map((a) => a.getAttribute('href')))
  expect(links.length).toBeGreaterThan(0)
  for (const l of links) expect(l).toMatch(/^#\/esercizi/)

  for (const other of ['life', 'soldi', 'settings', '']) {
    await page.goto(`${URL}#/${other}`)
    await expect(page).toHaveURL(/app\/only\/esercizi\/#\/esercizi$/)
  }
})

test('Esercizi alone opens offline', async ({ page, context }) => {
  await page.goto(URL)
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined))
  await context.setOffline(true)
  await page.reload()
  await expect(page).toHaveTitle('Esercizi')
  await page.getByTestId('exercise-card').first().click()
  await expect(page.getByRole('heading', { name: 'Come si fa' })).toBeVisible()
})
