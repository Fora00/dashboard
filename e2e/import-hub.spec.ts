import { deflateRawSync } from 'node:zlib'
import { expect, test } from '@playwright/test'

// Import hub (IM1): local-first, signed out, against the production build.
// One #/import link with a Siti and a Soldi part shows both previews; money
// unchecked → only the sites are written. A link with a broken Soldi part
// still imports its Siti part. No params: the npm run sync:open hint.
// Oggi (IM3) appends, Life week (IM5) and habits (IM4) import from the hub
// too, and one link can carry Oggi + Soldi together.
// Invented repos, categories, titles, habits and figures only.

/** The `d` param the way the link scripts build it: base64url(deflate-raw(JSON)). */
const param = (json: unknown) => deflateRawSync(Buffer.from(JSON.stringify(json), 'utf8')).toString('base64url')

/** The `d` param of the plain-JSON links (Oggi, week, habits): base64url(JSON), no compression. */
const plain = (json: unknown) => Buffer.from(JSON.stringify(json), 'utf8').toString('base64url')

const p2 = (n: number) => String(n).padStart(2, '0')
const dayKey = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`
function thisMonday(): string {
  const d = new Date()
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return dayKey(d)
}

const now = Date.now()
const sites = param({
  v: 'sites-1',
  fetchedAt: now,
  rows: [
    ['example-user/hub-site', 'https://example-user.github.io/hub-site/', 'Un sito', 0, now, 'built', now],
    ['example-user/hub-blog', 'https://example-user.github.io/hub-blog/', '', 0, now, 'built', now],
  ],
})
const money = param({
  v: 1,
  from: '2026-01',
  to: '2026-01',
  rows: [
    ['2026-01', 'Stipendio test', 'income', 200000, null],
    ['2026-01', 'Spesa test', 'auto', -30000, null],
  ],
})

test('no params: the sync:open hint', async ({ page }) => {
  await page.goto('#/import')
  await expect(page.getByText(/npm run sync:open/)).toBeVisible()
})

test('sites + money previewed together; money unchecked → only sites written', async ({ page }) => {
  await page.goto(`#/import?sites=${sites}&money=${money}`)
  // The params are stripped from the URL once read.
  await expect(page).toHaveURL(/#\/import$/)
  await expect(page.getByTestId('sites-import-summary')).toHaveText(
    '2 nuovi, 0 aggiornati, 0 spariti da GitHub, 0 invariati',
  )
  await expect(page.getByTestId('money-import-summary')).toHaveText(
    'gen 2026 → gen 2026: 1 nuovi, 0 cambiati, 0 invariati',
  )
  const moneyBox = page.getByRole('checkbox', { name: 'Importa Soldi' })
  await expect(moneyBox).toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'Importa Siti' })).toBeChecked()
  await moneyBox.uncheck()

  await page.getByRole('button', { name: 'Importa', exact: true }).click()
  await expect(page.getByTestId('import-result-sites')).toContainText('✓ Siti: importato')
  await expect(page.getByTestId('import-result-money')).toContainText('Soldi: non selezionato')
  // Now up to date: the sites checkbox is off and disabled, money still has its rows.
  await expect(page.getByTestId('import-section-sites').getByTestId('import-section-state')).toHaveText(
    'già aggiornato',
  )
  await expect(page.getByRole('checkbox', { name: 'Importa Siti' })).toBeDisabled()

  await page.getByTestId('import-result-sites').getByRole('link', { name: 'Apri Siti' }).click()
  await expect(page).toHaveURL(/#\/siti$/)
  await expect(page.getByTestId('site-card')).toHaveCount(2)

  await page.goto('#/soldi')
  await expect(page.getByText('Ancora nessun dato')).toBeVisible()

  // The sites link again: already up to date.
  await page.goto(`#/import?sites=${sites}`)
  await expect(page.getByTestId('import-nothing')).toHaveText('Niente da importare: è tutto già aggiornato.')
})

test('a broken section does not block the others', async ({ page }) => {
  await page.goto(`#/import?sites=${sites}&money=not-a-valid-link`)
  await expect(page.getByTestId('import-section-money')).toContainText('Link non valido:')
  await expect(page.getByRole('checkbox', { name: 'Importa Soldi' })).toBeDisabled()
  await expect(page.getByRole('checkbox', { name: 'Importa Soldi' })).not.toBeChecked()
  await expect(page.getByTestId('sites-import-summary')).toBeVisible()

  await page.getByRole('button', { name: 'Importa', exact: true }).click()
  await expect(page.getByTestId('import-result-sites')).toContainText('✓ Siti: importato')
  await page.goto('#/siti')
  await expect(page.getByTestId('site-card')).toHaveCount(2)
})

test('two sites parts refuse the Siti section only', async ({ page }) => {
  await page.goto(`#/import?sites=${sites}&sites=${sites}&money=${money}`)
  await expect(page.getByTestId('import-section-sites')).toContainText('ne serve uno solo')
  await expect(page.getByTestId('money-import-summary')).toBeVisible()
  await page.getByRole('button', { name: 'Importa', exact: true }).click()
  await expect(page.getByTestId('import-result-money')).toContainText('✓ Soldi: importato')
  await page.goto('#/siti')
  await expect(page.getByTestId('site-card')).toHaveCount(0)
})

test('oggi: several days in one link, each previewed and imported on its own day', async ({ page }) => {
  const days = ['2026-01-05', '2026-01-06', '2026-01-07']
  const parts = days.map((day, i) => `oggi=${plain({ day, lines: [`Giorno test ${i + 1}`] })}`)
  await page.goto(`#/import?${parts.join('&')}`)
  await expect(page.getByTestId('oggi-import-summary')).toHaveText(days.map((d) => new RegExp(`^${d}: `)))
  await page.getByRole('button', { name: 'Importa', exact: true }).click()
  await expect(page.getByTestId('import-result-oggi')).toContainText('importato')
  // Opened again, every day already has its line: nothing left to import.
  await page.goto('#/')
  await page.goto(`#/import?${parts.join('&')}`)
  await expect(page.getByTestId('import-nothing')).toBeVisible()
})

test('oggi appends: a title already on the day is skipped, never replaced', async ({ page }) => {
  const day = dayKey(new Date())
  // One line saved from the old /life/oggi page first.
  await page.goto(`#/life/oggi?d=${plain({ day, lines: ['Focus test uno'] })}`)
  await page.getByRole('button', { name: 'Salva' }).click()
  await expect(page).toHaveURL(/#\/life$/)

  const oggi = plain({ day, lines: ['Focus test uno', 'Focus test due', '! Urgenza test'] })
  await page.goto(`#/import?oggi=${oggi}`)
  await expect(page.getByTestId('oggi-import-summary')).toHaveText(`${day}: 2 righe nuove`)
  const lines = page.getByTestId('oggi-import-line')
  await expect(lines.nth(0)).toContainText('già presente')
  await expect(lines.nth(2)).toContainText('Urgenze')
  await expect(page.getByTestId('import-section-oggi')).toContainText('Si aggiunge alla riga già presente')
  await expect(page.getByTestId('import-section-oggi').getByTestId('import-section-state')).toHaveText('2 righe')

  await page.getByRole('button', { name: 'Importa', exact: true }).click()
  await expect(page.getByTestId('import-result-oggi')).toContainText('✓ Oggi: importato')
  await expect(page.getByTestId('import-section-oggi').getByTestId('import-section-state')).toHaveText('già aggiornato')

  // The old page sees all three lines on the day: nothing was replaced.
  await page.goto(`#/life/oggi?d=${oggi}`)
  await expect(page.getByTestId('oggi-import-summary')).toHaveText(`${day}: 0 righe nuove`)
  await expect(page.getByText('Si aggiunge alle 3 righe già presenti')).toBeVisible()
})

test('life week: previewed, imported, then up to date', async ({ page }) => {
  const plan = {
    version: 1,
    week: thisMonday(),
    focus: [{ id: 'f1', title: 'Focus settimana test' }],
    rules: [],
    tasks: [],
    trackers: [],
    sundayCheck: [],
    checkins: [],
  }
  const week = plain(plan)
  await page.goto(`#/import?week=${week}`)
  await expect(page.getByTestId('week-import-title')).toHaveText(`Settimana del ${plan.week}`)
  await expect(page.getByTestId('week-import-diff')).toHaveText('Prima importazione di questa settimana.')
  await page.getByRole('button', { name: 'Importa', exact: true }).click()
  await expect(page.getByTestId('import-result-week')).toContainText('✓ Settimana: importato')

  await page.getByTestId('import-result-week').getByRole('link', { name: 'Apri Settimana' }).click()
  await expect(page.getByText('Focus settimana test')).toBeVisible()

  await page.goto(`#/import?week=${week}`)
  await expect(page.getByTestId('week-import-diff')).toHaveText('Identica al piano salvato: non cambia nulla.')
  await expect(page.getByTestId('import-nothing')).toBeVisible()
})

test('habits: every new and changed habit imported from the hub', async ({ page }) => {
  const habits = plain({
    asOf: '2026-11-02',
    habits: [{ name: 'Habit hub test', emoji: '🧪', engine: 'mind', kind: 'experiment', target: 3 }],
  })
  await page.goto(`#/import?habits=${habits}`)
  await expect(page.getByTestId('habits-import-summary')).toHaveText(/1 new, 0 to change, 0 no change/)
  // No per-row checkboxes in the hub: only the section's own.
  await expect(page.getByTestId('import-section-habits').getByRole('checkbox')).toHaveCount(1)
  await page.getByRole('button', { name: 'Importa', exact: true }).click()
  await expect(page.getByTestId('import-result-habits')).toContainText('✓ Abitudini: importato')

  await page.goto('#/habits')
  await expect(page.getByRole('button', { name: /^Habit hub test: / })).toBeVisible()
  await page.goto(`#/import?habits=${habits}`)
  await expect(page.getByTestId('habits-import-summary')).toHaveText(/0 new, 0 to change, 1 no change/)
})

test('one link with oggi + money imports both', async ({ page }) => {
  const day = dayKey(new Date())
  await page.goto(`#/import?money=${money}&oggi=${plain({ day, lines: ['Focus combinato test'] })}`)
  // Oggi first, whatever the URL order.
  await expect(page.getByTestId(/^import-section-/).first()).toHaveAttribute('data-testid', 'import-section-oggi')
  await expect(page.getByTestId('oggi-import-summary')).toHaveText(`${day}: 1 riga nuova`)
  await expect(page.getByTestId('money-import-summary')).toBeVisible()
  await page.getByRole('button', { name: 'Importa', exact: true }).click()
  await expect(page.getByTestId('import-result-oggi')).toContainText('✓ Oggi: importato')
  await expect(page.getByTestId('import-result-money')).toContainText('✓ Soldi: importato')
  await page.goto('#/soldi')
  await expect(page.getByTestId('money-month-tiles')).toBeVisible()
  await expect(page.getByText('Ancora nessun dato')).toBeHidden()
  // The budget is a closed row at the bottom; the other pages are in ⋯.
  const budget = page.getByRole('button', { name: /^Budget/ })
  await expect(budget).toHaveAttribute('aria-expanded', 'false')
  await budget.click()
  await expect(budget).toHaveAttribute('aria-expanded', 'true')
  await page.getByRole('button', { name: /^Altro/ }).click()
  // Comparisons live on their own page, never on the default one.
  await expect(page.getByLabel('Confronta con')).toHaveCount(0)
  await page.getByText('Confronta periodi', { exact: true }).click()
  await expect(page).toHaveURL(/#\/soldi\/confronta$/)
  await expect(page.getByLabel('Confronta con')).toBeVisible()
})

test('ticks from Things close open Oggi lines only, and a second import finds nothing', async ({ page }) => {
  const day = dayKey(new Date())
  await page.goto(`#/import?oggi=${plain({ day, lines: ['Riga uno', 'Riga due', 'Riga tre'] })}`)
  await page.getByRole('button', { name: 'Importa', exact: true }).click()
  await expect(page.getByTestId('import-result-oggi')).toContainText('importato')

  const ticks = param({
    version: 1,
    rows: [
      { id: `${day}:0`, title: 'Riga uno', state: 'done' },
      { id: `${day}:1`, title: 'Un altro titolo', state: 'done' },
      { id: `${day}:2`, title: 'Riga tre', state: 'cancelled' },
    ],
  })
  await page.goto(`#/import?ticks=${ticks}`)
  await expect(page.getByTestId('ticks-import-summary')).toHaveText('Da chiudere: 2 righe di Oggi')
  await expect(page.getByTestId('ticks-import-line')).toHaveText([/✓ Riga uno/, /✕ Riga tre/])
  await page.getByRole('button', { name: 'Importa', exact: true }).click()
  await expect(page.getByTestId('import-result-ticks')).toContainText('✓ Spunte da Things: importato')
  await expect(page.getByTestId('import-section-ticks').getByTestId('import-section-state')).toHaveText(
    'già aggiornato',
  )
})
