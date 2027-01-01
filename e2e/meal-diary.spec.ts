import { expect, test } from '@playwright/test'

const TEXT = 'Pasta di prova Playwright'

test('one line adds a meal; opening it edits, deletes and undoes', async ({ page }) => {
  await page.goto('#/meal-diary')
  await page.getByRole('textbox', { name: 'Cosa hai mangiato' }).fill(TEXT)
  await page.getByRole('button', { name: 'Aggiungi', exact: true }).click()
  const row = page.getByRole('button', { name: `Apri ${TEXT}` })
  await expect(row).toBeVisible()
  await expect(page.getByTestId('meals-to-estimate')).toContainText('1 voce senza calorie')

  await row.click()
  await page.getByLabel(/Calorie/).fill('700')
  await page.getByRole('button', { name: 'Salva' }).click()
  await expect(row).toContainText('700')

  await row.click()
  const form = page.locator('form', { has: page.getByLabel('Giorno della voce') })
  await form.getByText('Colazione', { exact: true }).click()
  await form.getByRole('button', { name: 'Salva' }).click()
  await expect(page.getByRole('listitem').filter({ has: row }).getByTitle('Colazione')).toBeVisible()
  await expect(row).toContainText('700')

  await row.click()
  await page.getByRole('button', { name: 'Elimina' }).click()
  // The open form has its own Annulla (and hides the row): wait for it to close.
  await expect(form).toHaveCount(0)
  await expect(row).toHaveCount(0)
  await page.getByRole('button', { name: 'Annulla' }).click()
  await expect(row).toBeVisible()
})
