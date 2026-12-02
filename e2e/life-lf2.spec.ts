import { expect, test } from '@playwright/test'

// LF2, faster daily use: local-first and signed out. Oggi first, the week at a
// glance under it (tap = go to the week), the header with Timeline and one ⋯
// menu (Importa, Modifica settimana), and the week body's folds (Regole and
// Playbook folded, the Sunday check open on Sunday or while partly answered).

function thisMonday(): string {
  const d = new Date()
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

test('Life: Oggi first, week line, ⋯ menu and folded sections', async ({ page }) => {
  const week = thisMonday()
  const plan = {
    version: 1,
    week,
    focus: [
      { id: 'f1', title: 'LF2 focus A' },
      { id: 'f2', title: 'LF2 focus B' },
    ],
    rules: ['LF2 rule text'],
    tasks: [],
    trackers: [],
    sundayCheck: [
      { id: 'q1', label: 'LF2 question one', type: 'boolean' },
      { id: 'q2', label: 'LF2 question two', type: 'boolean' },
    ],
    checkins: [],
    playbook: { section: 'Calm', practice: 'LF2 practice' },
  }
  await page.goto('#/life/import')
  await page.getByLabel('JSON della settimana').fill(JSON.stringify(plan))
  await page.getByRole('button', { name: /^Salva/ }).click()
  await expect(page.getByText('LF2 focus A')).toBeVisible()

  // Header: Timeline + ⋯, no History / Month any more.
  await expect(page.getByRole('link', { name: 'Timeline' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'History', exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Month', exact: true })).toHaveCount(0)
  const more = page.getByRole('button', { name: 'Altro' })
  expect((await more.boundingBox())?.height).toBeGreaterThanOrEqual(40)
  await more.click()
  const menu = page.getByRole('menu', { name: 'Altro' })
  await expect(menu.getByRole('menuitem')).toHaveText(['Importa', 'Modifica settimana'])
  await page.keyboard.press('Escape')
  await expect(menu).toBeHidden()
  await expect(more).toHaveAttribute('aria-expanded', 'false')
  await more.click()
  await menu.getByRole('menuitem', { name: 'Modifica settimana' }).click()
  await expect(page).toHaveURL(new RegExp(`#/life/edit\\?week=${week}$`))
  await page.goto('#/life')

  // Order: Oggi, then the week line, then the week.
  const oggi = page.getByRole('region', { name: 'Oggi' })
  const glance = page.getByTestId('week-glance')
  const body = page.getByRole('region', { name: 'La settimana' })
  await expect(glance).toContainText('⭐ 0/2')
  const [o, g, b] = await Promise.all([oggi.boundingBox(), glance.boundingBox(), body.boundingBox()])
  expect(o!.y).toBeLessThan(g!.y)
  expect(g!.y).toBeLessThan(b!.y)
  expect(g!.height).toBeGreaterThanOrEqual(40)
  await glance.click()
  await expect(body.getByRole('button', { name: /Focus della settimana/ })).toBeInViewport()

  // Folds: Regole and Playbook folded by default, open on a tap.
  const rules = page.getByRole('button', { name: /Regole/ })
  await expect(rules).toHaveAttribute('aria-expanded', 'false')
  await expect(page.getByText('LF2 rule text')).toBeHidden()
  await rules.click()
  await expect(rules).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByText('LF2 rule text')).toBeVisible()
  const playbook = page.getByRole('button', { name: /Playbook della settimana/ })
  await expect(playbook).toHaveAttribute('aria-expanded', 'false')

  // The Sunday check opens itself on Sunday only.
  const sunday = page.getByRole('button', { name: /Check della domenica/ })
  const isSunday = await page.evaluate(() => new Date().getDay() === 0)
  await expect(sunday).toHaveAttribute('aria-expanded', String(isSunday))

  // Partly answered: open by default any day.
  if (!isSunday) await sunday.click()
  await page.getByRole('button', { name: 'Rispondi' }).click()
  await page.getByRole('button', { name: 'Sì', exact: true }).first().click()
  await expect(page.getByRole('button', { name: '✓ Sì' })).toBeVisible()
  await page.getByRole('button', { name: 'Fatto', exact: true }).click()
  // Forget the explicit open/closed choice: the default decides again.
  await page.evaluate(() => localStorage.removeItem('dashboard:life-sections'))
  await page.reload()
  await expect(page.getByRole('button', { name: /Check della domenica/ })).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByRole('button', { name: /Regole/ })).toHaveAttribute('aria-expanded', 'false')
})
