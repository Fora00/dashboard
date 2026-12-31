import { expect, test } from '@playwright/test'

// Events (UR1): two rows of controls, compact cards, the rest in Filtri and ⋯. Hand-added events need no events.json.

const TITLE = 'Serata di prova Playwright'

test('add an event, save it from its card, find it under Salvati', async ({ page }) => {
  await page.goto('#/events')
  await page.getByRole('button', { name: 'Nuovo evento' }).click()
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' })
  await page.getByLabel('Titolo *').fill(TITLE)
  await page.getByLabel('Data *').fill(today)
  await page.getByRole('button', { name: 'Aggiungi', exact: true }).click()

  await expect(page.getByRole('heading', { name: 'Appena salvato' })).toBeVisible()
  await page.getByRole('textbox', { name: 'Cerca eventi' }).fill(TITLE)
  const card = page.getByRole('listitem').filter({ hasText: TITLE })
  await expect(card).toHaveCount(1)
  // Under its day's heading the card says only the time.
  await expect(card).toContainText('tutto il giorno')
  await card.getByRole('button', { name: `Salva: ${TITLE}` }).click()
  await page.getByRole('button', { name: /Salvati · 1/ }).click()
  await expect(card.getByRole('button', { name: `Salva: ${TITLE}` })).toHaveAttribute('aria-pressed', 'true')
})

test('Spettacoli is in the menu', async ({ page }) => {
  await page.goto('#/events')
  await page.getByRole('button', { name: /^Altro/ }).click()
  await page
    .getByRole('link', { name: 'Spettacoli' })
    .or(page.getByRole('menuitem', { name: 'Spettacoli' }))
    .click()
  await expect(page).toHaveURL(/#\/events\/shows$/)
})
