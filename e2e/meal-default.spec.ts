import { expect, test } from '@playwright/test'

test('the proposed meal follows the hour when the app comes back, a tapped one stays', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 9, 6, 8, 0) })
  await page.goto('#/meal-diary')
  const add = async (text: string) => {
    await page.getByRole('textbox', { name: 'Cosa hai mangiato' }).fill(text)
    await page.getByRole('button', { name: 'Aggiungi', exact: true }).click()
    return page.getByRole('listitem').filter({ has: page.getByRole('button', { name: `Apri ${text}` }) })
  }
  await expect((await add('Prova uno')).getByTitle('Colazione')).toBeVisible()

  await page.clock.setSystemTime(new Date(2026, 9, 6, 13, 0))
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await expect((await add('Prova due')).getByTitle('Pranzo')).toBeVisible()

  await page.locator('form').getByText('Snack', { exact: true }).click()
  await page.clock.setSystemTime(new Date(2026, 9, 6, 20, 0))
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await expect((await add('Prova tre')).getByTitle('Snack')).toBeVisible()
})
