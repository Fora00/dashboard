import { expect, test } from '@playwright/test'

// A past week whose late window has closed (two weeks back) is read-only, but
// "Riapri per rispondere" reopens its Sunday check for this visit, so a
// forgotten check is never lost. Local-first: signed out, Dexie only.

function mondayWeeksAgo(n: number): string {
  const d = new Date()
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7) - 7 * n)
  const p = (x: number) => String(x).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

test('a closed past week can be reopened to answer its Sunday check', async ({ page }) => {
  const week = mondayWeeksAgo(2)
  const plan = {
    version: 1,
    week,
    focus: [],
    rules: [],
    tasks: [],
    trackers: [],
    sundayCheck: [{ id: 'q-reopen', type: 'text', label: 'Reopen question' }],
    checkins: [],
  }
  await page.goto('#/life/import')
  await page.getByLabel('JSON della settimana').fill(JSON.stringify(plan))
  await page.getByRole('button', { name: /^Salva/ }).click()
  await expect(page).toHaveURL(/#\/life$/)

  await page.goto(`#/life/timeline?week=${week}`)
  await expect(page.getByText('Sola lettura.', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Rispondi', exact: true })).toHaveCount(0)

  await page.getByRole('button', { name: 'Riapri per rispondere' }).click()
  await expect(page.getByText(/^Riaperta a mano/)).toBeVisible()
  await page.getByRole('button', { name: 'Rispondi', exact: true }).click()
  const box = page.getByLabel('Reopen question')
  await box.fill('Answered late')
  await box.blur()
  await page.getByRole('button', { name: 'Fatto' }).click()
  await expect(page.getByText('Answered late')).toBeVisible()
})
