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

test('phone: the chip row toggles the distance filter', async ({ page }, info) => {
  test.skip(info.project.name !== 'iphone', 'the chip row is the phone layout')
  await open(page)
  await page.getByRole('button', { name: /Vicino · 50 min/ }).click()
  await expect(page.getByRole('button', { name: /Entro 50 min/ })).toBeVisible()
  // Rovereto is 0 min away, Trento 25: all three stay.
  await expect(page.getByText('Laboratorio di ceramica')).toBeVisible()
  await expect(page.getByText('Torneo di carte')).toBeVisible()
  await page.getByRole('button', { name: /Entro 50 min/ }).click()
  await expect(page.getByRole('button', { name: /Vicino · 50 min/ })).toBeVisible()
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
