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

test('a reading for someone else is not saved, unless asked', async ({ page }) => {
  await page.goto('#/tarocchi')
  const question = page.getByRole('textbox', { name: 'Domanda' })
  const row = page.getByRole('button', { name: /domanda di un amico/ })
  await page.getByRole('checkbox', { name: /non salvare/ }).check()

  await question.fill('domanda di un amico')
  await page.getByRole('button', { name: /Pesca$/ }).click()
  await expect(page.getByText('Non salvata')).toBeVisible()
  await page.getByRole('button', { name: 'Chiudi' }).click()
  await expect(page.getByText('Nessuna lettura')).toBeVisible()
  await expect(row).toHaveCount(0)

  await question.fill('domanda di un amico')
  await page.getByRole('button', { name: /Pesca$/ }).click()
  await page.getByRole('button', { name: 'Salva nel diario' }).click()
  await expect(page.getByRole('textbox', { name: 'Note della lettura' })).toBeVisible()
  await page.getByRole('button', { name: 'Chiudi' }).click()
  await expect(row).toBeVisible()
})
