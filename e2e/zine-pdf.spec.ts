import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'

// Zine "Scarica PDF" (T5): the default zine goes through the whole path (print dialog, rasterizing, PDF
// writer) and the file is a real PDF: right number of pages, A4 landscape (booklet) or A5 portrait (single)
// MediaBox, one JPEG per page at the chosen resolution.

const phone = () => test.info().project.name === 'iphone'

/** Opens the print dialog, picks the options, clicks Scarica PDF and returns the PDF bytes as text. */
async function downloadPdf(page: Page, opts: { mode?: 'booklet' | 'single'; quality?: string } = {}) {
  await page.goto('#/zine')
  await expect(page.locator('.z-stage .el-text').first()).toBeVisible()
  if (phone()) {
    await page.getByRole('button', { name: 'Altro' }).click()
    await page.getByRole('menuitem', { name: 'Stampa / Scarica PDF' }).click()
  } else await page.locator('.z-print').click()
  const dialog = page.locator('dialog.z-dlg')
  await expect(dialog).toBeVisible()
  if (opts.mode) await dialog.getByLabel('Formato').selectOption(opts.mode)
  if (opts.quality) await dialog.getByLabel('Qualità').selectOption(opts.quality)
  const first = page.waitForEvent('download', { timeout: 120_000 }).catch(() => null)
  await dialog.getByRole('button', { name: /^(Scarica|Crea) PDF$/ }).click()
  const progress = page.locator('dialog.z-progress')
  await expect(progress.getByText(/PDF pronto/)).toBeVisible({ timeout: 120_000 })
  let dl = await Promise.race([first, new Promise<null>((r) => setTimeout(() => r(null), 1500))])
  if (!dl) {
    // Touch devices that can share files get buttons instead of an automatic download.
    const next = page.waitForEvent('download', { timeout: 10_000 })
    await progress.getByRole('button', { name: 'Scarica', exact: true }).click()
    dl = await next
  }
  expect(dl.suggestedFilename()).toMatch(/\.pdf$/)
  return (await readFile((await dl.path())!)).toString('latin1')
}

const pageCount = (pdf: string) => (pdf.match(/\/Type \/Page /g) ?? []).length
const mediaBoxes = (pdf: string) =>
  [...pdf.matchAll(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/g)].map((m) => [+m[1]!, +m[2]!] as const)
const imageWidths = (pdf: string) =>
  [...pdf.matchAll(/\/Subtype \/Image \/Width (\d+) \/Height (\d+)/g)].map((m) => +m[1]!)

test('zine PDF: booklet = A4 landscape sheets, one JPEG each', async ({ page }) => {
  const pdf = await downloadPdf(page)
  expect(pdf.startsWith('%PDF-')).toBe(true)
  expect(pdf.trimEnd().endsWith('%%EOF')).toBe(true)
  // 8 pages saddle-stitched = 2 sheets, front and back each = 4 PDF pages.
  expect(pageCount(pdf)).toBe(4)
  expect(mediaBoxes(pdf)).toHaveLength(4)
  for (const [w, h] of mediaBoxes(pdf)) {
    expect(w).toBeCloseTo(841.89, 0)
    expect(h).toBeCloseTo(595.28, 0)
  }
  const widths = imageWidths(pdf)
  expect(widths).toHaveLength(4)
  // Default 250 dpi on a 297 mm sheet (200 on touch devices, T16).
  const dpi = phone() ? 200 : 250
  for (const w of widths) expect(Math.abs(w - (297 / 25.4) * dpi)).toBeLessThan(10)
})

test('zine PDF: single pages = A5 portrait, one per zine page', async ({ page }) => {
  const pdf = await downloadPdf(page, { mode: 'single' })
  expect(pageCount(pdf)).toBe(8)
  for (const [w, h] of mediaBoxes(pdf)) {
    expect(w).toBeCloseTo(419.53, 0)
    expect(h).toBeCloseTo(595.28, 0)
  }
})

for (const dpi of [200, 300]) {
  test(`zine PDF: Qualità ${dpi} dpi sets the JPEG resolution`, async ({ page }) => {
    const pdf = await downloadPdf(page, { mode: 'single', quality: String(dpi) })
    const widths = imageWidths(pdf)
    expect(widths).toHaveLength(8)
    // A5 is 148 mm wide.
    for (const w of widths) expect(Math.abs(w - (148 / 25.4) * dpi)).toBeLessThan(10)
  })
}
