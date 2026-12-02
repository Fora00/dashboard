import { expect, test, type Page } from '@playwright/test'
import { fillLevels } from './habitLevels'

// HB5c: the folded "Pattern" card on a habit page. Seeded history (60 days) where Acqua is done only
// on the days Corsa is done, and Corsa's missed days carry reasons. Local-first, signed out, offline.

async function create(page: Page, name: string) {
  await page.getByRole('button', { name: /New habit/ }).click()
  const form = page.getByRole('dialog', { name: 'New habit' })
  await form.getByLabel('Nome').fill(name)
  await fillLevels(form)
  await form.getByRole('group', { name: 'Engine' }).getByRole('button', { name: 'Mind' }).click()
  await form.getByRole('button', { name: 'Create habit' }).click()
  await expect(form).toBeHidden()
}

const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** Writes 60 days of checks for the two habits straight into Dexie's IndexedDB and ages both habits. */
async function seed(page: Page, days: string[]) {
  await page.evaluate(async (ds) => {
    const open = () =>
      new Promise<IDBDatabase>((res, rej) => {
        const r = indexedDB.open('dashboard')
        r.onsuccess = () => res(r.result)
        r.onerror = () => rej(r.error)
      })
    const idb = await open()
    const done = (tx: IDBTransaction) => new Promise<void>((res) => (tx.oncomplete = () => res()))
    const habits = await new Promise<{ id: string; name: string; createdAt: number }[]>((res) => {
      const q = idb.transaction('habits').objectStore('habits').getAll()
      q.onsuccess = () => res(q.result)
    })
    const corsa = habits.find((h) => h.name === 'Corsa pattern')!
    const acqua = habits.find((h) => h.name === 'Acqua pattern')!
    const tx = idb.transaction(['habits', 'habitChecks'], 'readwrite')
    for (const h of [corsa, acqua]) tx.objectStore('habits').put({ ...h, createdAt: Date.now() - 70 * 86_400_000 })
    ds.forEach((day, i) => {
      const corsaDone = i % 2 === 0
      const store = tx.objectStore('habitChecks')
      const base = { day, createdAt: Date.now() }
      if (corsaDone) store.put({ ...base, id: `c-${i}`, habitId: corsa.id })
      else
        store.put({ ...base, id: `c-${i}`, habitId: corsa.id, status: 'fail', note: i % 4 === 1 ? 'energy' : 'forgot' })
      if (corsaDone) store.put({ ...base, id: `a-${i}`, habitId: acqua.id })
      else store.put({ ...base, id: `a-${i}`, habitId: acqua.id, status: 'fail' })
    })
    await done(tx)
    idb.close()
  }, days)
}

test('the Pattern card is folded, then shows what goes together and why days were missed', async ({
  page,
  context,
}) => {
  await page.goto('#/habits')
  await create(page, 'Corsa pattern')
  await create(page, 'Acqua pattern')
  const days = Array.from({ length: 60 }, (_, i) => dayKey(new Date(Date.now() - (60 - i) * 86_400_000)))
  await seed(page, days)
  await page.reload()

  await page.getByRole('button', { name: 'Scheda rapida per Corsa pattern' }).click()
  await page
    .getByRole('dialog', { name: /Corsa pattern/ })
    .getByRole('link', { name: /Apri dettaglio/ })
    .click()
  await expect(page).toHaveURL(/#\/habits\/[^/]+$/)

  // The page chunk is loaded; from here on it works offline.
  await context.setOffline(true)
  const card = page.getByTestId('habit-patterns')
  await expect(card).toBeVisible()
  await expect(card).not.toHaveAttribute('open', '')
  const summary = card.locator('summary')
  expect((await summary.boundingBox())?.height).toBeGreaterThanOrEqual(40)

  await summary.click()
  await expect(card).toHaveAttribute('open', '')
  await expect(card.getByRole('region', { name: 'Abitudini che vanno insieme' })).toContainText(
    'Acqua pattern ✅ 100% (altrimenti 0%)',
  )
  const reasons = card.getByRole('region', { name: 'Motivi dei giorni saltati' })
  await expect(reasons).toContainText('Energia')
  await expect(reasons).toContainText('Dimenticato')
  await expect(card.getByRole('img', { name: /Ultime \d+ settimane/ })).toBeVisible()
})

test('a habit with no history has no Pattern card', async ({ page }) => {
  await page.goto('#/habits')
  await create(page, 'Nuova pattern')
  await page.getByRole('button', { name: 'Scheda rapida per Nuova pattern' }).click()
  await page
    .getByRole('dialog', { name: /Nuova pattern/ })
    .getByRole('link', { name: /Apri dettaglio/ })
    .click()
  await expect(page.getByRole('heading', { name: /Nuova pattern/ })).toBeVisible()
  await expect(page.getByTestId('habit-patterns')).toHaveCount(0)
})
