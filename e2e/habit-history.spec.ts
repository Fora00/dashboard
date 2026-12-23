import { expect, test } from '@playwright/test'
import { fillLevels } from './habitLevels'

// The habit page's "Storico" (owner, 2026-12-23): collapsed, and complete. Every save is its own row, also a
// change undone the same day; check-offs never show.
test('Storico: collapsed, one row per save, no check-offs', async ({ page }, info) => {
  await page.goto('#/habits')
  await page.getByRole('button', { name: /New habit/ }).click()
  const form = page.getByRole('dialog', { name: 'New habit' })
  await form.getByLabel('Nome').fill('Habit A')
  await fillLevels(form)
  await form.getByRole('group', { name: 'Engine' }).getByRole('button', { name: 'Mind' }).click()
  await form.getByRole('button', { name: 'Create habit' }).click()
  await expect(form).toBeHidden()
  await page.getByRole('button', { name: /^Habit A: / }).click()

  await page.getByRole('button', { name: 'Scheda rapida per Habit A' }).click()
  await page
    .getByRole('dialog', { name: /Habit A/ })
    .getByRole('link', { name: /Apri dettaglio/ })
    .click()

  const history = page.getByTestId('habit-history')
  const rows = history.getByTestId('habit-history-row')
  const settings = page.getByRole('region', { name: 'Ciclo e impostazioni' })
  await expect(rows).toHaveCount(1)
  await expect(rows.first()).toBeHidden()

  await settings.getByLabel('Nome').fill('Habit B')
  await settings.getByLabel('Nota (perché)').fill('nome più chiaro')
  await settings.getByRole('button', { name: 'Salva', exact: true }).click()
  await expect(rows).toHaveCount(2)
  await settings.getByLabel('Nome').fill('Habit A')
  await settings.getByRole('button', { name: 'Salva', exact: true }).click()
  await expect(rows).toHaveCount(3)

  await history.getByText('🕘 Storico').click()
  await expect(rows.nth(0)).toContainText('Nome: Habit B → Habit A')
  await expect(rows.nth(1)).toContainText('Nome: Habit A → Habit B')
  await expect(rows.nth(1)).toContainText('nome più chiaro')
  await expect(rows.nth(2)).toContainText('Creata')
  await history.screenshot({ path: info.outputPath('storico.png') })
})
