import { expect, test } from '@playwright/test'

// Engine history (EA1b): local-first, signed out, against the production
// build. A #/import?engines=… link previews the weeks, Importa writes them
// (no week plan needed), the Month page's Attenzione card shows them as bars,
// and the same link again has nothing to import. Invented numbers only.

/** base64url(JSON), the way scripts/life-engines-link.ts builds `d`. */
const plain = (json: unknown) => Buffer.from(JSON.stringify(json), 'utf8').toString('base64url')

const p2 = (n: number) => String(n).padStart(2, '0')
const dayKey = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`

/** The Monday `back` weeks before this week's, as a day key and as an ISO week. */
function pastWeek(back: number): { monday: string; iso: string } {
  const d = new Date()
  d.setHours(12, 0, 0, 0)
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7) - 7 * back)
  const thursday = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate() + 3))
  const year = thursday.getUTCFullYear()
  const week = Math.floor((thursday.getTime() - Date.UTC(year, 0, 1)) / 86_400_000 / 7) + 1
  return { monday: dayKey(d), iso: `${year}-W${p2(week)}` }
}

const health = { climbs: 1, climbsUnticked: 0, climbMin: 60, climbVote: null, runs: 0, runKm: 0, mealDays: null }
const weeks = [3, 2, 1].map((back, i) => ({
  week: pastWeek(back).iso,
  work: { lines: 10 + i, share: { mind: 60, relationships: 30, system: 10 } },
  talk: { messages: 0, share: {} },
  habitsDone: { emotions: 2 },
  health,
}))
const link = `#/import?engines=${plain({ generated: '2026-12-01', note: 'invented', weeks })}`

test('engine history: preview, import, bars on the Month page, re-import is a no-op', async ({ page }) => {
  await page.goto(link)
  await expect(page).toHaveURL(/#\/import$/)
  await expect(page.getByTestId('engines-import-summary')).toHaveText(
    `${weeks[0]!.week} → ${weeks[2]!.week}: 3 nuove, 0 cambiate, 0 invariate`,
  )
  await expect(page.getByRole('checkbox', { name: 'Importa Engine (storico)' })).toBeChecked()
  await page.getByRole('button', { name: 'Importa', exact: true }).click()
  await expect(page.getByTestId('import-result-engines')).toContainText('✓ Engine (storico): importato')

  await page.goto('#/life')
  await page.getByRole('button', { name: 'Month', exact: true }).click()
  const bar = page.getByTestId(`attention-${pastWeek(1).monday}`)
  await expect(bar).toHaveAttribute('data-source', 'history')
  await expect(bar.getByRole('img')).toHaveAttribute('aria-label', 'Mind 60%, Relationships 30%, System 10%')

  await page.goto(link)
  await expect(page.getByTestId('import-nothing')).toHaveText('Niente da importare: è tutto già aggiornato.')
})
