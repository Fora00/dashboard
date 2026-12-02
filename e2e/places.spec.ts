import { expect, test, type Page } from '@playwright/test'

// Posti da provare: a ListPage config (tags = the kind, "Visitato" = done,
// "Scegli tu" = random pick). Signed out, against Dexie only; survives an
// offline reload.

const row = (page: Page, text: string) => page.getByRole('button', { name: new RegExp(`^${text}`) })

async function addPlace(page: Page, text: string, tag: string) {
  await page.getByRole('textbox', { name: /^Aggiungi un posto da provare$/ }).fill(text)
  await page.getByRole('button', { name: 'Aggiungi', exact: true }).click()
  await row(page, text).click()
  await expect(row(page, text)).toHaveAttribute('aria-expanded', 'true')
  await page.getByRole('combobox', { name: `Aggiungi un tag a ${text}` }).fill(tag)
  await page.getByRole('combobox', { name: `Aggiungi un tag a ${text}` }).press('Enter')
  await row(page, text).click()
  await expect(row(page, text)).toHaveAttribute('aria-expanded', 'false')
}

test('places: add, tag filter, visited, random pick, offline reload', async ({ page, context }) => {
  await page.goto('#/places')
  // Let the service worker take control, so the offline reload below is served from it.
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined))
  await page.reload()
  await expect(page.getByText('Nessun posto da provare')).toBeVisible()

  await addPlace(page, 'Trattoria da Gino', 'Ristorante')
  await addPlace(page, 'Lago di Braies', 'gita')
  await expect(row(page, 'Trattoria da Gino')).toContainText('ristorante')
  await expect(page.getByText('Da provare · 2')).toBeVisible()

  // Tag filter.
  await page.getByRole('button', { name: 'gita', exact: true }).click()
  await expect(row(page, 'Lago di Braies')).toBeVisible()
  await expect(row(page, 'Trattoria da Gino')).toHaveCount(0)
  await page.getByRole('button', { name: '✕ Azzera' }).click()
  await expect(row(page, 'Trattoria da Gino')).toBeVisible()

  // Rename a tag across the list.
  await page.getByRole('button', { name: 'Gestisci i tag' }).click()
  await page.getByRole('button', { name: 'gita 1 voce' }).click()
  await page.getByRole('combobox', { name: 'Nuovo nome per gita' }).fill('Montagna')
  await page.getByRole('button', { name: 'Salva' }).click()
  await expect(row(page, 'Lago di Braies')).toContainText('montagna')
  await expect(row(page, 'Lago di Braies')).not.toContainText('gita')

  // Random pick among the open places.
  await page.getByRole('button', { name: /Scegli tu/ }).click()
  await expect(page.getByRole('button', { name: 'Un’altra' })).toBeVisible()
  await page.getByRole('button', { name: 'Chiudi la scelta' }).click()

  // Visitato = done.
  await page.getByRole('button', { name: 'Segna Trattoria da Gino come visitato' }).click()
  await expect(page.getByText('Visitati · 1')).toBeVisible()
  await expect(page.getByText('Da provare · 1')).toBeVisible()

  await context.setOffline(true)
  await page.reload()
  await expect(page.getByText('Visitati · 1')).toBeVisible()
  await expect(row(page, 'Lago di Braies')).toContainText('montagna')
  await expect(row(page, 'Trattoria da Gino')).toContainText('ristorante')
})
