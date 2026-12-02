import { deflateRawSync } from 'node:zlib'
import { expect, test } from '@playwright/test'

// Import hub (IM1): local-first, signed out, against the production build.
// One #/import link with a Siti and a Soldi part shows both previews; money
// unchecked → only the sites are written. A link with a broken Soldi part
// still imports its Siti part. No params: the npm run import:open hint.
// Invented repos, categories and figures only.

/** The `d` param the way the link scripts build it: base64url(deflate-raw(JSON)). */
const param = (json: unknown) => deflateRawSync(Buffer.from(JSON.stringify(json), 'utf8')).toString('base64url')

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

test('no params: the import:open hint', async ({ page }) => {
  await page.goto('#/import')
  await expect(page.getByText(/npm run import:open/)).toBeVisible()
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
