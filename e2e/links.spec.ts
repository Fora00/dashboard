import { expect, test } from '@playwright/test'

test('a saved link opens its details, moves to the read section and can be brought back after delete', async ({
  page,
}) => {
  await page.goto('#/links')
  await page.getByLabel('Indirizzo del link').fill('example.org/francobolli')
  await page.getByRole('button', { name: 'Aggiungi', exact: true }).click()
  await expect(page.getByRole('link', { name: /^Apri .*francobolli/ })).toHaveAttribute('target', '_blank')

  await page.getByRole('button', { name: 'Segna come letto' }).click()
  await page.getByRole('button', { name: 'Letti (1)' }).click()
  await page.getByRole('button', { name: /^Dettagli di .*francobolli/ }).click()
  await page.getByRole('button', { name: /^Elimina .*francobolli/ }).click()
  await expect(page.getByRole('link', { name: /francobolli/ })).toHaveCount(0)
  await page.getByRole('button', { name: 'Annulla' }).click()
  await expect(page.getByRole('button', { name: 'Letti (1)' })).toBeVisible()
})
