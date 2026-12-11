import { expect, test } from '@playwright/test'

// New zines start on clean white paper (owner, 2026-12-11): white, no photocopy grain, no crooked tilt. The
// photocopy look stays one change away, and "Carta bianca pulita" in the Zine settings puts it all back.

test.beforeEach(() => {
  test.skip(test.info().project.name === 'iphone', 'settings panel is the desktop side panel here')
})

test('zine white paper: a new zine is clean white; Carta bianca pulita restores it', async ({ page }) => {
  await page.goto('#/zine')
  await expect(page.locator('.z-stage .el-text').first()).toBeVisible()
  const vars = () =>
    page.evaluate(() => {
      const el = document.querySelector<HTMLElement>('[style*="--paper"]')!
      return { paper: el.style.getPropertyValue('--paper'), dirt: el.style.getPropertyValue('--dirt') }
    })
  expect(await vars()).toEqual({ paper: '#ffffff', dirt: '0' })

  // Nothing selected: the side panel shows the Zine settings.
  await page.locator('.z-stage').click({ position: { x: 5, y: 5 } })
  const clean = page.getByRole('button', { name: 'Carta bianca pulita' })
  await expect(clean).toHaveAttribute('aria-pressed', 'true')
  const crooked = page.getByLabel(/copia storta/)
  await expect(crooked).not.toBeChecked()

  // Photocopy look on, then back to clean white with one tap.
  await crooked.check()
  await expect(page.getByRole('button', { name: 'Carta bianca pulita' })).toHaveAttribute('aria-pressed', 'false')
  await page.getByRole('button', { name: 'Carta bianca pulita' }).click()
  await expect(page.getByRole('button', { name: 'Carta bianca pulita' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByLabel(/copia storta/)).not.toBeChecked()
  expect(await vars()).toEqual({ paper: '#ffffff', dirt: '0' })
})
