import { deflateRawSync } from 'node:zlib'
import { expect, test, type Page } from '@playwright/test'

// Soldi (MO5): local-first, signed out, against the production build. An empty
// page, an import link previewed and applied on tap, the page built from it
// (compare label, a mid-year budget that is not "over", the table view), then
// a second link that changes one month and empties another, and is
// idempotent. A damaged link is refused. Invented categories and figures only.

type Row = [string, string, 'income' | 'spend' | 'oneoff' | 'pass', number, number | null]

/** The `d` param the way scripts/life-money-link.ts builds it: base64url(deflate-raw(JSON)). */
const link = (from: string, to: string, rows: Row[]) =>
  `#/soldi/import?d=${deflateRawSync(Buffer.from(JSON.stringify({ v: 1, from, to, rows }), 'utf8')).toString('base64url')}`

/** The page opens on the month view (MO19): the period views live under its Andamento tab. */
const periods = (page: Page) =>
  page.getByRole('radiogroup', { name: 'Vista del mese' }).getByRole('radio', { name: 'Andamento' }).click()
/** The period views' own Andamento (MO7), not the month view's tab. */
const trendView = (page: Page) =>
  page.getByRole('radiogroup', { name: 'Vista', exact: true }).getByRole('radio', { name: 'Andamento' }).click()

const first = link('2025-01', '2026-02', [
  ['2025-01', 'Stipendio test', 'income', 200000, null],
  ['2025-01', 'Spesa test', 'auto', -30000, null],
  ['2025-02', 'Stipendio test', 'income', 200000, null],
  ['2025-02', 'Spesa test', 'auto', -30000, null],
  ['2026-01', 'Stipendio test', 'income', 210000, null],
  ['2026-01', 'Spesa test', 'auto', -40000, null],
  ['2026-01', 'Palestra test', 'auto', -5000, null],
  // The budget starts in February: January's spending must not count towards "over".
  ['2026-02', 'Stipendio test', 'income', 210000, null],
  ['2026-02', 'Spesa test', 'auto', -25000, -30000],
  ['2026-02', 'Palestra test', 'auto', -5000, -5000],
  // Gifts: received more than given in 2026, so income this year, spend in 2025.
  ['2025-01', 'Regali test', 'auto', -4000, null],
  ['2026-02', 'Regali test', 'auto', 9000, null],
])

// January 2026 gone from the CSV, February's groceries changed.
const second = link('2026-01', '2026-02', [
  ['2026-02', 'Stipendio test', 'income', 210000, null],
  ['2026-02', 'Spesa test', 'auto', -26000, -30000],
  ['2026-02', 'Palestra test', 'auto', -5000, -5000],
  ['2026-02', 'Regali test', 'auto', 9000, null],
])

test('empty page, import on tap, the page, a replacing import, idempotent', async ({ page }) => {
  await page.goto('#/soldi')
  await expect(page.getByText('Ancora nessun dato')).toBeVisible()

  await page.goto(first)
  await expect(page.getByTestId('money-import-summary')).toHaveText(
    'gen 2025 → feb 2026: 4 nuovi, 0 cambiati, 0 invariati',
  )
  await expect(page.getByTestId('money-import-row')).toHaveCount(4)
  await expect(page.getByTestId('money-import-row').first()).toContainText('+ nuovo')
  await page.getByRole('button', { name: 'Importa (12 righe)' }).click()

  // The page: newest year to date, compared with the same months of the year before.
  await expect(page).toHaveURL(/#\/soldi$/)
  await periods(page)
  await expect(page.getByText(/confronto con gen–feb 2025/)).toBeVisible()
  await expect(page.getByRole('region', { name: 'Totali' })).toContainText('entrate')
  // MO11: the year to date gets a year-end projection (data up to February: 10 months estimated).
  await expect(page.getByTestId('money-projection')).toContainText('A dicembre, a questo ritmo')
  await expect(page.getByTestId('money-projection')).toContainText('10 mesi stimati')
  const spend = page.getByRole('region', { name: 'Uscite per categoria' })
  const groceries = spend.getByRole('listitem').filter({ hasText: 'Spesa test' })
  await expect(groceries).toContainText('(budget feb)')
  await expect(groceries).not.toContainText('▲')

  await page.getByRole('radio', { name: 'Tabella' }).click()
  await expect(page.getByRole('region', { name: 'Tabella mesi' })).toBeVisible()
  await expect(page.getByRole('row').filter({ hasText: 'Spesa test' })).toContainText('(feb)')
  // An auto category that took in more than it spent this year is income this year.
  await expect(page.getByRole('row').filter({ hasText: 'Regali test' })).toContainText('entrata')

  await page.goto(second)
  await expect(page.getByTestId('money-import-summary')).toHaveText(
    'gen 2026 → feb 2026: 0 nuovi, 1 cambiati, 0 invariati, 1 da svuotare',
  )
  await expect(page.getByTestId('money-import-row').filter({ hasText: 'gen 2026' })).toContainText('da svuotare')
  await page.getByRole('button', { name: 'Importa (4 righe)' }).click()
  await expect(page).toHaveURL(/#\/soldi$/)
  await periods(page)

  // Same link again: nothing to write. January is empty on both sides, so it is not listed.
  await page.goto(second)
  await expect(page.getByTestId('money-import-summary')).toHaveText(
    'gen 2026 → feb 2026: 0 nuovi, 0 cambiati, 1 invariati',
  )
  await expect(page.getByTestId('money-import-nothing')).toBeVisible()

  // 2025 is outside the second link's range: still there.
  await page.goto('#/soldi')
  await periods(page)
  await page.getByLabel('Anno').selectOption('2025')
  const spend2025 = page.getByRole('region', { name: 'Uscite per categoria' })
  await expect(spend2025).toContainText('Spesa test')
  // ... and spend the year it did not.
  await expect(spend2025).toContainText('Regali test')
})

test('periods and comparisons (MO6): one month, previous, average, a range across the year end', async ({ page }) => {
  await page.goto(first)
  await page.getByRole('button', { name: 'Importa (12 righe)' }).click()
  await expect(page).toHaveURL(/#\/soldi$/)
  await periods(page)
  const totals = page.getByRole('region', { name: 'Totali' })

  await page.getByLabel('Periodo').selectOption('month')
  await page.getByLabel('Mese', { exact: true }).selectOption('2026-02')
  await page.getByLabel('Confronta con').selectOption('prev')
  await expect(totals).toContainText('feb 2026 · confronto con gen 2026')
  await expect(totals).toContainText('gen 26:')

  await page.getByLabel('Confronta con').selectOption('avg')
  await expect(totals).toContainText('confronto con media mensile storica (4 mesi)')
  await expect(page.getByTestId('money-chart-average')).toBeVisible()

  // Dec 2025 .. Feb 2026 against Dec 2024 .. Feb 2025: only two of those three months have data.
  await page.getByLabel('Periodo').selectOption('range')
  await page.getByLabel('Da', { exact: true }).selectOption('2025-12')
  await page.getByLabel('A', { exact: true }).selectOption('2026-02')
  await page.getByLabel('Confronta con').selectOption('yoy')
  await expect(totals).toContainText('dic 2025 – feb 2026 · confronto con dic 2024 – feb 2025')
  await expect(page.getByTestId('money-compare-note')).toHaveText('Il confronto ha dati solo per 2 mesi su 3.')

  // A chosen year: 2026 against all of 2025's same months.
  await page.getByLabel('Periodo').selectOption('year')
  await page.getByLabel('Confronta con').selectOption('custom')
  await page.getByLabel('Anno di confronto').selectOption('2025')
  await expect(totals).toContainText('gen–feb 2026 · confronto con gen–feb 2025')
})

test('trend view (MO7): super total, moving average, year on year, movers', async ({ page }) => {
  await page.goto(first)
  await page.getByRole('button', { name: 'Importa (12 righe)' }).click()
  await expect(page).toHaveURL(/#\/soldi$/)
  await periods(page)
  await trendView(page)
  // The history runs gen 2025 → feb 2026: 14 months, the empty ones included.
  await expect(page.getByRole('region', { name: 'Super totale' })).toContainText('gen 2025 – feb 2026 (14 mesi)')
  await expect(page.getByRole('group', { name: 'Uscite e media mobile a 3 mesi' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Proiezione a fine anno' })).toContainText('a dicembre')
  // MO15: one row per calendar month; February is the newest month in the data.
  await expect(page.getByTestId('money-season').getByRole('listitem')).toHaveCount(12)
  await expect(page.getByTestId('money-season').getByRole('listitem').nth(1)).toContainText('← ora')
  await expect(page.getByRole('region', { name: 'Anno su anno' })).toContainText('Serve più di un anno di dati.')
  await expect(page.getByTestId('money-rising')).toContainText('Spesa test')
  await page.getByLabel('Finestra').selectOption('12')
  await expect(page.getByRole('region', { name: 'Categorie in movimento' })).toContainText('Servono almeno 24 mesi')
  // The period controls belong to the other views.
  await expect(page.getByLabel('Periodo')).toHaveCount(0)
})

// February's groceries budget changed in GreenBooks (300 → 320 €), the rest as in `first`.
const gbChanged = link('2026-02', '2026-02', [
  ['2026-02', 'Stipendio test', 'income', 210000, null],
  ['2026-02', 'Spesa test', 'auto', -25000, -32000],
  ['2026-02', 'Palestra test', 'auto', -5000, -5000],
  ['2026-02', 'Regali test', 'auto', 9000, null],
])

test('dashboard budgets (MO8): set from the sheet, a GreenBooks change conflicts, resolved, removed', async ({
  page,
}) => {
  await page.goto(first)
  await page.getByRole('button', { name: 'Importa (12 righe)' }).click()
  await expect(page).toHaveURL(/#\/soldi$/)
  await periods(page)
  const spend = page.getByRole('region', { name: 'Uscite per categoria' })
  const groceries = spend.getByRole('listitem').filter({ hasText: 'Spesa test' })

  // 280 € a month from January: January had no budget, February's 300 € (GreenBooks) is overridden on save.
  await groceries.getByRole('button').click()
  const sheet = page.getByRole('dialog', { name: 'Budget · Spesa test' })
  await expect(sheet.getByRole('region', { name: 'Budget GreenBooks' })).toContainText('feb 2026')
  await sheet.getByLabel('Importo al mese (€)').fill('280')
  await sheet.getByLabel('Da mese').selectOption('2026-01')
  await sheet.getByRole('button', { name: 'Salva' }).click()
  await expect(sheet.getByTestId('money-budget-rules')).toContainText('280 €/mese · da gen 2026')
  await sheet.getByRole('button', { name: 'Close' }).click()
  // Spent 400 + 250 against 2 × 280: 90 over, both months budgeted now.
  await expect(groceries).toContainText('/ 560 €')
  await expect(groceries).toContainText('▲ 90 €')
  await expect(groceries).toContainText('budget dashboard')
  await expect(groceries).not.toContainText('conflitto')

  // GreenBooks now says 320 € for February: the pick made on save no longer holds.
  await page.goto(gbChanged)
  await page.getByRole('button', { name: /^Importa/ }).click()
  await expect(page).toHaveURL(/#\/soldi$/)
  await periods(page)
  await expect(groceries).toContainText('⚠ conflitto')
  // Unresolved: GreenBooks is used for February (280 + 320).
  await expect(groceries).toContainText('/ 600 €')
  await groceries.getByRole('button').click()
  await expect(sheet.getByTestId('money-budget-conflicts')).toContainText('feb 2026')
  await expect(sheet.getByTestId('money-budget-conflicts')).toContainText('GreenBooks 320 € · dashboard 280 €')
  await sheet.getByRole('button', { name: 'Usa dashboard' }).click()
  await expect(sheet.getByTestId('money-budget-conflicts')).toHaveCount(0)
  await sheet.getByRole('button', { name: 'Close' }).click()
  await expect(groceries).not.toContainText('conflitto')
  await expect(groceries).toContainText('/ 560 €')

  // The export button, then removing the rule brings GreenBooks back.
  await page.getByRole('button', { name: 'Copia budget per ~/life' }).click()
  await expect(page.getByText(/Copiato/).or(page.getByLabel('Budget in CSV'))).toBeVisible()
  await groceries.getByRole('button').click()
  // Cancel first: nothing removed.
  await sheet.getByRole('button', { name: /^Rimuovi/ }).click()
  const ask = page.getByRole('dialog', { name: 'Rimuovere questo budget?' })
  await ask.getByRole('button', { name: 'Cancel' }).click()
  await expect(sheet.getByTestId('money-budget-rules')).toContainText('280 €/mese')
  await sheet.getByRole('button', { name: /^Rimuovi/ }).click()
  await ask.getByRole('button', { name: 'Rimuovi' }).click()
  await expect(sheet.getByText('Nessun budget impostato qui.')).toBeVisible()
  await sheet.getByRole('button', { name: 'Close' }).click()
  await expect(groceries).not.toContainText('budget dashboard')
  await expect(groceries).toContainText('(budget feb)')

  // The table view opens the same sheet from a spend row (MO9); income rows are plain text.
  await page.getByRole('radio', { name: 'Tabella' }).click()
  await page.getByRole('button', { name: 'Budget di Spesa test' }).click()
  await expect(sheet).toBeVisible()
  await sheet.getByRole('button', { name: 'Close' }).click()
  await expect(page.getByRole('button', { name: 'Budget di Stipendio test' })).toHaveCount(0)
})

test('budget alerts on /soldi (MO12): faster than the month’s pace', async ({ page }) => {
  // On 10 February 2026 the import is from that day: February's budgets are checked at day 10 of 28.
  await page.clock.setFixedTime(new Date(2026, 1, 10, 12))
  await page.goto(first)
  await page.getByRole('button', { name: 'Importa (12 righe)' }).click()
  await expect(page).toHaveURL(/#\/soldi$/)
  await periods(page)
  const alerts = page.getByTestId('money-alerts')
  // Groceries 250 of 300 (pace 107), gym 50 of 50 (pace 18).
  await expect(alerts).toContainText('Spesa test: 250 € su 300 € al giorno 10 su 28 · troppo veloce')
  await expect(alerts).toContainText('Palestra test: 50 € su 50 €')
})

test('savings goal (MO13): set from the sheet, in the tile, the projection and per year; inherited; removed', async ({
  page,
}) => {
  await page.goto(first)
  await page.getByRole('button', { name: 'Importa (12 righe)' }).click()
  await expect(page).toHaveURL(/#\/soldi$/)
  await periods(page)
  const totals = page.getByRole('region', { name: 'Totali' })
  const sheet = page.getByRole('dialog', { name: 'Obiettivo 2026' })

  // 2026 so far: 4290 € in, 3540 € kept (83%). A 90% goal is still 321 € away.
  await expect(page.getByTestId('money-goal-tile')).toHaveCount(0)
  await page.getByRole('button', { name: 'Imposta obiettivo 2026' }).click()
  await expect(sheet.getByTestId('money-goal-note')).toContainText('Nessun obiettivo per il 2026.')
  await expect(sheet.getByTestId('money-goal-note')).toContainText('Vale anche per gli anni dopo')
  await sheet.getByLabel('Messo da parte, in % delle entrate').fill('abc')
  await sheet.getByRole('button', { name: 'Salva' }).click()
  await expect(sheet.getByRole('alert')).toContainText('percentuale da 0 a 100')
  await sheet.getByLabel('Messo da parte, in % delle entrate').fill('90')
  await sheet.getByRole('button', { name: 'Salva' }).click()
  await expect(sheet).toHaveCount(0)
  await expect(totals.getByTestId('money-goal-tile')).toHaveText(/obiettivo 90% · ▼ mancano 321\s€/)
  await expect(page.getByTestId('money-projection-goal')).toContainText('obiettivo 90%: a dicembre ≈')

  // Andamento: per year, 2026 with its goal, 2025 (no goal before it) without.
  await trendView(page)
  const perYear = page.getByRole('table', { name: 'Messo da parte per anno' })
  await expect(perYear.getByRole('row').filter({ hasText: '2026' })).toContainText('90%')
  await expect(perYear.getByRole('row').filter({ hasText: '2025' })).toContainText('—')
  await expect(perYear.getByRole('row')).toHaveCount(3)
  await expect(page.getByRole('region', { name: 'Proiezione a fine anno' })).toContainText('obiettivo 90%')

  // 2025 has no goal of its own and none before it: nothing shown, only the button.
  await page.getByRole('radio', { name: 'Grafici' }).click()
  await page.getByLabel('Anno').selectOption('2025')
  await expect(page.getByTestId('money-goal-tile')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Imposta obiettivo 2025' })).toBeVisible()

  // Another period mode: no goal controls.
  await page.getByLabel('Periodo').selectOption('month')
  await expect(page.getByRole('button', { name: /obiettivo/i })).toHaveCount(0)
  await page.getByLabel('Periodo').selectOption('year')
  await page.getByLabel('Anno').selectOption('2026')

  // Remove, cancelling first.
  await page.getByRole('button', { name: 'Obiettivo 2026' }).click()
  await expect(sheet.getByLabel('Messo da parte, in % delle entrate')).toHaveValue('90')
  await sheet.getByRole('button', { name: 'Rimuovi' }).click()
  const ask = page.getByRole('dialog', { name: 'Rimuovere questo obiettivo?' })
  await expect(ask).toContainText('Il 2026 resterà senza obiettivo.')
  await ask.getByRole('button', { name: 'Cancel' }).click()
  await expect(page.getByTestId('money-goal-tile')).toHaveCount(1)
  await sheet.getByRole('button', { name: 'Rimuovi' }).click()
  await ask.getByRole('button', { name: 'Rimuovi' }).click()
  await expect(sheet).toHaveCount(0)
  await expect(page.getByTestId('money-goal-tile')).toHaveCount(0)
  await expect(page.getByTestId('money-projection-goal')).toHaveCount(0)

  // A goal on 2025 carries into 2026 until 2026 gets its own.
  await page.getByLabel('Anno').selectOption('2025')
  await page.getByRole('button', { name: 'Imposta obiettivo 2025' }).click()
  await page.getByRole('dialog', { name: 'Obiettivo 2025' }).getByLabel('Messo da parte, in % delle entrate').fill('20')
  await page.getByRole('dialog', { name: 'Obiettivo 2025' }).getByRole('button', { name: 'Salva' }).click()
  await page.getByLabel('Anno').selectOption('2026')
  await expect(totals).toContainText('ereditato dal 2025')
  await expect(totals.getByTestId('money-goal-tile')).toHaveText('obiettivo 20% (dal 2025) · ▲ raggiunto')
  await page.getByRole('button', { name: 'Obiettivo 2026' }).click()
  await expect(sheet.getByTestId('money-goal-note')).toContainText('Ereditato dal 2025: 20%.')
  // An inherited goal is not removed from the year that inherits it.
  await expect(sheet.getByRole('button', { name: 'Rimuovi' })).toHaveCount(0)
})

test('category history (MO14): from the row to its page, budget over time, year by year', async ({ page }) => {
  await page.goto(first)
  await page.getByRole('button', { name: 'Importa (12 righe)' }).click()
  await expect(page).toHaveURL(/#\/soldi$/)
  await periods(page)
  await page.getByRole('link', { name: 'Storia di Spesa test' }).click()
  await expect(page).toHaveURL(/#\/soldi\/categoria\/Spesa%20test$/)
  await expect(page.getByRole('heading', { name: 'Spesa test' })).toBeVisible()
  await expect(page.getByRole('group', { name: /Spesa test: uscite e media a 3 mesi/ })).toBeVisible()
  // February 2026 had a 300 € budget and 250 € spent: never over.
  await expect(page.getByTestId('money-cat-over')).toContainText('Mai sopra il budget (1 mese con budget).')
  const years = page.getByRole('region', { name: 'Anno per anno' })
  await expect(years.getByRole('row')).toHaveCount(3)
  await expect(years.getByRole('row').filter({ hasText: '2026' })).toContainText('▲')
  await page.getByRole('button', { name: 'Budget', exact: true }).click()
  await expect(page.getByRole('dialog', { name: 'Budget · Spesa test' })).toBeVisible()
  await page.getByRole('dialog', { name: 'Budget · Spesa test' }).getByRole('button', { name: 'Close' }).click()
  await page.getByRole('link', { name: '← Soldi' }).click()
  await expect(page).toHaveURL(/#\/soldi$/)
  await page.goto('#/soldi/categoria/Non%20esiste')
  await expect(page.getByText('Nessun dato per questa categoria')).toBeVisible()
})

test('a damaged link is refused and writes nothing', async ({ page }) => {
  await page.goto('#/soldi/import?d=not-a-real-link')
  await expect(page.getByText('Link non valido:')).toBeVisible()
  await expect(page.getByRole('button', { name: /^Importa/ })).toHaveCount(0)
  await page.goto('#/soldi')
  await expect(page.getByText('Ancora nessun dato')).toBeVisible()
})

test('Gestione: its own block with the level, out of the categories, a column in the table', async ({ page }) => {
  await page.goto(
    link('2026-01', '2026-02', [
      ['2026-01', 'Stipendio test', 'income', 200000, null],
      ['2026-01', 'Spesa test', 'auto', -50000, null],
      ['2026-01', 'Gestione', 'auto', 3000, null],
      ['2026-02', 'Stipendio test', 'income', 200000, null],
      ['2026-02', 'Spesa test', 'auto', -50000, null],
      ['2026-02', 'Gestione', 'auto', -4500, null],
    ]),
  )
  await page.getByRole('button', { name: 'Importa (6 righe)' }).click()
  await expect(page).toHaveURL(/#\/soldi$/)
  await periods(page)
  const block = page.getByTestId('money-adjust')
  // Net -15 € against 1.000 € out: 1,5%, between the 1% and 2% thresholds.
  await expect(block).toContainText('-15')
  await expect(page.getByTestId('money-adjust-level')).toContainText('da tenere d’occhio')
  await expect(page.getByTestId('money-adjust-level')).toContainText('1,5% delle uscite')
  await expect(page.getByRole('list', { name: 'Gestione mese per mese' }).getByRole('listitem')).toHaveCount(2)
  // Not a spend category, and in kept: 4.000 - 1.000 - 15 = 2.985 €.
  await expect(page.getByRole('region', { name: 'Uscite per categoria' })).not.toContainText('Gestione')
  await expect(page.getByRole('region', { name: 'Totali' })).toContainText('2985')
  await page.screenshot({ path: test.info().outputPath('gestione.png'), fullPage: true })
  await page
    .getByRole('radio', { name: 'Tabella' })
    .or(page.getByRole('tab', { name: 'Tabella' }))
    .click()
  await expect(
    page.getByRole('region', { name: 'Tabella mesi' }).getByRole('columnheader', { name: 'Gestione' }),
  ).toBeVisible()
})

test('month view (MO19): opens on the newest month, tiles, Need/Want drill-down, Entrate, Andamento', async ({
  page,
}) => {
  const rows = [
    ['2026-10', 'Stipendio test', 'income', 200000, null, 'Stipendio', null],
    ['2026-10', 'Affitto test', 'auto', -60000, null, 'Casa test', 'need'],
    ['2026-11', 'Stipendio test', 'income', 210000, null, 'Stipendio', null],
    ['2026-11', 'Affitto test', 'auto', -60000, -60000, 'Casa test', 'need'],
    ['2026-11', 'Spesa test', 'auto', -20000, -30000, 'Casa test', 'need'],
    ['2026-11', 'Giochi test', 'auto', -10000, null, 'Svago test', 'want'],
    ['2026-11', 'Nuova test', 'auto', -1000, null, null, null],
  ]
  const d = deflateRawSync(Buffer.from(JSON.stringify({ v: 1, from: '2026-10', to: '2026-11', rows }), 'utf8'))
  await page.goto(`#/soldi/import?d=${d.toString('base64url')}`)
  await page.getByRole('button', { name: /^Importa \(/ }).click()
  await expect(page).toHaveURL(/#\/soldi$/)
  await expect(page.getByTestId('money-month-label')).toHaveText('nov 2026')
  const tiles = page.getByTestId('money-month-tiles')
  await expect(tiles).toContainText('2100 €')
  await expect(tiles).toContainText('910 €')
  // Budgeted categories only: 900 € budget, 800 € spent.
  await expect(page.getByTestId('money-left')).toContainText('100 €')
  const spend = page.getByTestId('money-spend')
  await expect(spend.getByRole('button', { name: /^Need/ })).toBeVisible()
  await expect(spend.getByRole('button', { name: /Fuori da Need\/Want/ })).toBeVisible()
  await spend.getByRole('button', { name: /^Need/ }).click()
  await spend.getByRole('button', { name: /Casa test/ }).click()
  await expect(spend.getByRole('button', { name: /^Affitto test/ })).toBeVisible()
  await expect(spend.getByRole('link', { name: 'Storico Affitto test' })).toBeVisible()
  await spend.getByRole('button', { name: 'Tutte' }).click()
  await expect(spend.getByRole('button', { name: /^Want/ })).toBeVisible()
  await page.getByRole('radiogroup', { name: 'Vista del mese' }).getByRole('radio', { name: 'Entrate' }).click()
  await expect(page.getByTestId('money-income')).toContainText('Stipendio test')
  await periods(page)
  await expect(page.getByTestId('money-needwant')).toBeVisible()
  await expect(page.getByRole('radiogroup', { name: 'Vista', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Mese precedente' }).click()
  await expect(page.getByTestId('money-month-label')).toHaveText('ott 2026')
})

test('transactions per category (MO20): import, tap a row to list them, history button, month without any', async ({
  page,
}) => {
  const totals = [
    ['2026-10', 'Stipendio test', 'income', 200000, null, 'Stipendio', null],
    ['2026-10', 'Affitto test', 'auto', -60000, null, 'Casa test', 'need'],
    ['2026-11', 'Stipendio test', 'income', 210000, null, 'Stipendio', null],
    ['2026-11', 'Affitto test', 'auto', -60000, null, 'Casa test', 'need'],
    ['2026-11', 'Spesa test', 'auto', -7550, null, 'Casa test', 'need'],
  ]
  const d = deflateRawSync(Buffer.from(JSON.stringify({ v: 1, from: '2026-10', to: '2026-11', rows: totals }), 'utf8'))
  await page.goto(`#/soldi/import?d=${d.toString('base64url')}`)
  await page.getByRole('button', { name: /^Importa \(/ }).click()
  await expect(page).toHaveURL(/#\/soldi$/)

  // MO29: /soldi links to the transactions import page, which says none are in yet.
  await page.getByRole('link', { name: 'Importa transazioni →' }).click()
  await expect(page).toHaveURL(/#\/soldi\/transazioni\/import$/)
  await expect(page.getByTestId('tx-import-stored')).toHaveText('Ancora nessuna transazione importata.')

  // November only: October keeps no transactions.
  const txRows = [
    ['2026-11-03', 'Conto test', 'Spesa test', 'Negozio test', 'nota di prova', -2550],
    ['2026-11-20', 'Carta test', 'Spesa test', 'Mercato test', '', -5000],
    ['2026-11-01', 'Conto test', 'Affitto test', 'Padrone test', '', -60000],
    ['2026-11-27', 'Conto test', 'Stipendio test', 'Ditta test', '', 210000],
  ]
  const t = deflateRawSync(
    Buffer.from(JSON.stringify({ v: 'tx-1', from: '2026-11', to: '2026-11', rows: txRows }), 'utf8'),
  )
  await page.goto(`#/soldi/transazioni/import?d=${t.toString('base64url')}`)
  await expect(page.getByTestId('tx-import-summary')).toHaveText(
    'nov 2026 → nov 2026, mesi: 1 nuovi, 0 cambiati, 0 invariati',
  )
  await expect(page.getByTestId('tx-import-counts')).toHaveText('Transazioni: 4 nuove, 0 cambiate, 0 tolte')
  await page.getByRole('button', { name: 'Importa (4 righe)' }).click()
  await expect(page).toHaveURL(/#\/soldi$/)
  await expect(page.getByTestId('money-month-label')).toHaveText('nov 2026')

  const spend = page.getByTestId('money-spend')
  await spend.getByRole('button', { name: /^Need/ }).click()
  await spend.getByRole('button', { name: /Casa test/ }).click()
  await expect(spend).toContainText('le sue transazioni del mese')
  const row = spend.getByRole('button', { name: /^Spesa test/ })
  await expect(row).toHaveAttribute('aria-expanded', 'false')
  await row.click()
  await expect(row).toHaveAttribute('aria-expanded', 'true')
  const list = spend.getByTestId('tx-list')
  await expect(list.getByTestId('tx-list-head')).toContainText('2 transazioni')
  await expect(list.getByTestId('tx-list-head')).toContainText('−75,50')
  // Newest first, the note under its title, the account, to the cent.
  await expect(list.getByTestId('tx-row')).toHaveCount(2)
  await expect(list.getByTestId('tx-row').first()).toContainText('Mercato test')
  await expect(list.getByTestId('tx-row').first()).toContainText('Carta test')
  await expect(list.getByTestId('tx-row').nth(1)).toContainText('nota di prova')
  await expect(list.getByTestId('tx-row').nth(1)).toContainText('−25,50')
  // Only one open at a time; tapping again closes.
  await spend.getByRole('button', { name: /^Affitto test/ }).click()
  await expect(spend.getByTestId('tx-list')).toHaveCount(1)
  await expect(spend.getByTestId('tx-list')).toContainText('Padrone test')
  await spend.getByRole('button', { name: /^Affitto test/ }).click()
  await expect(spend.getByTestId('tx-list')).toHaveCount(0)
  await row.click()
  await expect(spend.getByTestId('tx-row')).toHaveCount(2)
  await page.screenshot({ path: test.info().outputPath('transactions.png'), fullPage: true })

  // The history page is its own button on the row.
  await spend.getByRole('link', { name: 'Storico Spesa test' }).click()
  await expect(page).toHaveURL(/#\/soldi\/categoria\/Spesa%20test$/)
  await page.getByRole('link', { name: '← Soldi' }).click()
  await expect(page).toHaveURL(/#\/soldi$/)

  // Entrate rows open the same way.
  await page.getByRole('radiogroup', { name: 'Vista del mese' }).getByRole('radio', { name: 'Entrate' }).click()
  const income = page.getByTestId('money-income')
  await income.getByRole('button', { name: /^Stipendio test/ }).click()
  await expect(income.getByTestId('tx-list')).toContainText('Ditta test')
  await expect(income.getByTestId('tx-list')).toContainText('+2100,00')
  await expect(income.getByRole('link', { name: 'Storico Stipendio test' })).toBeVisible()

  // A month with no transactions imported says how to import them.
  await page.getByRole('button', { name: 'Mese precedente' }).click()
  await expect(page.getByTestId('money-month-label')).toHaveText('ott 2026')
  await income.getByRole('button', { name: /^Stipendio test/ }).click()
  await expect(income.getByTestId('tx-none')).toContainText('npm run sync:transazioni:link')
})

test('year view (MO21): Mese | Anno, tiles against the same span, drill-down, biggest spends, bars, budgets', async ({
  page,
}) => {
  // 13 December 2026: the year in progress runs to today, December 2025 counts up to the 13th.
  await page.clock.setFixedTime(new Date(2026, 11, 13, 12))
  const mm = (y: number, m: number) => `${y}-${String(m).padStart(2, '0')}`
  const totals: unknown[][] = []
  for (let m = 1; m <= 12; m++) {
    totals.push([mm(2025, m), 'Stipendio test', 'income', 200000, null, 'Lavoro test', null])
    totals.push([mm(2025, m), 'Affitto test', 'auto', -60000, -60000, 'Casa test', 'need'])
    totals.push([mm(2025, m), 'Spesa test', 'auto', -30000, null, 'Casa test', 'need'])
    totals.push([mm(2026, m), 'Stipendio test', 'income', 210000, null, 'Lavoro test', null])
    totals.push([mm(2026, m), 'Affitto test', 'auto', -60000, -60000, 'Casa test', 'need'])
    totals.push([mm(2026, m), 'Spesa test', 'auto', -20000, -15000, 'Casa test', 'need'])
    totals.push([mm(2026, m), 'Giochi test', 'auto', -10000, null, 'Svago test', 'want'])
  }
  totals.push(['2026-03', 'Rata test *Debiti', 'pass', -90000, null, 'Prestiti', 'debiti'])
  totals.push(['2026-08', 'Viaggio test', 'oneoff', -150000, null, 'Viaggi test', 'want'])
  const d = deflateRawSync(Buffer.from(JSON.stringify({ v: 1, from: '2025-01', to: '2026-12', rows: totals }), 'utf8'))
  await page.goto(`#/soldi/import?d=${d.toString('base64url')}`)
  await page.getByRole('button', { name: /^Importa \(/ }).click()
  await expect(page).toHaveURL(/#\/soldi$/)

  const txRows = [
    // December 2025: only what came before the 14th counts against December 2026 so far.
    ['2025-12-01', 'Conto test', 'Stipendio test', 'Ditta test', '', 200000],
    ['2025-12-05', 'Conto test', 'Spesa test', 'Negozio test', '', -5000],
    ['2025-12-20', 'Conto test', 'Spesa test', 'Negozio test', '', -25000],
    ['2026-02-01', 'Conto test', 'Affitto test', 'Padrone test', '', -60000],
    ['2026-03-02', 'Conto test', 'Rata test *Debiti', 'Banca test', '', -90000],
    ['2026-05-04', 'Carta test', 'Spesa test', 'Mercato test', 'nota di prova', -7550],
    ['2026-08-10', 'Carta test', 'Viaggio test', 'Volo test', '', -150000],
    ['2026-11-21', 'Carta test', 'Spesa test', 'Negozio test', '', -4000],
  ]
  const t = deflateRawSync(
    Buffer.from(JSON.stringify({ v: 'tx-1', from: '2025-12', to: '2026-12', rows: txRows }), 'utf8'),
  )
  await page.goto(`#/soldi/transazioni/import?d=${t.toString('base64url')}`)
  await page.getByRole('button', { name: /^Importa \(/ }).click()
  await expect(page).toHaveURL(/#\/soldi$/)
  await expect(page.getByTestId('money-month-label')).toHaveText('dic 2026')

  // Anno: the mode and the year go in the URL, so a reload keeps them.
  const switcher = page.getByRole('radiogroup', { name: 'Mostra per' })
  await switcher.getByRole('radio', { name: 'Anno' }).click()
  await expect(page).toHaveURL(/vista=anno&anno=2026/)
  await page.reload()
  await expect(page.getByTestId('money-year-label')).toHaveText('2026')

  // Tiles: 12 × 2100 € in, against 11 × 2000 € + the 2000 € of 1 December 2025.
  const tiles = page.getByTestId('money-year-tiles')
  await expect(tiles).toContainText('25.200 €')
  await expect(tiles).toContainText('stesso periodo 2025: 24.000 €')
  await expect(tiles).toContainText('+1200 €')
  await expect(page.getByTestId('money-year-partial')).toHaveText('dic 2025 contato fino al 13, dalle transazioni.')

  // Year budgets: groceries over (240 € of 180 €), rent at 100%; the year in progress says up to when.
  const budgets = page.getByTestId('money-year-budgets')
  await expect(budgets.getByTestId('money-year-budget-row')).toHaveCount(2)
  await expect(budgets.getByTestId('money-year-budget-row').first()).toContainText('Spesa test')
  await expect(budgets.getByTestId('money-year-budget-row').first()).toContainText('133%')
  await expect(budgets.getByTestId('money-year-budget-row').first()).toContainText('+600 € oltre')
  await expect(budgets).toContainText('budget sommati da gennaio a dic compreso')

  // Spese: Need → Casa test → a category opens the year's transactions; the history is its own button.
  const spend = page.getByTestId('money-spend')
  await spend.getByRole('button', { name: /^Need/ }).click()
  await spend.getByRole('button', { name: /Casa test/ }).click()
  await expect(spend).toContainText("le sue transazioni dell'anno")
  await spend.getByRole('button', { name: /^Spesa test/ }).click()
  const list = spend.getByTestId('tx-list')
  await expect(list.getByTestId('tx-row')).toHaveCount(2)
  await expect(list.getByTestId('tx-row').first()).toContainText('21 nov')
  await expect(list.getByTestId('tx-row').nth(1)).toContainText('nota di prova')
  await expect(spend.getByRole('link', { name: 'Storico Spesa test' })).toBeVisible()

  // The biggest spends: the trip first, the loan instalment left out.
  const top = page.getByTestId('money-year-top')
  await expect(top.getByTestId('money-year-top-row')).toHaveCount(4)
  await expect(top.getByTestId('money-year-top-row').first()).toContainText('Volo test')
  await expect(top.getByTestId('money-year-top-row').first()).toContainText('1500,00')
  await expect(top).not.toContainText('Banca test')

  // MO24: what changed against the same span of 2025, the biggest change first; a tap shows the payees.
  const changes = page.getByTestId('money-year-changes')
  await expect(changes).toContainText('Cosa è cambiato rispetto al 2025')
  const change = changes.getByTestId('money-year-change')
  await expect(change.first()).toContainText('Viaggio test')
  await expect(change.nth(1)).toContainText('Giochi test')
  const spesa = change.filter({ hasText: 'Spesa test' })
  await expect(spesa).toContainText('3350 € → 2400 €')
  await expect(spesa).toContainText('▼ −950 €')
  await spesa.getByRole('button').click()
  const payees = spesa.getByTestId('money-year-change-payees')
  await expect(payees.locator('li').first()).toContainText('Mercato test · nuovo')
  await expect(payees.locator('li').nth(1)).toContainText('Negozio test')
  await expect(payees.locator('li').nth(1)).toContainText('−10 €')
  await page.screenshot({ path: test.info().outputPath('year.png'), fullPage: true })
  // MO31: the same year view in dark mode, for a look at the colors.
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.screenshot({ path: test.info().outputPath('year-dark.png'), fullPage: true })
  await page.emulateMedia({ colorScheme: 'light' })

  // Entrate over the year.
  await page.getByRole('radiogroup', { name: "Vista dell'anno" }).getByRole('radio', { name: 'Entrate' }).click()
  await expect(page.getByTestId('money-income')).toContainText('Stipendio test')

  // A past year: whole, with the year before missing; no transactions → the muted line.
  await page.getByRole('button', { name: 'Anno precedente' }).click()
  await expect(page.getByTestId('money-year-label')).toHaveText('2025')
  await expect(page).toHaveURL(/anno=2025/)
  await expect(page.getByTestId('money-year-compare')).toContainText('Nessun dato per il 2024')
  await page.getByRole('button', { name: 'Anno successivo' }).click()

  // Andamento: 12 bars, a tap opens that month in Mese.
  await page.getByRole('radiogroup', { name: "Vista dell'anno" }).getByRole('radio', { name: 'Andamento' }).click()
  await expect(page.getByTestId('money-year-bars')).toBeVisible()
  // MO24: the spending calendar; a day opens its transactions.
  const cal = page.getByTestId('money-year-calendar')
  await cal.getByRole('button', { name: '10 ago: 1500 €' }).click()
  await expect(cal.getByTestId('money-year-calendar-day')).toContainText('Volo test')
  await cal.screenshot({ path: test.info().outputPath('calendar.png') })
  await expect(cal.getByRole('button', { name: '14 dic: nessuna spesa' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Apri mar 2026' }).click()
  await expect(page).toHaveURL(/#\/soldi\?mese=2026-03$/)
  await expect(page.getByTestId('money-month-label')).toHaveText('mar 2026')
  // MO31: the month is in the URL, so a reload keeps it; Anno and back keeps it too.
  await page.reload()
  await expect(page.getByTestId('money-month-label')).toHaveText('mar 2026')
  await switcher.getByRole('radio', { name: 'Anno' }).click()
  await switcher.getByRole('radio', { name: 'Mese' }).click()
  await expect(page.getByTestId('money-month-label')).toHaveText('mar 2026')
  // The month chips under the bars (40px, for the iPhone) open a month too.
  await switcher.getByRole('radio', { name: 'Anno' }).click()
  await page.getByRole('radiogroup', { name: "Vista dell'anno" }).getByRole('radio', { name: 'Andamento' }).click()
  await page.getByTestId('money-year-bars-chips').getByRole('button', { name: 'nov 2026' }).click()
  await expect(page.getByTestId('money-month-label')).toHaveText('nov 2026')

  // MO25: the over-budget chip of Quanto mi resta opens the budget sheet for the shown month.
  await page
    .getByTestId('money-left')
    .getByRole('button', { name: /^Budget Spesa test/ })
    .click()
  const sheet = page.getByRole('dialog', { name: 'Budget · Spesa test' })
  await expect(sheet).toBeVisible()
  await expect(sheet).toContainText('nov 2026')
  await page.keyboard.press('Escape')
  await expect(sheet).toHaveCount(0)
  // …and so does the Budget button of an open category row.
  const monthSpend = page.getByTestId('money-spend')
  await page.getByRole('radiogroup', { name: 'Vista del mese' }).getByRole('radio', { name: 'Spese' }).click()
  await monthSpend.getByRole('button', { name: /^Need/ }).click()
  await monthSpend.getByRole('button', { name: /Casa test/ }).click()
  await monthSpend.getByRole('button', { name: /^Spesa test/ }).click()
  await monthSpend.getByRole('button', { name: 'Budget Spesa test' }).click()
  await expect(sheet).toBeVisible()
  await page.keyboard.press('Escape')

  // MO31: the category history page lists the category's transactions, newest year first.
  await page.goto('#/soldi/categoria/Spesa%20test')
  // MO25: the budget changes, newest first: GreenBooks set 150 € from January 2026.
  await expect(page.getByTestId('money-cat-budget-changes')).toContainText('gen 2026')
  await expect(page.getByTestId('money-cat-budget-changes')).toContainText('nessuno → 150 € · GreenBooks')
  await expect(page.getByLabel('Anno', { exact: true })).toHaveValue('2026')
  const catTx = page.locator('#money-cat-tx')
  await expect(catTx.getByTestId('tx-row')).toHaveCount(2)
  await expect(catTx.getByTestId('tx-row').first()).toContainText('21 nov')
})

test('recurring payments (MO22, MO30): found from the transactions, hide, restore, confirm; old spariti folded; lists capped at 20; category link', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date(2026, 11, 13, 12))
  const mm = (y: number, m: number) => `${y}-${String(m).padStart(2, '0')}`
  const totals: unknown[][] = []
  for (let m = 1; m <= 12; m++) {
    totals.push([mm(2026, m), 'Spesa test', 'auto', -30000, null, 'Casa test', 'need'])
    totals.push([mm(2026, m), 'Abbonamenti test', 'auto', -1099, null, 'Svago test', 'want'])
  }
  const d = deflateRawSync(Buffer.from(JSON.stringify({ v: 1, from: '2026-01', to: '2026-12', rows: totals }), 'utf8'))
  await page.goto(`#/soldi/import?d=${d.toString('base64url')}`)
  await page.getByRole('button', { name: /^Importa \(/ }).click()
  await expect(page).toHaveURL(/#\/soldi$/)

  const txRows: unknown[][] = []
  // A monthly subscription since February 2025, 9,99 € then 10,99 € from March 2026.
  for (let i = 0; i < 23; i++) {
    const idx = 2025 * 12 + 1 + i
    const month = mm(Math.floor(idx / 12), (idx % 12) + 1)
    txRows.push([
      `${month}-05`,
      'Carta test',
      'Abbonamenti test',
      'Streaming test',
      '',
      month >= '2026-03' ? -1099 : -999,
    ])
  }
  // A gym paid monthly from January 2024 to October 2025: sparito more than a year ago.
  for (let m = 0; m < 22; m++) {
    const month = mm(2024 + Math.floor(m / 12), (m % 12) + 1)
    txRows.push([`${month}-15`, 'Carta test', 'Abbonamenti test', 'Palestra test', '', -4000])
  }
  // A yearly insurance in March.
  txRows.push(['2025-03-10', 'Conto test', 'Abbonamenti test', 'Assicurazione test', '', -30000])
  txRows.push(['2026-03-10', 'Conto test', 'Abbonamenti test', 'Assicurazione test', '', -30000])
  // Groceries: 25 in 2026, two or three a month, amounts all over the place: never recurring.
  for (let i = 0; i < 25; i++) {
    const month = mm(2026, Math.floor(i / 2.1) + 1)
    txRows.push([
      `${month}-${String(3 + (i % 3) * 9).padStart(2, '0')}`,
      'Carta test',
      'Spesa test',
      'Negozio test',
      '',
      -(1500 + ((i * 3779) % 9000)),
    ])
  }
  const t = deflateRawSync(
    Buffer.from(JSON.stringify({ v: 'tx-1', from: '2024-01', to: '2026-12', rows: txRows }), 'utf8'),
  )
  await page.goto(`#/soldi/transazioni/import?d=${t.toString('base64url')}`)
  await page.getByRole('button', { name: /^Importa \(/ }).click()
  await expect(page).toHaveURL(/#\/soldi$/)

  // MO27: the month in progress, at its end: the breakdown opens on a tap.
  const forecast = page.getByTestId('money-forecast')
  await expect(forecast).toContainText('18 giorni alla fine')
  await forecast.getByRole('button', { name: 'Come è calcolato' }).click()
  const detail = forecast.getByTestId('money-forecast-detail')
  await expect(detail).toContainText('Già speso311 €')
  await expect(detail).toContainText('Ricorrenti ancora da pagare0 €')
  await expect(detail).toContainText('media di 6 mesi')
  await page.goto('#/soldi?mese=2026-11')
  await expect(page.getByTestId('money-forecast')).toHaveCount(0)
  await page.goto('#/soldi')

  // From /soldi, next to Patrimonio.
  await page.getByRole('link', { name: 'Ricorrenti →' }).click()
  await expect(page).toHaveURL(/#\/soldi\/ricorrenti$/)
  const active = page.getByTestId('recurring-active')
  await expect(active.getByTestId('recurring-row')).toHaveCount(2)
  await expect(page.getByTestId('recurring-total')).toContainText('432 €')
  const streaming = active.getByTestId('recurring-row').filter({ hasText: 'Streaming test' })
  await expect(streaming).toContainText('mensile')
  await expect(streaming.getByTestId('recurring-year')).toHaveText('132 €/anno')
  await expect(streaming.getByTestId('recurring-next')).toHaveText('prossimo 5 gen 2027')
  await expect(streaming.getByTestId('recurring-change')).toHaveText('+1,00 € da mar 2026')
  const insurance = active.getByTestId('recurring-row').filter({ hasText: 'Assicurazione test' })
  await expect(insurance).toContainText('annuale')
  await expect(insurance.getByTestId('recurring-next')).toHaveText('prossimo 10 mar 2027')
  await expect(page.getByText('Negozio test')).toHaveCount(0)
  // MO30: the gym stopped more than a year ago, in a closed fold.
  await expect(page.getByTestId('recurring-gone')).toHaveCount(0)
  const old = page.getByTestId('recurring-old')
  await expect(old.getByTestId('recurring-row')).toHaveCount(0)
  await old.getByRole('button', { name: 'Spariti da più di un anno (1)' }).click()
  await expect(old.getByTestId('recurring-row')).toContainText('Palestra test')

  // Tap: the price history and the payments, newest first.
  await streaming.getByRole('button', { name: /Streaming test/ }).click()
  await expect(streaming.getByTestId('recurring-history')).toContainText('mar 2026: 9,99 € → 10,99 €')
  await expect(streaming.getByTestId('tx-row')).toHaveCount(20)
  await expect(streaming.getByTestId('tx-row').first()).toContainText('5 dic 2026')
  await page.screenshot({ path: test.info().outputPath('recurring.png'), fullPage: true })
  await streaming.getByRole('button', { name: 'Mostra tutti (23)' }).click()
  await expect(streaming.getByTestId('tx-row')).toHaveCount(23)

  // Non è ricorrente → Nascosti, out of the total; restore it.
  await streaming.getByRole('button', { name: 'Non è ricorrente' }).click()
  await expect(active.getByTestId('recurring-row')).toHaveCount(1)
  await expect(page.getByTestId('recurring-total')).toContainText('300 €')
  const hidden = page.getByTestId('recurring-hidden')
  await hidden.getByRole('button', { name: 'Nascosti (1)' }).click()
  await hidden.getByRole('button', { name: /Streaming test/ }).click()
  await hidden.getByRole('button', { name: 'Ripristina' }).click()
  await expect(page.getByTestId('recurring-hidden')).toHaveCount(0)
  await expect(active.getByTestId('recurring-row')).toHaveCount(2)

  // Conferma: a small check, kept after a reload.
  const again = active.getByTestId('recurring-row').filter({ hasText: 'Streaming test' })
  await again.getByRole('button', { name: /Streaming test/ }).click()
  await again.getByRole('button', { name: 'Conferma' }).click()
  await expect(again.getByLabel('confermato')).toBeVisible()
  await page.reload()
  await expect(
    page
      .getByTestId('recurring-active')
      .getByTestId('recurring-row')
      .filter({ hasText: 'Streaming test' })
      .getByLabel('confermato'),
  ).toBeVisible()

  // MO30: the category page links to the recurring ones of that category.
  await page.goto('#/soldi/categoria/Abbonamenti%20test')
  await page.getByTestId('money-cat-recurring').click()
  await expect(page).toHaveURL(/#\/soldi\/ricorrenti\?categoria=Abbonamenti(%20|\+)test$/)
  await expect(page.getByTestId('recurring-filter')).toContainText('Abbonamenti test')
  await expect(page.getByTestId('recurring-active').getByTestId('recurring-row')).toHaveCount(2)
  await page.getByRole('button', { name: 'Tutte le categorie' }).click()
  await expect(page.getByTestId('recurring-filter')).toHaveCount(0)

  // MO21 follow-up: a year list shows the newest 20, then Mostra tutte.
  await page.goto('#/soldi?vista=anno&anno=2026')
  const spend = page.getByTestId('money-spend')
  await spend.getByRole('button', { name: /^Need/ }).click()
  await spend.getByRole('button', { name: /Casa test/ }).click()
  await spend.getByRole('button', { name: /^Spesa test/ }).click()
  await expect(spend.getByTestId('tx-list-head')).toContainText('25 transazioni')
  await expect(spend.getByTestId('tx-row')).toHaveCount(20)
  await spend.getByRole('button', { name: 'Mostra tutte (25)' }).click()
  await expect(spend.getByTestId('tx-row')).toHaveCount(25)
})

test('by payee (MO23): grouped by title, per year or all years, tap for the bars and the payments', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date(2026, 11, 13, 12))
  const mm = (y: number, m: number) => `${y}-${String(m).padStart(2, '0')}`
  const totals: unknown[][] = []
  for (let m = 1; m <= 12; m++) totals.push([mm(2026, m), 'Spesa test', 'auto', -30000, null, 'Casa test', 'need'])
  const d = deflateRawSync(Buffer.from(JSON.stringify({ v: 1, from: '2026-01', to: '2026-12', rows: totals }), 'utf8'))
  await page.goto(`#/soldi/import?d=${d.toString('base64url')}`)
  await page.getByRole('button', { name: /^Importa \(/ }).click()
  await expect(page).toHaveURL(/#\/soldi$/)
  const txRows: unknown[][] = [
    ['2025-06-02', 'Carta test', 'Spesa test', 'Negozio test 12', '', -1000],
    ['2026-01-05', 'Carta test', 'Spesa test', 'NEGOZIO TEST', '', -2000],
    ['2026-03-20', 'Carta test', 'Spesa test', 'Negozio test', '', -3000],
    ['2026-02-10', 'Carta test', 'Spesa test', 'Bar test', '', -400],
  ]
  for (let i = 0; i < 25; i++)
    txRows.push([
      `${mm(2026, (i % 12) + 1)}-${String(1 + Math.floor(i / 12)).padStart(2, '0')}`,
      'Carta test',
      'Spesa test',
      'Forno test',
      '',
      -100,
    ])
  const t = deflateRawSync(
    Buffer.from(JSON.stringify({ v: 'tx-1', from: '2025-06', to: '2026-12', rows: txRows }), 'utf8'),
  )
  await page.goto(`#/soldi/transazioni/import?d=${t.toString('base64url')}`)
  await page.getByRole('button', { name: /^Importa \(/ }).click()
  await expect(page).toHaveURL(/#\/soldi$/)

  await page.getByRole('link', { name: 'Beneficiari →' }).click()
  await expect(page).toHaveURL(/#\/soldi\/beneficiari$/)
  await expect(page.getByLabel('Anno')).toHaveValue('2026')
  const rows = page.getByTestId('payee-row')
  await expect(rows).toHaveCount(3)
  await expect(rows.first()).toContainText('Negozio test')
  await expect(rows.first()).toContainText('2 pagamenti')
  await expect(rows.first().getByTestId('payee-total')).toHaveText('50 €')
  await expect(page.getByTestId('payee-summary')).toContainText('3 beneficiari')

  // Tap: the bars and the payments, newest 20 then Mostra tutti.
  const forno = rows.filter({ hasText: 'Forno test' })
  await forno.getByRole('button', { name: /Forno test/ }).click()
  await expect(forno.getByTestId('payee-bars')).toBeVisible()
  await expect(forno.getByTestId('tx-row')).toHaveCount(20)
  await forno.getByRole('button', { name: 'Mostra tutti (25)' }).click()
  await expect(forno.getByTestId('tx-row')).toHaveCount(25)
  await page.screenshot({ path: test.info().outputPath('payees.png'), fullPage: true })

  // All years: the 2025 payment counts too; the choice is in the URL.
  await page.getByLabel('Anno').selectOption('tutti')
  await expect(page).toHaveURL(/anno=tutti/)
  await expect(rows.first().getByTestId('payee-total')).toHaveText('60 €')
  await page.reload()
  await expect(page.getByLabel('Anno')).toHaveValue('tutti')
  await page.getByLabel('Anno').selectOption('2025')
  await expect(rows).toHaveCount(1)
})

test('search the transactions (MO26): accents and case ignored, totals per year, in the URL', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 13, 12))
  const txRows: unknown[][] = [
    ['2025-05-01', 'Carta test', 'Regali test', 'Libro per Niccolò', '', -2000],
    ['2026-02-01', 'Carta test', 'Svago test', 'Cena', 'compleanno NICCOLO', -5000],
    ['2026-03-01', 'Conto test', 'Regali test', 'Regalo da Niccolò', '', 3000],
    ['2026-04-01', 'Carta test', 'Spesa test', 'Negozio test', '', -1000],
  ]
  const t = deflateRawSync(
    Buffer.from(JSON.stringify({ v: 'tx-1', from: '2025-05', to: '2026-04', rows: txRows }), 'utf8'),
  )
  await page.goto(`#/soldi/transazioni/import?d=${t.toString('base64url')}`)
  await page.getByRole('button', { name: /^Importa \(/ }).click()
  await page.goto('#/soldi/cerca')
  const field = page.getByRole('searchbox', { name: 'Cerca nelle transazioni' })
  await field.fill('niccolo')
  await expect(page).toHaveURL(/q=niccolo/)
  await expect(page.getByTestId('search-summary')).toContainText('3 transazioni · totale −40,00 €')
  await expect(page.getByTestId('search-years')).toContainText('2025 · 1')
  await expect(page.getByTestId('tx-row').first()).toContainText('Regalo da Niccolò')
  await page.reload()
  await expect(page.getByTestId('tx-row')).toHaveCount(3)
  await field.fill('niccolo cena')
  await expect(page.getByTestId('tx-row')).toHaveCount(1)
  await field.fill('zzz')
  await expect(page.getByTestId('search-none')).toBeVisible()
})

test('unusual spending (MO28): far above the usual, a category back after months; dismissed and restored', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date(2026, 11, 13, 12))
  const mm = (y: number, m: number) => `${y}-${String(m).padStart(2, '0')}`
  const totals: unknown[][] = []
  for (let m = 1; m <= 12; m++) totals.push([mm(2026, m), 'Spesa test', 'auto', -30000, null, 'Casa test', 'need'])
  const d = deflateRawSync(Buffer.from(JSON.stringify({ v: 1, from: '2026-01', to: '2026-12', rows: totals }), 'utf8'))
  await page.goto(`#/soldi/import?d=${d.toString('base64url')}`)
  await page.getByRole('button', { name: /^Importa \(/ }).click()
  await expect(page).toHaveURL(/#\/soldi$/)
  const txRows: unknown[][] = [['2025-03-10', 'Carta test', 'Regali test', 'Fiori test', '', -3000]]
  for (let m = 1; m <= 11; m++)
    txRows.push([`${mm(2026, m)}-05`, 'Carta test', 'Spesa test', 'Negozio test', '', -4000])
  txRows.push(['2026-12-02', 'Carta test', 'Spesa test', 'Negozio test', '', -15000])
  txRows.push(['2026-12-06', 'Carta test', 'Regali test', 'Fiori test', '', -2500])
  const t = deflateRawSync(
    Buffer.from(JSON.stringify({ v: 'tx-1', from: '2025-03', to: '2026-12', rows: txRows }), 'utf8'),
  )
  await page.goto(`#/soldi/transazioni/import?d=${t.toString('base64url')}`)
  await page.getByRole('button', { name: /^Importa \(/ }).click()
  await expect(page).toHaveURL(/#\/soldi$/)

  const card = page.getByTestId('money-unusual')
  const rows = card.getByTestId('money-unusual-row')
  await expect(rows).toHaveCount(2)
  await expect(rows.first()).toContainText('Negozio test · 150,00 €')
  await expect(rows.first()).toContainText('di solito 40 € da questo beneficiario')
  await expect(rows.nth(1)).toContainText("tornata: l'ultima volta mar 2025")

  await rows.first().getByRole('button', { name: 'Ok, lo so' }).click()
  await expect(rows).toHaveCount(1)
  await page.reload()
  await expect(rows).toHaveCount(1)
  await card.getByRole('button', { name: 'Nascoste (1)' }).click()
  await card.getByRole('button', { name: 'Ripristina' }).click()
  await expect(rows).toHaveCount(2)
  await expect(card.getByRole('button', { name: /^Nascoste/ })).toHaveCount(0)

  // Another month without anything unusual: no card.
  await page.goto('#/soldi?mese=2026-06')
  await expect(page.getByTestId('money-unusual')).toHaveCount(0)
})
