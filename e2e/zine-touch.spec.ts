import { expect, test } from '@playwright/test'

// Zine touch follow-ups (T8), phone only: the pages sheet reorders by dragging a thumbnail's grip onto
// another; in landscape the dashboard header gives way to the page; the element sheet's delete is text.

test.beforeEach(() => {
  test.skip(test.info().project.name !== 'iphone', 'phone layout')
})

test('zine pages sheet: drag a thumbnail onto another to move the page', async ({ page }) => {
  await page.goto('#/zine')
  await expect(page.locator('.z-stage .el-text').first()).toBeVisible()
  await page.getByRole('button', { name: 'Pagine' }).click()
  const wraps = page.locator('.z-nav-body .z-thumbwrap')
  await expect(wraps).toHaveCount(8)
  const texts = () =>
    // Without the page number printed on each page, which follows the position.
    wraps.evaluateAll((els) =>
      els.map((e) => (e.querySelector('.thumb-box')?.textContent ?? '').trim().replace(/\d+$/, '')),
    )
  // Under load the sheet is still sliding in and the thumbnails still painting: wait until every thumbnail has
  // its text and the grip and the target hold still, then measure.
  let prev = ''
  await expect
    .poll(
      async () => {
        const t = await texts()
        await page.waitForTimeout(150)
        const g = JSON.stringify([
          await wraps.nth(0).locator('.z-grip').boundingBox(),
          await wraps.nth(2).boundingBox(),
          t,
        ])
        const same = g === prev && t[0] !== ''
        prev = g
        return same
      },
      { timeout: 15_000 },
    )
    .toBe(true)
  const before = await texts()
  expect(before[0]).not.toBe('')

  const a = (await wraps.nth(0).locator('.z-grip').boundingBox())!
  const b = (await wraps.nth(2).boundingBox())!
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2)
  await page.mouse.down()
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 8 })
  await expect(wraps.nth(2)).toHaveClass(/drop/)
  await page.mouse.up()

  await expect.poll(texts).toEqual([before[1], before[2], before[0], ...before.slice(3)])
})

test('zine in phone landscape: the dashboard header is hidden, the editor has its own back arrow', async ({ page }) => {
  await page.goto('#/zine')
  const header = page.locator('header.sticky')
  await expect(header).toBeVisible()
  await page.setViewportSize({ width: 844, height: 390 })
  await expect(header).toBeHidden()
  await expect(page.locator('.z-back')).toBeVisible()
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(header).toBeVisible()
})

test('zine element sheet: delete is a word, not an emoji', async ({ page }) => {
  await page.goto('#/zine')
  await page.locator('.z-stage .el-text').first().click()
  await page.getByRole('button', { name: 'Modifica' }).click()
  await expect(page.locator('.z-panel-head').getByRole('button', { name: 'Elimina' })).toHaveText('Elimina')
})
