import { expect, test, type Page } from '@playwright/test'

// Events page (project 12), signed out, against the production build, with a
// small invented events.json served in place of the real one: the list, the
// search, a failed source, the phone chip row, the lg+ detail panel with the
// arrow keys, and multi-select hide with Undo.

const DAY = 86_400_000
const day = (n: number) => new Date(Date.now() + n * DAY).toISOString().slice(0, 10)

function event(id: string, title: string, n: number, city: string, category: string) {
  return {
    id,
    title,
    start: `${day(n)}T20:30:00+01:00`,
    end: null,
    allDay: false,
    ongoing: false,
    venue: 'Sala prova',
    city,
    area: 'trentino',
    ring: 'home',
    url: `https://example.org/${id}`,
    source: 'example',
    sources: ['example'],
    category,
    tags: [category],
    description: '',
    summary: 'Un riassunto breve.',
    image: null,
    occurrences: 1,
    fetchedAt: new Date().toISOString(),
  }
}

const FILE = {
  schemaVersion: 1,
  generatedAt: new Date().toISOString(),
  sources: [
    { id: 'example', name: 'Example source', ok: true, count: 3, lastSuccess: new Date().toISOString() },
    { id: 'broken', name: 'Broken source', ok: false, count: 0, error: 'HTTP 500', lastSuccess: null },
  ],
  events: [
    event('e1', 'Serata giochi da tavolo', 1, 'Trento', 'boardgames'),
    event('e2', 'Laboratorio di ceramica', 2, 'Rovereto', 'creative'),
    event('e3', 'Torneo di carte', 3, 'Trento', 'boardgames'),
  ],
}

/**
 * `n` 👍 on board games in Trento and `n` 👎 on creative events in Rovereto,
 * written straight into Dexie's IndexedDB (then the page is reloaded): enough
 * signals (30) for "Ordina per te", which is on by default.
 */
async function seedSignals(page: Page, n = 15) {
  await page.evaluate(async (n) => {
    const features = (category: string, city: string) => ({
      v: 1,
      category,
      tags: [category],
      city,
      source: 'seed',
      sources: ['seed'],
      ring: 'home',
      area: 'trentino',
      weekday: null,
      hour: null,
    })
    const rows = Array.from({ length: n }, (_, i) => [
      { id: `seedup${i}`, value: 1, features: features('boardgames', 'Trento'), updatedAt: Date.now() },
      { id: `seeddown${i}`, value: -1, features: features('creative', 'Rovereto'), updatedAt: Date.now() },
    ]).flat()
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open('dashboard')
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('eventInterest', 'readwrite')
      for (const r of rows) tx.objectStore('eventInterest').put(r)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
    db.close()
  }, n)
  await page.reload()
  await expect(page.getByText('Serata giochi da tavolo')).toBeVisible()
}

async function open(page: Page) {
  await page.route('**/events.json', (route) => route.fulfill({ json: FILE }))
  await page.goto('#/events')
  await expect(page.getByText('Serata giochi da tavolo')).toBeVisible()
}

test('lists the file, search narrows it, a failed source is explained', async ({ page }) => {
  await open(page)
  await expect(page.getByText('Laboratorio di ceramica')).toBeVisible()
  await expect(page.getByText('Torneo di carte')).toBeVisible()

  await page.getByRole('button', { name: /1 source failed/ }).click()
  await expect(page.getByText('Broken source: HTTP 500')).toBeVisible()

  await page.getByLabel('Search events').fill('ceramica')
  await expect(page.getByText('Laboratorio di ceramica')).toBeVisible()
  await expect(page.getByText('Serata giochi da tavolo')).toHaveCount(0)
  await page.getByRole('button', { name: 'Clear search' }).click()
  await expect(page.getByText('Serata giochi da tavolo')).toBeVisible()
})

test('phone: dates and distance presets sit on top, no sheet', async ({ page }, info) => {
  test.skip(info.project.name !== 'iphone', 'the quick bar is the phone layout')
  await open(page)
  const when = page.getByRole('group', { name: 'Quando' })
  const distance = page.getByRole('group', { name: 'Distanza da Rovereto' })
  await expect(when.getByRole('button', { name: 'Weekend' })).toBeVisible()
  await expect(distance.getByRole('button')).toHaveCount(4)

  await when.getByRole('button', { name: 'Domani' }).click()
  await expect(page.getByText('Serata giochi da tavolo')).toBeVisible()
  await expect(page.getByText('Laboratorio di ceramica')).toHaveCount(0)
  await when.getByRole('button', { name: /Domani/ }).click()
  await expect(page.getByText('Laboratorio di ceramica')).toBeVisible()

  const near = distance.getByRole('button', { name: 'Entro 30 min' })
  await near.click()
  await expect(near).toHaveAttribute('aria-pressed', 'true')
  // Rovereto is 0 min away, Trento 25: all three stay.
  await expect(page.getByText('Laboratorio di ceramica')).toBeVisible()
  await expect(page.getByText('Torneo di carte')).toBeVisible()
  await distance.getByRole('button', { name: 'Entro 1 h 15' }).click()
  await expect(near).toHaveAttribute('aria-pressed', 'false')
  await distance.getByRole('button', { name: 'Entro 1 h 15' }).click()
  await expect(distance.getByRole('button', { pressed: true })).toHaveCount(0)
})

test('a picked "Oggi" does not survive into the next day of an app left open', async ({ page }) => {
  await page.clock.install({ time: Date.now() })
  await open(page)
  const today = page.getByRole('button', { name: /Oggi/ })
  await today.click()
  await expect(today).toHaveAttribute('aria-pressed', 'true')
  // The PWA comes back to the foreground the next morning.
  await page.clock.setSystemTime(Date.now() + DAY)
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await expect(today).toHaveAttribute('aria-pressed', 'false')
})

test('lg+: a click opens the detail panel, the arrows move it', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'the detail panel is the lg+ layout')
  await open(page)
  const panel = page.getByRole('complementary', { name: 'Event details' })
  await page.locator('[data-event-id="e1"]').click()
  await expect(panel.getByRole('article', { name: 'Serata giochi da tavolo' })).toBeVisible()
  await page.keyboard.press('ArrowDown')
  await expect(panel.getByRole('article', { name: 'Laboratorio di ceramica' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(panel.getByRole('article')).toHaveCount(0)
})

test('multi-select hides the picked events, Undo brings them back', async ({ page }) => {
  await open(page)
  await page.getByRole('button', { name: 'Select events' }).click()
  await page.locator('[data-event-id="e1"]').click()
  await page.locator('[data-event-id="e3"]').click()
  await expect(page.locator('[data-event-id="e1"]')).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Hide selected' }).click()
  await expect(page.getByText('2 events hidden')).toBeVisible()
  await expect(page.getByText('Serata giochi da tavolo')).toHaveCount(0)
  await expect(page.getByText('Laboratorio di ceramica')).toBeVisible()
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByText('Serata giochi da tavolo')).toBeVisible()
  await expect(page.getByText('Torneo di carte')).toBeVisible()
})

test('Per te: with enough signals, a low-score event folds under "Altri N", one tap shows it', async ({ page }) => {
  await open(page)
  await expect(page.getByText('Laboratorio di ceramica')).toBeVisible()
  await seedSignals(page)
  // Creative in Rovereto was 👎'd 15 times: folded, the board games stay.
  await expect(page.getByText('Laboratorio di ceramica')).toHaveCount(0)
  await expect(page.getByText('Torneo di carte')).toBeVisible()
  await page.getByRole('button', { name: /Altri 1 · meno per te/ }).click()
  await expect(page.getByText('Laboratorio di ceramica')).toBeVisible()
})

test('phone: the Per te chip turns the fold off in one tap', async ({ page }, info) => {
  test.skip(info.project.name !== 'iphone', 'the chip row is the phone layout')
  await open(page)
  await expect(page.getByRole('button', { name: /^(✓ )?Per te$/ })).toHaveCount(0)
  await seedSignals(page)
  const chip = page.getByRole('button', { name: /^(✓ )?Per te$/ })
  await expect(chip).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText('Laboratorio di ceramica')).toHaveCount(0)
  await chip.click()
  await expect(chip).toHaveAttribute('aria-pressed', 'false')
  await expect(page.getByText('Laboratorio di ceramica')).toBeVisible()
})

test('one tap on the collapsed card: like marks it, nope fades and hides it, Undo restores', async ({ page }, info) => {
  await open(page)
  const card = (id: string) => page.locator('li').filter({ has: page.locator(`[data-event-id="${id}"]`) })
  const like = card('e1').getByRole('button', { name: 'Interested', exact: true })
  await like.click()
  await expect(like).toHaveAttribute('aria-pressed', 'true')
  await expect(card('e1').getByRole('status')).toHaveText(/Ranking aggiornato/)
  // The tap did not open the card (phone; lg+ has no inline expansion).
  if (info.project.name === 'iphone')
    await expect(card('e1').locator('[data-event-id="e1"]')).toHaveAttribute('aria-expanded', 'false')

  await card('e2').getByRole('button', { name: 'Not interested (hides it)' }).click()
  await expect(page.getByText('Nascosto · ranking aggiornato')).toBeVisible()
  await expect(page.getByText('Laboratorio di ceramica')).toHaveCount(0)
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByText('Laboratorio di ceramica')).toBeVisible()
  await expect(card('e2').getByRole('button', { name: 'Not interested (hides it)' })).toHaveAttribute(
    'aria-pressed',
    'false',
  )
})
