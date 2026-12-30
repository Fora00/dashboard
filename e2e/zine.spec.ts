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

test('zine: photos only lays out one photo a page, in colour, and undoes in one step', async ({ page }) => {
  await page.goto('#/zine')
  await expect(page.locator('.z-stage .el-text').first()).toBeVisible()
  await menu(page, 'Nuova zine', '.z-bar button.z-file[data-act="new"]')
  const dlg = page.locator('dialog.z-newdlg')
  await dlg.getByLabel(/Solo foto/).check()
  const picker = page.waitForEvent('filechooser')
  await dlg.getByRole('button', { name: /Libretto da rilegare/ }).click()
  const photo = await readFile('e2e/fixtures/sideways-exif6.jpg')
  await (
    await picker
  ).setFiles(Array.from({ length: 5 }, (_, i) => ({ name: `${i}.jpg`, mimeType: 'image/jpeg', buffer: photo })))

  // Five photos: an 8-page booklet, five pages with a photo and nothing else.
  await expect(page.locator('dialog.z-progress')).toBeHidden()
  // Phone: thumbnails are drawn when the Pagine sheet opens.
  if (phone()) await page.getByRole('button', { name: 'Pagine', exact: true }).click()
  const pages = page.locator('.z-nav-body .page')
  await expect(pages).toHaveCount(8)
  await expect(page.locator('.z-nav-body .el-image')).toHaveCount(5)
  await expect(page.locator('.z-nav-body .el-text')).toHaveCount(0)
  if (phone()) await page.locator('.z-nav').getByRole('button', { name: 'Chiudi' }).click()
  // To the edges: the photo covers its page.
  const covers = await page
    .locator('.z-stage .el-image')
    .first()
    .evaluate((el) => {
      const a = el.getBoundingClientRect()
      const b = el.closest('.page')!.getBoundingClientRect()
      return a.left <= b.left + 1 && a.top <= b.top + 1 && a.right >= b.right - 1 && a.bottom >= b.bottom - 1
    })
  expect(covers).toBe(true)

  // One switch for all the photos, and back to the very same colours.
  const src = () => page.locator('.z-stage .el-image img').first().getAttribute('src')
  const colour = await src()
  if (phone()) {
    await menu(page, 'Impostazioni zine', '')
  }
  const copied = page.locator('.z-panel-body').getByLabel(/tutte le foto in fotocopia/)
  await copied.click()
  // The tick shows at once, the photos a moment later.
  await expect.poll(src).not.toBe(colour)
  await expect(page.locator('dialog.z-progress')).toBeHidden()
  await expect(copied).toBeChecked()
  await copied.click()
  await expect.poll(src).toBe(colour)
  await expect(page.locator('dialog.z-progress')).toBeHidden()
  await expect(copied).not.toBeChecked()

  // A photo added later is like the others: full page, in colour. "Foto intere" shows them all uncut.
  await page.locator('input.z-file-img').setInputFiles('e2e/fixtures/sideways-exif6.jpg')
  await expect(page.locator('.z-stage .page[data-pi="0"] .el-image')).toHaveCount(2)
  const widths = () =>
    page
      .locator('.z-stage .page[data-pi="0"] .el-image')
      .evaluateAll((els) => els.map((e) => (e as HTMLElement).style.width))
  expect(new Set(await widths()).size).toBe(1)
  // Back from the new photo to the zine settings.
  await page.keyboard.press('Escape')
  await expect(copied).not.toBeChecked()
  const full = await widths()
  await page
    .locator('.z-panel-body')
    .getByLabel(/foto intere/)
    .check()
  await expect.poll(widths).not.toEqual(full)

  for (let i = 0; i < 5; i++) await page.keyboard.press('ControlOrMeta+z')
  await expect(page.locator('.z-stage .el-text').first()).toBeVisible()
})
