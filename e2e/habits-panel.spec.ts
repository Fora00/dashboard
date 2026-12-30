import { expect, test, type Locator, type Page } from '@playwright/test'
import { fillLevels } from './habitLevels'

// HB2: Life → Habits is the same panel as the Habits page. Local-first, signed
// out: on #/habits and inside #/life (tabs Oggi and Settimana) the same flow works in place (tap a tile,
// hold for a rest day with its reason, open the detail, re-pick the day from
// the week tab and keep its reason). No navigation away from Life.

function dayKey(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

function thisMonday(): string {
  const d = new Date()
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return dayKey(d)
}

const NAME = 'Panel test habit'

async function hold(page: Page, target: Locator) {
  // In Life the day's focus loads on its own, above the tiles, and pushes them down.
  if (page.url().includes('#/life')) await expect(page.getByRole('heading', { name: /Focus di oggi/ })).toBeVisible()
  await target.hover() // scrolls to it and waits until it stands still
  await page.mouse.down()
  await page.waitForTimeout(800)
  await page.mouse.up()
}

async function sameFlow(page: Page, root: Locator, openWeek?: () => Promise<void>) {
  await root.getByRole('tab', { name: 'Oggi' }).click()
  const tile = root.getByRole('button', { name: new RegExp(`^${NAME}: `) })
  await tile.click()
  await expect(tile).toHaveAttribute('aria-pressed', 'true')

  // Hold: today's state, with the rest reason, in a sheet on the same page.
  await hold(page, tile)
  const pick = page.getByRole('dialog', { name: new RegExp(NAME) })
  await pick.getByRole('button', { name: /Riposo/ }).click()
  await pick.getByRole('button', { name: /Vacanza/ }).click()
  await expect(pick).toBeHidden()
  await expect(tile).toHaveAccessibleName(new RegExp(`^${NAME}: oggi riposo`))

  // ⋯ opens the sheet in place: quick state, the calendar, a link to the page.
  await root.getByRole('button', { name: `Scheda rapida per ${NAME}` }).click()
  const detail = page.getByRole('dialog', { name: new RegExp(NAME) })
  await expect(detail.getByRole('group', { name: 'Oggi: stato' })).toBeVisible()
  await expect(detail.getByRole('region', { name: 'Calendario' })).toBeVisible()
  await expect(detail.getByRole('link', { name: /Apri dettaglio/ })).toBeVisible()
  await detail.getByRole('button', { name: 'Chiudi', exact: true }).click()
  await expect(detail).toBeHidden()

  // Week tab: re-picking Rest for today keeps the reason.
  await root.getByRole('tab', { name: 'Settimana' }).click()
  await openWeek?.()
  await root.getByRole('button', { name: new RegExp(`^${NAME}, ${dayKey()}: `) }).click()
  await root
    .getByRole('group', { name: `Stato del ${dayKey()}` })
    .getByRole('button', { name: '😴 Riposo' })
    .click()
  const reasons = root.getByRole('group', { name: `Motivo del ${dayKey()}` })
  await expect(reasons.getByRole('button', { name: /Vacanza/ })).toHaveAttribute('aria-pressed', 'true')
  await reasons.getByRole('button', { name: 'Tieni il motivo' }).click()
  await expect(reasons).toBeHidden()

  // Clean up for the second run: clear today from the hold sheet.
  await root.getByRole('tab', { name: 'Oggi' }).click()
  await hold(page, tile)
  await page
    .getByRole('dialog', { name: new RegExp(NAME) })
    .getByRole('button', { name: 'Cancella oggi' })
    .click()
  await expect(tile).toHaveAttribute('aria-pressed', 'false')

  // RV9: "Annulla" puts the cleared day back with its reason; the calendar shows it first, then changes it.
  await page.getByRole('button', { name: 'Annulla', exact: true }).click()
  await expect(tile).toHaveAccessibleName(new RegExp(`^${NAME}: oggi riposo`))
  await root.getByRole('button', { name: `Scheda rapida per ${NAME}` }).click()
  await detail.getByRole('button', { name: `${dayKey()}: Riposo` }).click()
  const day = detail.getByTestId('calendar-day')
  await expect(day).toContainText(/Riposo · motivo: .*Vacanza/i)
  await day.getByRole('button', { name: /Togli/ }).click()
  await expect(day).toContainText('Non segnato')
  await detail.getByRole('button', { name: 'Chiudi', exact: true }).click()
  await expect(tile).toHaveAttribute('aria-pressed', 'false')
}

test('the Habits page and Life → Habits run the same flow in place', async ({ page }) => {
  await page.goto('#/habits')
  await page.getByRole('button', { name: /Nuova/ }).click()
  const form = page.getByRole('dialog', { name: 'Nuova abitudine' })
  await expect(form.getByTestId('form-missing')).toContainText('il nome')
  await form.getByLabel('Nome').fill(NAME)
  await fillLevels(form)
  await form.getByRole('group', { name: 'Engine' }).getByRole('button', { name: 'Mind' }).click()
  await expect(form.getByTestId('form-missing')).toBeHidden()
  await form.getByRole('button', { name: 'Crea abitudine' }).click()
  await expect(form).toBeHidden()

  await sameFlow(page, page.locator('main'))

  // M2: "Apri dettaglio" goes to /habits/:id (calendar there), back returns to /habits.
  await page.getByRole('button', { name: `Scheda rapida per ${NAME}` }).click()
  await page
    .getByRole('dialog', { name: new RegExp(NAME) })
    .getByRole('link', { name: /Apri dettaglio/ })
    .click()
  await expect(page).toHaveURL(/#\/habits\/[^/]+$/)
  await expect(page.getByRole('heading', { level: 1, name: new RegExp(NAME) })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Calendario' })).toBeVisible()
  // The settings form is closed until asked.
  const settings = page.getByRole('button', { name: /Modifica abitudine/ })
  await expect(settings).toHaveAttribute('aria-expanded', 'false')
  await settings.click()
  await expect(page.getByRole('main').getByLabel('Nome')).toHaveValue(NAME)
  // M3: the legend explains the neutral "da verificare" day and the week chips.
  await page.getByText('Legenda: colori e icone').click()
  await expect(page.getByTestId('legend-unverified')).toBeVisible()
  await expect(page.getByTestId('legend-chip')).toHaveCount(5)
  await page.getByRole('link', { name: /← Habits/ }).click()
  await expect(page).toHaveURL(/#\/habits$/)

  // The other views open from the ⋯ menu, with a way back.
  await page
    .getByRole('main')
    .getByRole('button', { name: /^Altro/ })
    .click()
  await page.getByRole('menuitem', { name: 'Categorie' }).click()
  await expect(page.getByRole('heading', { name: 'Categorie' })).toBeVisible()
  await page.getByRole('button', { name: '← Oggi' }).click()
  await expect(page.getByRole('tab', { name: 'Oggi' })).toHaveAttribute('aria-selected', 'true')

  // An unknown id goes back to /habits.
  await page.goto('#/habits/no-such-habit')
  await expect(page).toHaveURL(/#\/habits$/)

  // Life needs a week to show its body.
  const plan = {
    version: 1,
    week: thisMonday(),
    focus: [{ id: 'f1', title: 'Focus A' }],
    rules: [],
    tasks: [],
    trackers: [],
    sundayCheck: [],
    checkins: [],
  }
  await page.goto('#/life/import')
  await page.getByLabel('JSON della settimana').fill(JSON.stringify(plan))
  await page.getByRole('button', { name: /^Salva/ }).click()
  await expect(page).toHaveURL(/#\/life\?vista=settimana$/) // saved: the preview shows the same titles
  await expect(page.getByText('Focus A')).toBeVisible()

  // Life's own tabs: today's tiles in Oggi, the week recap in a closed row of Settimana.
  const main = page.locator('main')
  await sameFlow(page, main, () => main.getByRole('button', { name: /^✅ Abitudini/ }).click())
  await expect(page).toHaveURL(/#\/life/)
})
