import { expect, test, type Page } from '@playwright/test'

// Zine text effects (T11d): select the cover title (ransom letters), bend it on a curve and smudge it, then
// make it vertical; each effect is still there after a reload (the doc lives in IndexedDB) and the smudge is
// the same letter by letter (seeded). Texts without effects render as before (no letter spans, no classes).
// Last, Scarica PDF goes through with a curved, smudged text.

const phone = () => test.info().project.name === 'iphone'

async function setup(page: Page) {
  await page.goto('#/zine')
  const title = page.locator('.z-stage .el-text:has(.f-ransom)').first()
  const panel = page.locator('.z-panel-body')
  const select = async () => {
    await title.click()
    // Phone: properties live in a bottom sheet.
    if (phone()) {
      await page.getByRole('button', { name: 'Modifica' }).click()
      await page.getByRole('tab', { name: 'Effetti' }).click()
    }
    await expect(panel.getByText('Effetti', { exact: true })).toBeVisible()
  }
  return { title, txt: title.locator('.txt'), panel, select }
}

test('zine text effects: curve, smudge and vertical persist across reload; plain texts unchanged', async ({ page }) => {
  const { title, txt, panel, select } = await setup(page)
  await expect(txt.locator('.rs').first()).toBeVisible()
  // A doc from before T11d: no effect markup anywhere.
  await expect(page.locator('.z-stage .fx-l, .z-stage .fx-curve, .z-stage .fx-vertical')).toHaveCount(0)
  // Boot can re-render the stage (saved doc, fonts): wait for a laid-out title.
  let h0 = 0
  await expect.poll(async () => (h0 = (await txt.boundingBox())?.height ?? 0)).toBeGreaterThan(0)

  await select()
  await panel.getByLabel('Curva', { exact: true }).fill('120')
  await panel.getByLabel('Fotocopia sbavata').fill('0.8')
  const letters = txt.locator('.fx-l')
  const curved = async () => {
    await expect(txt).toHaveClass(/fx-curve/)
    // Ransom letters are reused as the curve letters (not wrapped twice).
    await expect(txt.locator('.rs:not(.fx-l)')).toHaveCount(0)
    await expect(letters.first()).toHaveAttribute('style', /translate\([-\d.]+px, [-\d.]+px\) rotate/)
    // Smudge: some letters spread their ink (blur is random per letter, seeded).
    expect(await txt.locator('.fx-l[style*="blur("]').count()).toBeGreaterThan(3)
    // The box hugs the arc: an explicit height from the curve pass.
    expect(await txt.evaluate((n) => parseFloat(n.style.height))).toBeGreaterThan(0)
  }
  await curved()
  // The seeded part (ransom tilt + smudge); the arc part follows font loading, so it is not compared.
  const t0 = await letters.nth(3).getAttribute('data-t0')
  // The other cover text has no effects: untouched.
  await expect(page.locator('.z-stage .el-text').filter({ hasText: 'fatto a mano' }).locator('.fx-l')).toHaveCount(0)

  await page.waitForTimeout(700)
  await page.reload()
  await curved()
  expect(await letters.nth(3).getAttribute('data-t0')).toBe(t0)

  await select()
  await panel.getByLabel('Testo verticale').check()
  const vertical = async () => {
    await expect(txt).toHaveClass(/fx-vertical/)
    await expect(txt).not.toHaveClass(/fx-curve/)
    await expect(txt).toHaveCSS('writing-mode', 'vertical-lr')
    await expect(txt).toHaveCSS('text-orientation', 'upright')
    // Columns: taller than the horizontal title.
    expect((await txt.boundingBox())!.height).toBeGreaterThan(h0 * 1.5)
  }
  await vertical()
  // The curve slider is hidden while vertical is on.
  await expect(panel.getByLabel('Curva', { exact: true })).toHaveCount(0)
  await page.waitForTimeout(700)
  await page.reload()
  await vertical()

  await select()
  await panel.getByRole('button', { name: 'Nessun effetto' }).click()
  await expect(title.locator('.fx-l')).toHaveCount(0)
  await expect(txt).not.toHaveClass(/fx-/)
})

test('zine text effects: editing falls back to plain text, Scarica PDF renders', async ({ page }) => {
  const { txt, panel, select } = await setup(page)
  await select()
  await panel.getByLabel('Curva', { exact: true }).fill('-90')
  await panel.getByLabel('Fotocopia sbavata').fill('0.5')
  await expect(txt).toHaveClass(/fx-curve/)

  // Editing shows the plain text; leaving it brings the curve back.
  // Phone: Scrivi is in the sheet head (the Effetti tab is open).
  await (phone() ? page.locator('.z-panel-head') : panel).getByRole('button', { name: 'Scrivi' }).click()
  await expect(txt).toBeFocused()
  await expect(txt).not.toHaveClass(/fx-curve/)
  await expect(txt.locator('.fx-l')).toHaveCount(0)
  await page.evaluate(() => (document.activeElement as HTMLElement).blur())
  await expect(txt).toHaveClass(/fx-curve/)
  await expect(txt.locator('.fx-l').first()).toHaveAttribute('style', /rotate/)

  if (phone()) {
    await page.getByRole('button', { name: 'Altro' }).click()
    await page.getByRole('menuitem', { name: 'Stampa / Scarica PDF' }).click()
  } else await page.locator('.z-print').click()
  // Touch devices get a ready screen instead of an automatic download (T16).
  const download = phone() ? null : page.waitForEvent('download', { timeout: 90_000 }).catch(() => null)
  await page.getByRole('button', { name: /^(Scarica|Crea) PDF$/ }).click()
  await expect(page.getByText(/PDF pronto/)).toBeVisible({ timeout: 90_000 })
  await expect(page.getByText(/Non sono riuscito/)).toHaveCount(0)
  const d = await download
  if (d) {
    const path = await d.path()
    expect(path).toBeTruthy()
  }
})
