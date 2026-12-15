import { expect, test } from '@playwright/test'

// Cucina Tecniche (CU6): lessons on knife cuts, word index. Static data, works offline.

test('tecniche: lista, ricerca, lezione, figura, lezione collegata', async ({ page }) => {
  await page.goto('/#/cucina/tecniche')
  await expect(page.getByRole('heading', { name: /Tecniche/ })).toBeVisible()
  await expect(page.getByTestId('lesson-card').first()).toBeVisible()

  await page.getByRole('searchbox', { name: /Cerca/ }).fill('brunoise')
  await expect(page.getByTestId('lesson-card')).toHaveCount(1)
  await page.getByTestId('lesson-card').click()

  await expect(page.getByRole('heading', { name: 'Brunoise', level: 1 })).toBeVisible()
  await expect(page.getByTestId('lesson-figure')).toBeVisible()
  await expect(page.getByTestId('lesson-sizes')).toContainText('2 mm')
  await expect(page.getByRole('heading', { name: 'Passi' })).toBeVisible()

  await page
    .getByTestId('related-lessons')
    .getByRole('link', { name: /Julienne/ })
    .click()
  await expect(page.getByRole('heading', { name: 'Julienne', level: 1 })).toBeVisible()
})

test('tecniche: filtro per gruppo, lezione di carne con mappa e tabella', async ({ page }) => {
  await page.goto('/#/cucina/tecniche')
  await page.getByRole('button', { name: 'Cotture' }).click()
  await expect(page.getByTestId('lesson-card').first()).toBeVisible()
  await expect(page.getByTestId('lesson-card').filter({ hasText: 'Frittura' })).toHaveCount(1)
  await expect(page.getByTestId('lesson-card').filter({ hasText: 'Brunoise' })).toHaveCount(0)

  await page.getByRole('button', { name: 'Carne e pesce' }).click()
  await page.getByTestId('lesson-card').filter({ hasText: 'Tagli del manzo' }).click()
  await expect(page.getByRole('heading', { name: 'Tagli del manzo', level: 1 })).toBeVisible()
  await expect(page.getByTestId('lesson-figure')).toBeVisible()
  await expect(page.getByTestId('lesson-table')).toContainText('Controfiletto')
})

test('tecniche: offline, ricerca e indice delle parole', async ({ page, context }) => {
  await page.goto('/#/cucina/tecniche')
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined))
  await page.reload()
  await expect(page.getByTestId('lesson-card').first()).toBeVisible()

  await context.setOffline(true)
  await page.reload()
  await page.getByRole('searchbox', { name: /Cerca/ }).fill('chiffonade')
  await expect(page.getByTestId('lesson-card')).toHaveCount(1)
  await page.getByRole('searchbox', { name: /Cerca/ }).fill('')

  await page.getByTestId('term-index').getByRole('link', { name: 'mirepoix' }).click()
  await expect(page.getByRole('heading', { name: /Dadolata e mirepoix/, level: 1 })).toBeVisible()
  await expect(page.getByTestId('lesson-figure')).toBeVisible()
})
