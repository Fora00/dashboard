import { expect, test } from '@playwright/test'

// Siti (/siti), signed out: add a site by hand from ⋯, open its row, log a change, delete and undo.
// Invented address only.

test('add by hand, note a change, delete and undo', async ({ page }) => {
  await page.goto('#/siti')
  await page.getByRole('button', { name: 'Altro' }).click()
  await page.getByRole('menuitem', { name: 'Aggiungi sito' }).click()
  await page.getByLabel('Indirizzo del sito').fill('example.org/prova-e2e')
  await page.getByLabel('Nome del sito').fill('Sito di prova')
  await page.getByRole('button', { name: 'Aggiungi', exact: true }).click()

  await page.getByRole('button', { name: 'Modifica Sito di prova' }).click()
  await expect(page.getByRole('link', { name: 'Anteprima di Sito di prova' })).toBeVisible()
  await page.getByLabel('Nuova nota per Sito di prova').fill('Cambiare il titolo')
  await page.getByRole('button', { name: '+ Aggiungi modifica' }).click()
  await expect(page.getByTestId('site-open-notes')).toContainText('1')

  await page.getByRole('button', { name: 'Elimina', exact: true }).click()
  await expect(page.getByTestId('site-card')).toHaveCount(0)
  await page.getByRole('button', { name: 'Annulla' }).click()
  await expect(page.getByTestId('site-card')).toHaveCount(1)
})
