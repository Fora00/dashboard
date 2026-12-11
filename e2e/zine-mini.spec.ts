import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'

// Mini zine (T12): Nuova asks the kind; a mini zine has 8 pages at real size (A4 / 8), no +4/−4, and
// Scarica PDF makes one A4-landscape sheet with the 8 pages imposed (one JPEG).

const phone = () => test.info().project.name === 'iphone'

async function openMenuItem(page: Page, name: string, desktopLocator: string) {
  if (phone()) {
    await page.getByRole('button', { name: 'Altro' }).click()
    await page.getByRole('menuitem', { name }).click()
  } else await page.locator(desktopLocator).click()
}

async function newMini(page: Page) {
  await page.goto('#/zine')
  await expect(page.locator('.z-stage .el-text').first()).toBeVisible()
  await openMenuItem(page, 'Nuova zine', '.z-bar button.z-file[data-act="new"]')
  const dlg = page.locator('dialog.z-newdlg')
  await expect(dlg).toBeVisible()
  await expect(dlg.getByText(/verrà sostituita/)).toBeVisible()
  // Both kinds are offered as big buttons (touch targets >= 40px).
  const mini = dlg.getByRole('button', { name: /Mini zine/ })
  await expect(dlg.getByRole('button', { name: /Libretto da rilegare/ })).toBeVisible()
  expect((await mini.boundingBox())!.height).toBeGreaterThanOrEqual(40)
  await mini.click()
  await expect(dlg).toBeHidden()
  await expect(page.locator('.z-stage .el-text').filter({ hasText: 'MINI ZINE' }).first()).toBeVisible()
}

test('zine mini: Nuova → Mini zine gives 8 small pages and no +4/−4', async ({ page }) => {
  await newMini(page)
  // Real size: a mini page is half an A5 page wide (74.25 mm vs 148 mm, CSS px before the stage scale).
  const w = await page
    .locator('.z-stage .page')
    .first()
    .evaluate((e) => (e as HTMLElement).offsetWidth)
  expect(Math.abs(w - (74.25 * 96) / 25.4)).toBeLessThan(1.5)
  if (phone()) {
    await page.getByRole('button', { name: 'Pagine' }).click()
    await expect(page.locator('.z-nav-body .z-thumbwrap')).toHaveCount(8)
    await expect(page.locator('.z-nav-head [data-act="add4"]')).toHaveCount(0)
  } else {
    await expect(page.locator('.z-nav-body .nav-pages')).toContainText('8 pag.')
    await expect(page.locator('.z-nav-body').getByRole('button', { name: '+4' })).toHaveCount(0)
    await expect(page.locator('.z-nav-body').getByRole('button', { name: '−4' })).toHaveCount(0)
  }
  // Annulla keeps the current zine.
  await openMenuItem(page, 'Nuova zine', '.z-bar button.z-file[data-act="new"]')
  await page.locator('dialog.z-newdlg').getByRole('button', { name: 'Annulla' }).click()
  await expect(page.locator('dialog.z-newdlg')).toBeHidden()
  await expect(page.locator('.z-stage .el-text').filter({ hasText: 'MINI ZINE' }).first()).toBeAttached()
})

test('zine mini: Scarica PDF = one A4 landscape sheet', async ({ page }) => {
  await newMini(page)
  await openMenuItem(page, 'Stampa / Scarica PDF', '.z-print')
  const dialog = page.locator('dialog.z-dlg')
  await expect(dialog).toBeVisible()
  // No Formato / Lati / creep for the mini; the info says single-sided.
  await expect(dialog.getByLabel('Formato')).toBeHidden()
  await expect(dialog.getByLabel('Lati')).toBeHidden()
  await expect(dialog.locator('.z-info')).toContainText('solo fronte')
  const first = page.waitForEvent('download', { timeout: 120_000 }).catch(() => null)
  await dialog.getByRole('button', { name: /^(Scarica|Crea) PDF$/ }).click()
  const progress = page.locator('dialog.z-progress')
  await expect(progress.getByText(/PDF pronto/)).toBeVisible({ timeout: 120_000 })
  let dl = await Promise.race([first, new Promise<null>((r) => setTimeout(() => r(null), 1500))])
  if (!dl) {
    const next = page.waitForEvent('download', { timeout: 10_000 })
    await progress.getByRole('button', { name: 'Scarica', exact: true }).click()
    dl = await next
  }
  const pdf = (await readFile((await dl.path())!)).toString('latin1')
  expect(pdf.startsWith('%PDF-')).toBe(true)
  expect((pdf.match(/\/Type \/Page /g) ?? []).length).toBe(1)
  const boxes = [...pdf.matchAll(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/g)].map((m) => [+m[1]!, +m[2]!] as const)
  expect(boxes).toHaveLength(1)
  expect(boxes[0]![0]).toBeCloseTo(841.89, 0)
  expect(boxes[0]![1]).toBeCloseTo(595.28, 0)
})

// Offline and from the phone: the whole mini flow (new mini, a photo shot sideways, Scarica PDF) with the network
// off, served by the service worker. The fixture is 300×150 with EXIF orientation 6: it must land upright (150×300).
test('zine mini: works offline, sideways phone photo comes in upright', async ({ page, context }) => {
  test.setTimeout(240_000)
  await page.goto('#/zine')
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined))
  await page.reload()
  await expect(page.locator('.z-stage .el-text').first()).toBeVisible()
  await context.setOffline(true)
  await page.reload()
  await newMini(page)
  await page.locator('input.z-file-img').setInputFiles('e2e/fixtures/sideways-exif6.jpg')
  const img = page.locator('.z-stage img').last()
  await expect(img).toBeAttached({ timeout: 15_000 })
  expect(await img.evaluate((i: HTMLImageElement) => [i.naturalWidth, i.naturalHeight])).toEqual([150, 300])
  await openMenuItem(page, 'Stampa / Scarica PDF', '.z-print')
  const dialog = page.locator('dialog.z-dlg')
  const first = page.waitForEvent('download', { timeout: 120_000 }).catch(() => null)
  await dialog.getByRole('button', { name: /^(Scarica|Crea) PDF$/ }).click()
  const progress = page.locator('dialog.z-progress')
  await expect(progress.getByText(/PDF pronto/)).toBeVisible({ timeout: 120_000 })
  let dl = await Promise.race([first, new Promise<null>((r) => setTimeout(() => r(null), 1500))])
  if (!dl) {
    const next = page.waitForEvent('download', { timeout: 10_000 })
    await progress.getByRole('button', { name: 'Scarica', exact: true }).click()
    dl = await next
  }
  const pdf = (await readFile((await dl.path())!)).toString('latin1')
  expect((pdf.match(/\/Type \/Page /g) ?? []).length).toBe(1)
})
