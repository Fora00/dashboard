import { expect, test } from '@playwright/test'

// Life timeline (LF1): local-first, signed out and offline. Import this week
// with engines, a focus and a playbook, cut the network, open the timeline
// from Life, see the week's compact row and expand it.

function thisMonday(): string {
  const d = new Date()
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

test('the timeline opens offline and a week expands', async ({ page, context }) => {
  const week = thisMonday()
  const plan = {
    version: 1,
    week,
    focus: [
      { id: 'f1', title: 'Timeline focus A' },
      { id: 'f2', title: 'Timeline focus B' },
    ],
    rules: [],
    tasks: [],
    trackers: [],
    sundayCheck: [],
    checkins: [],
    playbook: { section: 'Calm', practice: 'Timeline practice' },
    engines: {
      attention: { relationships: 55, mind: 30, system: 10 },
      lens: 'physical-health',
      lensNote: 'Timeline lens note',
    },
  }
  await page.goto('#/life/import')
  await page.getByLabel('JSON della settimana').fill(JSON.stringify(plan))
  await page.getByRole('button', { name: /^Salva/ }).click()
  await expect(page.getByText('Timeline focus A')).toBeVisible()

  // Every chunk precached by the service worker, the page controlled by it
  // (a reload), then no network: the timeline's lazy chunk comes from the cache.
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined))
  await page.reload()
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
  await context.setOffline(true)

  await page.getByRole('link', { name: 'Timeline' }).click()
  await expect(page.getByRole('heading', { name: 'Timeline', level: 1 })).toBeVisible()

  const row = page.getByTestId(`timeline-week-${week}`)
  await expect(row).toBeVisible()
  await expect(row).toContainText('⭐ 0/2')
  await expect(row).toContainText('🔍 Health')
  await expect(row).toHaveAttribute('aria-expanded', 'false')

  await row.click()
  await expect(row).toHaveAttribute('aria-expanded', 'true')
  const detail = page.getByTestId(`timeline-detail-${week}`)
  await expect(detail.getByText('Timeline focus B')).toBeVisible()
  await expect(detail.getByText('Timeline practice')).toBeVisible()
  await expect(detail.getByText('Timeline lens note')).toBeVisible()

  // Collapses again, and survives a reload while offline.
  await row.click()
  await expect(detail).toBeHidden()
  await page.reload()
  await expect(page.getByTestId(`timeline-week-${week}`)).toContainText('⭐ 0/2')
})
