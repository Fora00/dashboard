import { expect, test, type Locator, type Page } from '@playwright/test'
import { fillLevels } from './habitLevels'

// HB3: today's habits under the daily focus in Life → Oggi: the same tiles,
// tap and hold as the Habits page, local-first and signed out.

async function hold(page: Page, target: Locator) {
  const box = await target.boundingBox()
  if (!box) throw new Error('no tile')
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.waitForTimeout(800)
  await page.mouse.up()
}

test('Life → Oggi shows today’s habits: tap = Pieno, hold = Minimo, same as /habits', async ({ page }) => {
  const NAME = 'Oggi grid habit'
  await page.goto('#/habits')
  await page.getByRole('button', { name: /New habit/ }).click()
  const form = page.getByRole('dialog', { name: 'New habit' })
  await form.getByLabel('Nome').fill(NAME)
  await fillLevels(form)
  await form.getByRole('group', { name: 'Engine' }).getByRole('button', { name: 'Mind' }).click()
  await form.getByRole('button', { name: 'Create habit' }).click()
  await expect(form).toBeHidden()

  await page.goto('#/life')
  const grid = page.getByTestId('oggi-habits')
  await expect(grid.getByText(/Abitudini di oggi/)).toBeVisible()
  const tile = grid.getByRole('button', { name: new RegExp(`^${NAME}: `) })
  expect((await tile.boundingBox())?.height).toBeGreaterThanOrEqual(40)

  await tile.click()
  await expect(tile).toHaveAttribute('aria-pressed', 'true')
  await expect(tile.getByTestId('tile-icon')).toHaveText('✅')

  await page.getByRole('link', { name: 'Tutte →' }).click()
  await expect(page).toHaveURL(/#\/habits$/)
  await expect(page.getByRole('button', { name: new RegExp(`^${NAME}: `) }).getByTestId('tile-icon')).toHaveText('✅')

  await page.goto('#/life')
  await hold(page, tile)
  await page
    .getByRole('dialog', { name: new RegExp(NAME) })
    .getByRole('button', { name: /Minimo/ })
    .click()
  await expect(tile.getByTestId('tile-icon')).toHaveText('🌱')
})
