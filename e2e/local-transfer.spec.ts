import { expect, test } from '@playwright/test'

test('a file added signed out stays on the device and can be brought back after delete', async ({ page }) => {
  await page.goto('#/local-transfer')
  await expect(page.getByRole('button', { name: 'Aggiungi file' })).toBeVisible()
  await page
    .locator('#main-content input[type="file"]')
    .setInputFiles({ name: 'nota.txt', mimeType: 'text/plain', buffer: Buffer.from('ciao') })

  await page.getByRole('button', { name: /nota\.txt/ }).click()
  await page.getByRole('button', { name: 'Elimina', exact: true }).click()
  await expect(page.getByRole('button', { name: /nota\.txt/ })).toHaveCount(0)
  await page.getByRole('button', { name: 'Annulla' }).click()
  await expect(page.getByRole('button', { name: /nota\.txt/ })).toBeVisible()
})
