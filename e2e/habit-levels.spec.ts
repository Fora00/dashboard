import { expect, test, type Locator, type Page } from '@playwright/test'

// HB2: check-in with levels from the Habits page. Tap = Pieno; hold opens the
// sheet with Minimo / Pieno / Over (amount) / Riposo / Saltato, each with its
// exact value; Over is disabled on a "don't" habit. Local-first, signed out.

async function hold(page: Page, target: Locator) {
  const box = await target.boundingBox()
  if (!box) throw new Error('no tile')
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.waitForTimeout(800)
  await page.mouse.up()
}

async function create(page: Page, name: string, avoid = false) {
  await page.getByRole('button', { name: /New habit/ }).click()
  const form = page.getByRole('dialog', { name: 'New habit' })
  await form.getByLabel('Nome').fill(name)
  if (avoid) await form.getByRole('button', { name: /Da evitare/ }).click()
  await form.getByLabel('Pieno: quantità').fill('30')
  await form.getByLabel('Pieno: unità').fill('min')
  await form.getByLabel('Minimo: quantità').fill('10')
  await form.getByLabel('Minimo: unità').fill('min')
  await form.getByRole('group', { name: 'Engine' }).getByRole('button', { name: 'Mind' }).click()
  await form.getByRole('button', { name: 'Create habit' }).click()
  await expect(form).toBeHidden()
}

test('hold → Over with an amount shows ★ and the amount on the tile', async ({ page }) => {
  await page.goto('#/habits')
  await create(page, 'Levels test run')
  const tile = page.getByRole('button', { name: /^Levels test run: / })

  await hold(page, tile)
  const sheet = page.getByRole('dialog', { name: /Levels test run/ })
  // Each level shows its exact value.
  await expect(sheet.getByRole('button', { name: /Minimo.*10 min/ })).toBeVisible()
  await expect(sheet.getByRole('button', { name: /Pieno.*30 min/ })).toBeVisible()
  await expect(sheet.getByRole('button', { name: /Over.*> 30 min/ })).toBeEnabled()
  await sheet.getByRole('button', { name: /Over/ }).click()
  await sheet.getByLabel(/Quantità Over/).fill('1,5')
  await sheet.getByRole('button', { name: 'Salva Over' }).click()
  await expect(sheet).toBeHidden()
  await expect(tile).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByTestId('tile-icon')).toHaveText('★')
  await expect(page.getByTestId('tile-amount')).toHaveText('★ 1.5 min')

  // Minimo replaces it: ◐, no amount.
  await hold(page, tile)
  await page
    .getByRole('dialog', { name: /Levels test run/ })
    .getByRole('button', { name: /Minimo/ })
    .click()
  await expect(page.getByTestId('tile-icon')).toHaveText('◐')
  await expect(page.getByTestId('tile-amount')).toHaveCount(0)
})

test('Over is disabled on a "don\'t" habit, with the reason', async ({ page }) => {
  await page.goto('#/habits')
  await create(page, 'Levels test avoid', true)
  const tile = page.getByRole('button', { name: /^Levels test avoid: / })
  await hold(page, tile)
  const sheet = page.getByRole('dialog', { name: /Levels test avoid/ })
  await expect(sheet.getByRole('button', { name: /Over/ })).toBeDisabled()
  await expect(sheet.getByText(/does not apply to a "don't" habit/)).toBeVisible()
  await expect(sheet.getByRole('button', { name: /Nel limite/ })).toBeEnabled()
  await expect(sheet.getByRole('button', { name: /Tenuto/ })).toBeEnabled()
})
