import { expect, test } from '@playwright/test'

test('Cucina: the three sections are one tap apart; a product opens its food page', async ({ page }) => {
  await page.goto('#/cucina')
  const nav = page.getByRole('navigation', { name: 'Sezioni di Cucina' })
  await page.getByTestId('product').getByRole('link').first().click()
  await expect(page).toHaveURL(/#\/cucina\/glossario\/.+/)

  await page.goto('#/cucina')
  await nav.getByRole('link', { name: 'Glossario' }).click()
  await page.getByRole('button', { name: 'Filtri' }).click()
  await page.getByRole('button', { name: /Confronta/ }).click()
  await expect(page.getByTestId('compare-bar')).toBeVisible()

  await nav.getByRole('link', { name: 'Tecniche' }).click()
  // By name: the Glossario's own search box is still there until the page changes.
  const search = page.getByRole('searchbox', { name: 'Cerca una tecnica o una parola' })
  await expect(search).toBeVisible()
  await expect(page.getByTestId('lesson-card')).toHaveCount(0)
  await search.fill('brunoise')
  await expect(page.getByTestId('lesson-card').first()).toBeVisible()
})
