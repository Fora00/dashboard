import { expect, test, type Page } from '@playwright/test'
import { fillLevels } from './habitLevels'

// Habit detail "Zona pericolosa" (2026-12-01): local-first, signed out and
// offline. Archive / restore in one tap; delete only arms once the habit's
// name is typed, then removes the habit and goes back to /habits. A closed
// habit shows "Chiusa: archiviala a fine settimana".

const NAME = 'Danger test habit'

async function createAndOpen(page: Page) {
  await page.goto('#/habits')
  await page.getByRole('button', { name: /New habit/ }).click()
  const form = page.getByRole('dialog', { name: 'New habit' })
  await form.getByLabel('Nome').fill(NAME)
  await fillLevels(form)
  await form.getByRole('group', { name: 'Engine' }).getByRole('button', { name: 'Mind' }).click()
  await form.getByRole('button', { name: 'Create habit' }).click()
  await expect(form).toBeHidden()
  await page.getByRole('button', { name: `Scheda rapida per ${NAME}` }).click()
  await page
    .getByRole('dialog', { name: new RegExp(NAME) })
    .getByRole('link', { name: /Apri dettaglio/ })
    .click()
  await expect(page).toHaveURL(/#\/habits\/[^/]+$/)
}

test('archive, restore and a delete that needs the typed name, offline', async ({ page, context }) => {
  await createAndOpen(page)
  await context.setOffline(true)

  const zone = page.getByRole('region', { name: 'Zona pericolosa' })
  await expect(zone).toBeVisible()

  // Archive / restore: one tap each way.
  await zone.getByRole('button', { name: '🗄 Archivia' }).click()
  await expect(page.getByText('🗄 Archiviata')).toBeVisible()
  await zone.getByRole('button', { name: '↩ Ripristina' }).click()
  await expect(zone.getByRole('button', { name: '🗄 Archivia' })).toBeVisible()

  // Delete: names the habit, says the history goes for good, arms only on the name.
  await zone.getByRole('button', { name: 'Elimina…' }).click()
  await expect(zone).toContainText(`Eliminare “${NAME}”?`)
  await expect(zone).toContainText('per sempre')
  const field = zone.getByLabel(`Scrivi “${NAME}” per confermare`)
  await expect(field).toBeFocused()
  const del = zone.getByRole('button', { name: 'Elimina per sempre' })
  await expect(del).toBeDisabled()
  await field.fill('Danger')
  await expect(del).toBeDisabled()
  // Escape backs out and clears what was typed.
  await field.press('Escape')
  await expect(del).toBeHidden()

  await zone.getByRole('button', { name: 'Elimina…' }).click()
  await zone.getByLabel(`Scrivi “${NAME}” per confermare`).fill(NAME.toLowerCase())
  await expect(del).toBeEnabled()
  await zone.getByLabel(`Scrivi “${NAME}” per confermare`).press('Enter')
  await expect(page).toHaveURL(/#\/habits$/)
  await expect(page.getByRole('button', { name: `Scheda rapida per ${NAME}` })).toHaveCount(0)
})

test('a closed habit shows the hint to archive it at the end of the week', async ({ page }) => {
  await createAndOpen(page)
  await expect(page.getByTestId('habit-closed-hint')).toHaveCount(0)

  const settings = page.getByRole('region', { name: 'Ciclo e impostazioni' })
  await settings.getByLabel('Fine').fill('2026-11-18')
  await settings.getByRole('group', { name: 'Verdetto' }).getByRole('button', { name: '✕ chiusa' }).click()
  await settings.getByRole('button', { name: 'Salva' }).click()

  const hint = page.getByTestId('habit-closed-hint')
  await expect(hint).toContainText('Chiusa: archiviala a fine settimana.')
  await expect(hint).toContainText('22/11')

  // Archiving it clears the hint.
  await page.getByRole('region', { name: 'Zona pericolosa' }).getByRole('button', { name: '🗄 Archivia' }).click()
  await expect(hint).toHaveCount(0)
})
