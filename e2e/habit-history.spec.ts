import { expect, test } from '@playwright/test'
import { fillLevels } from './habitLevels'

// The habit page's "Storico" (owner, 2026-12-23): collapsed, and complete. Every save is its own row, also a
// change undone the same day; check-offs never show.
test('Storico: collapsed, one row per save, no check-offs', async ({ page }, info) => {
  await page.goto('#/habits')
  await page.getByRole('button', { name: /Nuova/ }).click()
  const form = page.getByRole('dialog', { name: 'Nuova abitudine' })
  await form.getByLabel('Nome').fill('Habit A')
  await fillLevels(form)
  await form.getByRole('group', { name: 'Engine' }).getByRole('button', { name: 'Mind' }).click()
  await form.getByRole('button', { name: 'Crea abitudine' }).click()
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
  await settings.getByRole('button', { name: /Modifica abitudine/ }).click()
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

  // The page of every habit's changes, each row linking to its habit and back.
  await page.goto('#/habits')
  await page
    .getByRole('main')
    .getByRole('button', { name: /^Altro/ })
    .click()
  await page.getByRole('menuitem', { name: 'Storico' }).click()
  await expect(page).toHaveURL(/#\/habits\/storico$/)
  const all = page.getByTestId('habits-history-row')
  await expect(all).toHaveCount(3)
  await expect(all.first()).toContainText('Nome: Habit B → Habit A')
  await page.screenshot({ path: info.outputPath('storico.png') })
  await all.first().getByRole('link').click()
  await expect(page.getByRole('heading', { level: 1, name: /Habit A/ })).toBeVisible()
  await page.getByRole('link', { name: /^←/ }).click()
  await expect(page).toHaveURL(/#\/habits\/storico$/)
})
