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
  // Links stay in the project, except the sources: other sites, in a new tab.
  const links = await page.locator('a').evaluateAll((as) =>
    as.map((a) => ({
      href: a.getAttribute('href') ?? '',
      out: (a as HTMLAnchorElement).origin !== location.origin && a.getAttribute('target') === '_blank',
    })),
  )
  const inside = links.filter((l) => !l.out)
  expect(inside.length).toBeGreaterThan(0)
  for (const l of inside) expect(l.href).toMatch(/^#\/esercizi/)
  for (const l of links.filter((l) => l.out)) {
    expect(l.href).toMatch(/^https:\/\//)
    expect(l.href).not.toContain('/dashboard')
  }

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

test('Cosa hai: the list and the weight follow the equipment, also after a reload', async ({ page }) => {
  await page.goto(URL)
  const count = page.getByTestId('exercise-count')
  await expect(count).toBeVisible()
  const all = parseInt(await count.innerText())
  await page.getByRole('button', { name: /^Cosa hai/ }).click()
  await page.getByRole('button', { name: 'Corto (circa 30 cm)' }).click()
  await page.getByRole('button', { name: 'Medio', exact: true }).click()
  for (const kg of ['12', '16', '20']) await page.getByRole('button', { name: kg, exact: true }).click()
  await page.reload()
  await expect(page.getByRole('button', { name: /elastico corto \(medio\), kettlebell 12, 16 e 20 kg/ })).toBeVisible()
  expect(parseInt(await count.innerText())).toBeLessThan(all)
  await page.getByText('Goblet squat con kettlebell').click()
  await expect(page.getByText('Comincia con 12 kg, più avanti 16 e 20.')).toBeVisible()
})

test('votes: 👎 takes an exercise off the list for good, and it can come back', async ({ page }) => {
  await page.goto(URL)
  const count = page.getByTestId('exercise-count')
  await expect(count).toBeVisible()
  const all = parseInt(await count.innerText())
  await page.getByText('Piegamenti sulle braccia').click()
  await page.getByRole('button', { name: '👎 Scarta' }).click()
  await page.getByRole('link', { name: '← Esercizi' }).click()
  await page.reload()
  await expect(count).toHaveText(`${all - 1} esercizi`)
  await expect(page.getByText('Piegamenti sulle braccia')).toHaveCount(0)

  await page.getByRole('button', { name: /Scartati: 1/ }).click()
  await page.getByText('Piegamenti sulle braccia').click()
  await page.getByRole('button', { name: '👍 Mi piace' }).click()
  await page.getByRole('link', { name: '← Esercizi' }).click()
  await expect(count).toHaveText(`${all} esercizi`)
  await page.getByRole('button', { name: '👍 Mi piacciono' }).click()
  await expect(count).toHaveText('1 esercizio')
})

test('own workout: proposed, guided, picked up again after a reload, saved, and nothing asks to sign in', async ({
  page,
}) => {
  await page.goto(`${URL}#/esercizi/allenamento`)
  await page.getByRole('button', { name: '15 min' }).click()
  await page.getByRole('button', { name: 'Proponi l’allenamento' }).click()
  await page.getByRole('button', { name: '10 min' }).click()
  await page.getByRole('button', { name: /Comincia: 10 minuti/ }).click()
  await expect(page.getByRole('timer', { name: 'Tempo totale rimasto' })).toHaveText(/^(10:00|9:5\d)$/)
  // Position, warm-up done, position for the first exercise, first set done.
  await page.getByRole('button', { name: 'Pronto' }).click()
  await page.getByRole('button', { name: 'Fatto' }).click()
  await page.getByRole('button', { name: 'Pronto' }).click()
  await expect(page.getByText(/Serie 1 di \d/)).toBeVisible()
  await page.getByRole('button', { name: 'Serie 1: 1 in più' }).click()
  await page.getByRole('button', { name: 'Fatto' }).click()
  await expect(page.getByText(/Poi la serie 2 di/)).toBeVisible()

  await page.reload()
  await expect(page.getByText(/Poi la serie 2 di/)).toBeVisible()
  await page.getByRole('button', { name: 'Fermati' }).click()
  await expect(page.getByText(/2 serie in/)).toBeVisible()
  await page.getByRole('button', { name: 'Salva' }).click()
  await expect(page.getByText('Questa settimana: 1 di 3.')).toBeVisible()
  await expect(page.getByText(/Accedi/)).toHaveCount(0)
  await page.getByRole('link', { name: /Storico e backup/ }).click()
  await expect(page.getByRole('button', { name: /Allenamento A/ })).toBeVisible()
})
