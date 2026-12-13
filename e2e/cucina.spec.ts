import { expect, test } from '@playwright/test'

// Cucina (CU1): fixed clock on 15 April 2026 (asparagus has just started).
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 3, 15, 12))
})

test('cucina: questo mese, calendario, inizia / finisce, filtro Trentino', async ({ page }) => {
  await page.goto('/#/cucina')
  await expect(page.getByRole('heading', { name: /Cucina/ })).toBeVisible()

  // Questo mese opens on April: asparagus yes, apples and tomatoes no.
  await expect(page.getByTestId('cucina-month')).toHaveText('aprile')
  await expect(page.getByTestId('product').filter({ hasText: 'Asparagi' })).toHaveCount(1)
  await expect(page.getByTestId('product').filter({ hasText: 'Pomodori' })).toHaveCount(0)

  // Filter: only Trentino products.
  await page.getByRole('button', { name: /Solo Trentino/ }).click()
  await expect(page.getByTestId('product').filter({ hasText: 'Asparagi' })).toHaveCount(1)
  await expect(page.getByTestId('product').filter({ hasText: 'Spinaci' })).toHaveCount(0)
  await page.getByRole('button', { name: /Solo Trentino/ }).click()

  // Calendario: grid with the current month column marked and a filled cell.
  await page.getByRole('tab', { name: 'Calendario' }).click()
  const row = page.getByTestId('calendar-row').filter({ hasText: 'Asparagi' })
  await expect(row.locator('td[data-on="1"]')).toHaveCount(2)
  await expect(page.getByRole('columnheader', { name: 'aprile' })).toHaveAttribute('aria-current', 'date')

  // Inizia / finisce: in April, May's newcomers start and the ones ending are shown.
  await page.getByRole('tab', { name: 'Inizia / finisce' }).click()
  await expect(page.getByTestId('cucina-starting').getByText('Fragole')).toBeVisible()
  await expect(page.getByTestId('cucina-ending').getByText('Cavolo nero')).toHaveCount(0)
  await page.getByRole('button', { name: 'Mese precedente' }).click()
  await expect(page.getByTestId('cucina-month')).toHaveText('marzo')
  await expect(page.getByTestId('cucina-ending').getByText('Cavolo nero')).toHaveCount(0)
  await expect(page.getByTestId('cucina-ending').getByText('Arance')).toBeVisible()
})
