import { deflateRawSync } from 'node:zlib'
import { expect, test } from '@playwright/test'

// RV10: the week's measured screen time is shown and exported as it is, never asked again; the export waits
// for all its parts; an import left out can still be done from the same page. Signed out, invented figures.

const param = (json: unknown) => deflateRawSync(Buffer.from(JSON.stringify(json), 'utf8')).toString('base64url')
const plain = (json: unknown) => Buffer.from(JSON.stringify(json), 'utf8').toString('base64url')
const p2 = (n: number) => String(n).padStart(2, '0')
const dayKey = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`
function thisMonday(): string {
  const d = new Date()
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return dayKey(d)
}

const screen = param({
  v: 1,
  days: [
    {
      date: dayKey(new Date()),
      partial: true,
      mac: 3600,
      iphone: 5400,
      ipad: 0,
      night: 0,
      claude: { active: 0, messages: 0, sessions: 0, night_messages: 0, projects: {} },
      categories: {},
      apps: { iphone: { Fotogram: 1200 }, ipad: {}, mac: {}, web: {} },
    },
  ],
})
const week = plain({
  version: 1,
  week: thisMonday(),
  focus: [{ id: 'f1', title: 'Export focus' }],
  rules: [],
  tasks: [],
  trackers: [],
  sundayCheck: [],
  checkins: [],
})

test('import what was left out, measured screen time, full week export', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  const main = page.getByRole('main')
  await page.goto(`#/import?week=${week}&screen=${screen}`)
  await page.getByRole('checkbox', { name: 'Importa Tempo schermo' }).uncheck()
  await page.getByRole('button', { name: 'Importa', exact: true }).click()
  await expect(page.getByTestId('import-result-week')).toContainText('importato')
  await expect(page.getByTestId('import-result-screen')).toContainText('non selezionato')
  await page.getByRole('checkbox', { name: 'Importa Tempo schermo' }).check()
  await page.getByRole('button', { name: 'Importa quello che manca' }).click()
  await expect(page.getByTestId('import-result-screen')).toContainText('✓')
  await expect(page.getByTestId('import-result-week')).toContainText('✓')
  await expect(page.getByRole('button', { name: /^Importa/ })).toHaveCount(0)

  await page.goto('#/life?vista=settimana')
  await main.getByRole('button', { name: /Tempo schermo/ }).click()
  await expect(main.getByTestId('screen-measured')).toContainText('1h 30m in tutto (0 giorni su 7, settimana in corso)')
  await expect(main.getByRole('button', { name: 'Usa i valori misurati' })).toHaveCount(0)

  await main.getByRole('button', { name: /^📋 Esporta/ }).click()
  await main.getByRole('button', { name: '📋 Esporta la settimana' }).click()
  await expect(main.getByRole('button', { name: 'Copiato ✓' })).toBeVisible()
  const md = await page.evaluate(() => navigator.clipboard.readText())
  expect(md).toContain('Export focus')
  expect(md).toContain('## Screen (measured)')
  expect(md).toContain('1 still in progress, left out')
})
