import { expect, test } from '@playwright/test'

test('a drawn reading lands in the diary and can be brought back after delete', async ({ page }) => {
  await page.goto('#/tarocchi')
  await page.getByRole('textbox', { name: 'Domanda' }).fill('prova francobolli')
  await page.getByRole('button', { name: /Pesca$/ }).click()
  await page.getByRole('button', { name: 'Chiudi' }).click()

  const row = page.getByRole('button', { name: /prova francobolli/ })
  await row.click()
  await page.getByRole('button', { name: 'Elimina', exact: true }).click()
  await expect(row).toHaveCount(0)
  await page.getByRole('button', { name: 'Annulla' }).click()
  await expect(row).toBeVisible()
})
