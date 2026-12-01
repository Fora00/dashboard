import { expect, test } from '@playwright/test'

// Meal-diary habit (2026-12-01): local-first, signed out and offline. A habit
// to do with "Verifica: diario pasti" ticks itself today once the meal diary
// has an entry for today; the detail says so; a manual rest day wins.

const NAME = 'Meal diary test habit'

test('a meal-diary habit ticks itself when the diary has an entry today', async ({ page, context }) => {
  // Load both pages once online (lazy chunks), then work offline.
  await page.goto('#/meal-diary')
  await expect(page.getByLabel('What did you eat')).toBeVisible()
  await page.goto('#/habits')
  await expect(page.getByRole('button', { name: /New habit/ })).toBeVisible()
  await context.setOffline(true)
  await page.getByRole('button', { name: /New habit/ }).click()
  const form = page.getByRole('dialog', { name: 'New habit' })
  await form.getByLabel('Nome').fill(NAME)
  await form.getByRole('group', { name: 'Engine' }).getByRole('button', { name: 'Physical Health' }).click()
  await form.getByRole('group', { name: 'Verifica' }).getByRole('button', { name: '🍽 diario pasti' }).click()
  await expect(form.getByLabel('Voci al giorno, almeno')).toHaveValue('1')
  await form.getByRole('button', { name: 'Create habit' }).click()
  await expect(form).toBeHidden()

  const tile = page.getByRole('button', { name: new RegExp(`^${NAME}: `) })
  await expect(tile).toHaveAttribute('aria-pressed', 'false')
  await expect(page.locator('main')).toContainText('si spunta da sola quando scrivi nel diario pasti')

  // One entry in the diary for today (placeholder text, never read by the habit).
  await page.goto('#/meal-diary')
  await page.getByLabel('What did you eat').fill('Meal A')
  await page.getByRole('button', { name: 'Add', exact: true }).click()
  await expect(page.getByText('Meal A')).toBeVisible()

  await page.goto('#/habits')
  await expect(tile).toHaveAttribute('aria-pressed', 'true')

  // The detail explains it; the meal text never appears there. (Back online: its lazy chunk was never loaded.)
  await context.setOffline(false)
  await page.getByRole('button', { name: `Scheda rapida per ${NAME}` }).click()
  await page
    .getByRole('dialog', { name: new RegExp(NAME) })
    .getByRole('link', { name: /Apri dettaglio/ })
    .click()
  await expect(page.getByTestId('habit-meal-diary')).toContainText('diario pasti')
  await expect(page.getByTestId('habit-measure')).toContainText('diario pasti')
  await expect(page.locator('main')).not.toContainText('Meal A')
})
