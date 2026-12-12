import { deflateRawSync } from 'node:zlib'
import { expect, test } from '@playwright/test'

// Measured screen time (12/12/2026): local-first, signed out, against the
// production build. A #/import?screen=… link previews the days, Importa
// writes them, the week's Tempo schermo section shows the measured view and
// fills the empty Sunday answers on request, and the same link again has
// nothing to import. Invented figures only.

const p2 = (n: number) => String(n).padStart(2, '0')
const dayKey = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`

function thisMonday(): string {
  const d = new Date()
  d.setHours(12, 0, 0, 0)
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return dayKey(d)
}
function plusDays(day: string, n: number): string {
  const d = new Date(`${day}T12:00:00`)
  d.setDate(d.getDate() + n)
  return dayKey(d)
}

const day = (date: string, iphoneMin: number) => ({
  date,
  partial: false,
  mac: 2 * 3600,
  iphone: iphoneMin * 60,
  ipad: 0,
  night: 1200,
  claude: { active: 1800, messages: 12, sessions: 2, night_messages: 0, projects: { alfa: 1800 } },
  categories: { social: { mac: 0, iphone: iphoneMin * 60, ipad: 0 } },
  apps: { iphone: { Fotogram: iphoneMin * 60 }, ipad: {}, mac: { Editor: 7200 }, web: {} },
})

/** deflate-raw + base64url, the way scripts/life-screen-link.ts builds `d`. */
const param = (days: unknown[]) =>
  deflateRawSync(Buffer.from(JSON.stringify({ v: 1, days }), 'utf8')).toString('base64url')

test('screen time: preview, import, measured view, Sunday prefill, re-import is a no-op', async ({ page }) => {
  const monday = thisMonday()
  const plan = {
    version: 1,
    week: monday,
    focus: [],
    rules: [],
    tasks: [],
    trackers: [],
    sundayCheck: [],
    checkins: [],
  }
  await page.goto('#/life/import')
  await page.getByLabel('JSON della settimana').fill(JSON.stringify(plan))
  await page.getByRole('button', { name: /^Salva/ }).click()
  await expect(page).toHaveURL(/#\/life$/)

  const link = `#/import?screen=${param([day(monday, 120), day(plusDays(monday, 1), 60)])}`
  await page.goto(link)
  await expect(page).toHaveURL(/#\/import$/)
  await expect(page.getByTestId('screen-import-summary')).toContainText('2 nuovi, 0 aggiornati, 0 invariati')
  await expect(page.getByTestId('screen-import-week')).toContainText('iPhone 3h 00')
  await page.getByRole('button', { name: 'Importa', exact: true }).click()
  await expect(page.getByTestId('import-result-screen')).toContainText('✓ Tempo schermo: importato')

  await page.goto('#/life')
  const view = page.getByTestId('screen-measured-view')
  await expect(view).toContainText('2 giorni misurati')
  await expect(view).toContainText('Fotogram')
  await expect(page.getByTestId('screen-measured')).toContainText('totale 3h 00, media 1h 30 al giorno')
  await page.getByRole('button', { name: 'Usa i valori misurati' }).click()
  await expect(page.getByRole('button', { name: 'Usa i valori misurati' })).toHaveCount(0)

  await page.goto(link)
  await expect(page.getByTestId('import-nothing')).toHaveText('Niente da importare: è tutto già aggiornato.')
})
