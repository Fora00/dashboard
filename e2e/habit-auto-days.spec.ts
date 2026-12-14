import { expect, test, type Page } from '@playwright/test'

// HB-AUTO2: habits marked by the per-day counts of life_auto_days (habitAutoDays.ts): a climbing habit
// from the sessions done in Notion (1 = done, 2+ = Over) and a chats habit from the people reached
// (Minimo 2, Pieno 4, more = Over; today "finora N"). Both automatic: no hand controls, calendar
// read-only, 🤖 automatica + the source chip. Invented names and counts; seeded straight into IndexedDB,
// local-first and signed out.

const CLIMB = 'Auto sessions test habit'
const CHATS = 'Auto chats test habit'

async function seed(page: Page) {
  await page.evaluate(
    async ({ climb, chats }) => {
      const open = indexedDB.open('dashboard')
      const idb: IDBDatabase = await new Promise((ok, ko) => {
        open.onsuccess = () => ok(open.result)
        open.onerror = () => ko(open.error)
      })
      const tx = idb.transaction(['habits', 'lifeAutoDays'], 'readwrite')
      const createdAt = new Date('2026-12-15T09:00').getTime()
      tx.objectStore('habits').put({
        id: 'auto-sessions-test',
        name: climb,
        emoji: '🧗',
        createdAt,
        direction: 'do',
        target: 3,
        measure: 'sessions',
        measureSport: 'climb',
      })
      tx.objectStore('habits').put({
        id: 'auto-chats-test',
        name: chats,
        emoji: '💬',
        createdAt,
        direction: 'do',
        target: 7,
        measure: 'chat-reach',
        measureMealMin: 4,
        minimo: { value: 2, unit: 'persone', scope: 'taps' },
      })
      const days: [string, Record<string, number>][] = [
        ['2026-12-15', { climb: 1, run: 0, reach: 1 }],
        ['2026-12-16', { climb: 2, run: 0, reach: 5 }],
        ['2026-12-17', { climb: 0, run: 0, reach: 3 }],
      ]
      for (const [id, data] of days) tx.objectStore('lifeAutoDays').put({ id, data, updatedAt: 1 })
      await new Promise((ok) => (tx.oncomplete = ok))
      idb.close()
    },
    { climb: CLIMB, chats: CHATS },
  )
}

for (const scheme of ['light', 'dark'] as const) {
  test(`sessions and chats habits mark themselves (${scheme})`, async ({ page }, info) => {
    await page.clock.setFixedTime(new Date('2026-12-17T15:00'))
    await page.emulateMedia({ colorScheme: scheme })
    await page.goto('#/habits')
    await expect(page.getByRole('button', { name: /New habit/ })).toBeVisible()
    await seed(page)
    await page.reload()

    const climb = page.getByRole('button', { name: new RegExp(`^${CLIMB}: `) })
    await expect(climb).toHaveAccessibleName(/Si segna da sola dalle sessioni in Notion/)
    const climbTile = page.locator('li', { has: climb })
    await expect(climbTile.getByTestId('tile-measure')).toContainText('Oggi: ancora nessuna sessione in Notion.')
    await expect(climbTile.getByTestId('habit-automatic')).toBeVisible()
    await expect(climbTile.getByTestId('habit-measure')).toContainText('Notion')

    const chats = page.getByRole('button', { name: new RegExp(`^${CHATS}: `) })
    await expect(chats).toHaveAccessibleName(/Si segna da sola dalle chat/)
    const chatsTile = page.locator('li', { has: chats })
    await expect(chatsTile.getByTestId('tile-measure')).toContainText('Oggi finora 3 persone (Minimo 2, Pieno 4).')
    await expect(chatsTile.getByTestId('habit-measure')).toContainText('chat')
    await chatsTile.screenshot({ path: info.outputPath(`tile-${scheme}.png`) })

    // A tap opens the sheet: no hand controls; the calendar is read-only and shows the marks.
    await climb.click()
    const sheet = page.getByRole('dialog', { name: new RegExp(CLIMB) })
    await expect(sheet.getByTestId('habit-automatic-note')).toBeVisible()
    await expect(sheet.getByRole('group', { name: 'Oggi: stato' })).toHaveCount(0)
    await expect(sheet.getByRole('radiogroup', { name: 'Stato da applicare' })).toBeHidden()
    await expect(sheet.getByRole('button', { name: /^2026-12-15: fatto$/ })).toBeDisabled()
    await expect(sheet.getByRole('button', { name: /^2026-12-16: / })).toBeDisabled()
    await sheet.screenshot({ path: info.outputPath(`sheet-${scheme}.png`), fullPage: false })
  })
}
