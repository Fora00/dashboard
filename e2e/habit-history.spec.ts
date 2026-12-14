import { expect, test } from '@playwright/test'

// HB-AUTO B2 "Storico modifiche": local-first, signed out and offline. A rule changed in the habit's
// settings (here the slips tolerated a week) lands in the habit's history with its line and the
// "Nota (perché)", next to the creation row, newest first.

const NAME = 'History test habit'

test('editing the grace writes a line in Storico modifiche, offline', async ({ page, context }) => {
  await page.goto('#/habits')
  await page.getByRole('button', { name: /New habit/ }).click()
  const form = page.getByRole('dialog', { name: 'New habit' })
  await form.getByLabel('Nome').fill(NAME)
  await form.getByRole('group', { name: 'Direzione' }).getByRole('button', { name: '🚫 Da evitare' }).click()
  await form
    .getByRole('group', { name: 'Come conto il limite' })
    .getByRole('button', { name: 'scivoloni a settimana' })
    .click()
  await form.getByRole('group', { name: 'Scivoloni tollerati' }).getByRole('button', { name: '1×' }).click()
  await form.getByRole('group', { name: 'Engine' }).getByRole('button', { name: 'Mind' }).click()
  await form.getByRole('button', { name: 'Create habit' }).click()
  await expect(form).toBeHidden()
  await page.getByRole('button', { name: `Scheda rapida per ${NAME}` }).click()
  await page
    .getByRole('dialog', { name: new RegExp(NAME) })
    .getByRole('link', { name: /Apri dettaglio/ })
    .click()
  await expect(page).toHaveURL(/#\/habits\/[^/]+$/)
  await context.setOffline(true)

  const history = page.getByRole('region', { name: 'Storico modifiche' })
  await expect(history).toContainText('Creata')

  const settings = page.getByRole('region', { name: 'Ciclo e impostazioni' })
  await settings.getByRole('group', { name: 'Scivoloni tollerati' }).getByRole('button', { name: '3×' }).click()
  await settings.getByLabel('Nota (perché)').fill('Più margine')
  await settings.getByRole('button', { name: 'Salva' }).click()

  await expect(history.getByTestId('habit-history-row')).toHaveCount(2)
  const newest = history.getByTestId('habit-history-row').first()
  await expect(newest).toContainText('Tolleranza: 1 → 3 scivoloni a settimana')
  await expect(newest).toContainText('Più margine')
  // The note belongs to that change only: the field is empty again.
  await expect(settings.getByLabel('Nota (perché)')).toHaveValue('')
})

test('a rebuilt history from the import hub shows "ricostruito da Life", and imports once', async ({ page }) => {
  const plain = (json: unknown) => Buffer.from(JSON.stringify(json), 'utf8').toString('base64url')
  const habits = plain({
    habits: [{ name: 'Habit rebuilt test', emoji: '🧪', engine: 'mind', direction: 'avoid', grace: 2 }],
  })
  await page.goto(`#/import?habits=${habits}`)
  await page.getByRole('button', { name: 'Importa', exact: true }).click()
  await expect(page.getByTestId('import-result-habits')).toContainText('importato')

  const history = plain({
    rows: [
      {
        habitName: 'Habit rebuilt test',
        validFrom: '2026-11-02',
        rulesPatch: { grace: 2 },
        beforePatch: { grace: 1 },
        note: 'Nota di prova',
      },
    ],
  })
  await page.goto(`#/import?habit-history=${history}`)
  await expect(page.getByTestId('habit-history-import-summary')).toHaveText(/1 nuove, 0 da aggiornare, 0 già presenti/)
  await page.getByRole('button', { name: 'Importa', exact: true }).click()
  await expect(page.getByTestId('import-result-habit-history')).toContainText('importato')
  await page.goto(`#/import?habit-history=${history}`)
  await expect(page.getByTestId('habit-history-import-summary')).toHaveText(/0 nuove, 0 da aggiornare, 1 già presenti/)

  await page.goto('#/habits')
  await page.getByRole('button', { name: 'Scheda rapida per Habit rebuilt test' }).click()
  await page
    .getByRole('dialog', { name: /Habit rebuilt test/ })
    .getByRole('link', { name: /Apri dettaglio/ })
    .click()
  const row = page.getByRole('region', { name: 'Storico modifiche' }).getByTestId('habit-history-row').last()
  await expect(row).toContainText('02/11/2026')
  await expect(row).toContainText('ricostruito da Life')
  await expect(row).toContainText('Tolleranza: 1 → 2 scivoloni a settimana')
  await expect(row).toContainText('Nota di prova')
})
