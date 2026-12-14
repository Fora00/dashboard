import { expect, test, type Page } from '@playwright/test'

// Automatic app-limits habit (owner 14/12/2026, habitAutomatic.ts): from 14/12
// every complete measured day of iPhone screen time marks the day by itself
// (0 extensions kept, N slipped with N on the calendar); today (partial) shows
// "finora N"; no hand controls anywhere. Invented apps and minutes; seeded
// straight into IndexedDB, local-first and signed out.

const NAME = 'Phone auto test habit'

const day = (a: number, b: number, partial = false) => ({
  partial,
  mac: 0,
  iphone: (a + b) * 60,
  ipad: 0,
  night: 0,
  claude: { sessions: 0, seconds: 0, messages: 0, nightMessages: 0, projects: {} },
  categories: {},
  apps: { iphone: { 'App A': a * 60, 'App B': b * 60 }, ipad: {}, mac: {}, web: {} },
})

async function seed(page: Page) {
  await page.evaluate(
    async ({ name, days }) => {
      const open = indexedDB.open('dashboard')
      const idb: IDBDatabase = await new Promise((ok, ko) => {
        open.onsuccess = () => ok(open.result)
        open.onerror = () => ko(open.error)
      })
      const tx = idb.transaction(['habits', 'lifeScreenDays'], 'readwrite')
      tx.objectStore('habits').put({
        id: 'phone-auto-test',
        name,
        emoji: '📵',
        createdAt: new Date('2026-11-02T12:00').getTime(),
        direction: 'avoid',
        grace: 4,
        measure: 'app-limits',
        measureLimits: [
          { app: 'App A', minutes: 30 },
          { app: 'App B', minutes: 10 },
        ],
      })
      for (const [id, data] of days) tx.objectStore('lifeScreenDays').put({ id, data, updatedAt: 1 })
      await new Promise((ok) => (tx.oncomplete = ok))
      idb.close()
    },
    {
      name: NAME,
      days: [
        ['2026-12-13', day(90, 10)],
        ['2026-12-14', day(30, 10)],
        ['2026-12-15', day(60, 10)],
        ['2026-12-16', day(31, 11)],
        ['2026-12-17', day(75, 0, true)],
      ] as const,
    },
  )
}

for (const scheme of ['light', 'dark'] as const) {
  test(`phone habit marks itself from the measured days (${scheme})`, async ({ page }, info) => {
    await page.clock.setFixedTime(new Date('2026-12-17T15:00'))
    await page.emulateMedia({ colorScheme: scheme })
    await page.goto('#/habits')
    await expect(page.getByRole('button', { name: /New habit/ })).toBeVisible()
    await seed(page)
    await page.reload()

    const tile = page.getByRole('button', { name: new RegExp(`^${NAME}: `) })
    await expect(tile).toHaveAccessibleName(/Si segna da sola dai minuti misurati/)
    await expect(page.getByTestId('tile-measure')).toContainText('Oggi finora 3 estensioni')
    await expect(page.getByTestId('tile-measure')).toContainText('Ieri 2 estensioni')
    await page.locator('li', { has: tile }).screenshot({ path: info.outputPath(`tile-${scheme}.png`) })

    // A tap opens the sheet: no hand controls, the calendar is read-only with the day's extensions.
    await tile.click()
    const sheet = page.getByRole('dialog', { name: new RegExp(NAME) })
    await expect(sheet.getByTestId('habit-automatic-note')).toBeVisible()
    await expect(sheet.getByRole('group', { name: 'Oggi: stato' })).toHaveCount(0)
    await expect(sheet.getByRole('radiogroup', { name: 'Stato da applicare' })).toBeHidden()
    await expect(sheet.getByRole('button', { name: /^2026-12-15: .*2 estensioni/ })).toBeDisabled()
    await expect(sheet.getByRole('button', { name: /^2026-12-14: fatto$/ })).toBeVisible()
    await sheet.screenshot({ path: info.outputPath(`sheet-${scheme}.png`), fullPage: false })
  })
}
