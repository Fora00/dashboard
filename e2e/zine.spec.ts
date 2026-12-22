import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'

// Zine smoke (RF6): the parts of the editor working together, on desktop and phone. Style and undo survive the
// panel, a reload keeps the zine (IndexedDB), and a mini zine with a photo becomes a PDF with the network off.

const phone = () => test.info().project.name === 'iphone'

async function menu(page: Page, name: string, desktop: string) {
  if (phone()) {
    await page.getByRole('button', { name: 'Altro' }).click()
    await page.getByRole('menuitem', { name }).click()
  } else await page.locator(desktop).click()
}

test('zine: a text style shows, undoes, and is still there after a reload', async ({ page }) => {
  await page.goto('#/zine')
  const title = page.locator('.z-stage .el-text:has(.f-ransom)').first()
  const txt = title.locator('.txt')
  await title.click()
  // Phone: properties live in a bottom sheet.
  if (phone()) {
    await page.getByRole('button', { name: 'Modifica' }).click()
    await page.getByRole('tab', { name: 'Testo' }).click()
  }
  const upper = page.locator('.z-panel-body').getByLabel('Tutto maiuscolo')
  await upper.check()
  await expect(txt).toHaveCSS('text-transform', 'uppercase')
  await page.keyboard.press('ControlOrMeta+z')
  await expect(txt).toHaveCSS('text-transform', 'none')
  await page.keyboard.press('ControlOrMeta+Shift+z')
  await expect(txt).toHaveCSS('text-transform', 'uppercase')
  // Debounced save (400 ms); pagehide also flushes.
  await page.waitForTimeout(700)
  await page.reload()
  await expect(txt).toHaveCSS('text-transform', 'uppercase')
})

test('zine: offline, a mini zine with a sideways photo becomes a one-sheet PDF', async ({ page, context }) => {
  test.setTimeout(120_000)
  await page.goto('#/zine')
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined))
  await page.reload()
  await expect(page.locator('.z-stage .el-text').first()).toBeVisible()
  await context.setOffline(true)
  await page.reload()

  await menu(page, 'Nuova zine', '.z-bar button.z-file[data-act="new"]')
  await page
    .locator('dialog.z-newdlg')
    .getByRole('button', { name: /Mini zine/ })
    .click()
  await expect(page.locator('.z-stage .el-text').filter({ hasText: 'MINI ZINE' }).first()).toBeVisible()

  // The fixture is 300×150 with EXIF orientation 6: it must land upright.
  await page.locator('input.z-file-img').setInputFiles('e2e/fixtures/sideways-exif6.jpg')
  const img = page.locator('.z-stage img').last()
  await expect(img).toBeAttached({ timeout: 15_000 })
  expect(await img.evaluate((i: HTMLImageElement) => [i.naturalWidth, i.naturalHeight])).toEqual([150, 300])

  await menu(page, 'Stampa / Scarica PDF', '.z-print')
  // Desktop downloads by itself; on the phone the ready screen offers Scarica.
  const auto = page.waitForEvent('download', { timeout: 60_000 }).catch(() => null)
  await page
    .locator('dialog.z-dlg')
    .getByRole('button', { name: /^(Scarica|Crea) PDF$/ })
    .click()
  const progress = page.locator('dialog.z-progress')
  await expect(progress.getByText(/PDF pronto/)).toBeVisible({ timeout: 60_000 })
  let dl = await Promise.race([auto, page.waitForTimeout(1500).then(() => null)])
  if (!dl) {
    const next = page.waitForEvent('download', { timeout: 10_000 })
    await progress.getByRole('button', { name: 'Scarica', exact: true }).click()
    dl = await next
  }
  const pdf = (await readFile((await dl.path())!)).toString('latin1')
  expect(pdf.startsWith('%PDF-')).toBe(true)
  expect((pdf.match(/\/Type \/Page /g) ?? []).length).toBe(1)
})
