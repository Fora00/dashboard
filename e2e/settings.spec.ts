import { expect, test } from '@playwright/test'

test('the rare settings are closed rows, and deleting asks first', async ({ page }) => {
  await page.goto('#/settings')
  const wipe = page.getByRole('button', { name: 'Cancella i dati del dispositivo' })
  await expect(page.getByRole('button', { name: 'Preferito: Cucina' })).toBeVisible()
  await expect(wipe).toHaveCount(0)

  await page.getByRole('button', { name: 'Cancella dati' }).click()
  await wipe.click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
})
