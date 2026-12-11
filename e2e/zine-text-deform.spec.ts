import { expect, test } from '@playwright/test'

// Zine text deform (T11b): select the cover title (ransom letters), turn on the deform handles, drag the
// "Altezza" handle with the mouse and set "Larghezza" with the slider; the text is stretched, still so after a
// reload (the doc lives in IndexedDB), and "Forma normale" puts it back. The bottom-edge handle is used because
// on the phone the top of the page can sit under the app header.

test('zine text deform: handle drag and slider persist across reload, reset', async ({ page }) => {
  const phone = test.info().project.name === 'iphone'
  await page.goto('#/zine')
  const title = page.locator('.z-stage .el-text:has(.f-ransom)').first()
  const txt = title.locator('.txt')
  const panel = page.locator('.z-panel-body')
  const fontSize = async () => parseFloat(await txt.evaluate((n) => getComputedStyle(n).fontSize))
  const openPanel = async () => {
    // Phone: properties live in a bottom sheet.
    if (phone) {
      await page.getByRole('button', { name: 'Modifica' }).click()
      await page.getByRole('tab', { name: 'Testo' }).click()
    }
    await expect(panel.getByText('Deforma', { exact: true })).toBeVisible()
  }
  await title.click()
  await openPanel()
  const fs0 = await fontSize()
  const w0 = (await title.boundingBox())!.width

  await panel.getByLabel('Maniglie per deformare').check()
  if (phone) {
    await page.getByRole('button', { name: 'Chiudi' }).first().click()
    await expect(panel).toBeHidden()
  }
  // Handles live in the selection frame over the page (T13), not inside the element.
  const sy = page.locator('.z-selframe .handle.sy')
  await expect(sy).toBeVisible()
  await expect(page.locator('.z-selframe .handle.resize')).toHaveCount(0)

  // Wait for the view to stop moving (sheet closing, pan), then drag the bottom handle 30px down.
  let b = (await sy.boundingBox())!
  await expect
    .poll(async () => {
      const prev = b
      await page.waitForTimeout(150)
      b = (await sy.boundingBox())!
      return Math.abs(b.x - prev.x) + Math.abs(b.y - prev.y)
    })
    .toBeLessThan(0.5)
  const x = b.x + b.width / 2,
    y = b.y + b.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x, y + 15, { steps: 4 })
  await page.mouse.move(x, y + 30, { steps: 4 })
  await page.mouse.up()
  // scaleY is real layout: a bigger font, same width.
  await expect.poll(fontSize).toBeGreaterThan(fs0 * 1.1)
  const fs1 = await fontSize()

  await openPanel()
  await panel.getByLabel('Larghezza').fill('1.5')
  const check = async () => {
    await expect(txt).not.toHaveCSS('transform', 'none')
    expect(await fontSize()).toBeCloseTo(fs1, 0)
    // Ransom letters keep their own random tilt inside the deformed text.
    await expect(txt.locator('.rs').first()).not.toHaveCSS('transform', 'none')
  }
  await check()
  if (phone) {
    await page.getByRole('button', { name: 'Chiudi' }).first().click()
    await expect(panel).toBeHidden()
  }
  expect((await title.boundingBox())!.width).toBeGreaterThan(w0 * 1.3)

  // Debounced save (400ms); pagehide also flushes.
  await page.waitForTimeout(700)
  await page.reload()
  await check()
  await title.click()
  await openPanel()
  await panel.getByRole('button', { name: 'Forma normale' }).click()
  await expect(txt).toHaveCSS('transform', 'none')
  expect(await fontSize()).toBeCloseTo(fs0, 0)
  if (phone) {
    await page.getByRole('button', { name: 'Chiudi' }).first().click()
    await expect(panel).toBeHidden()
  }
  expect(Math.abs((await title.boundingBox())!.width - w0)).toBeLessThan(2)
})
