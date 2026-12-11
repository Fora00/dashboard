import { expect, test, type Page } from '@playwright/test'

// Zine PDF and print from the iPhone (T16), phone only: the print dialog is a bottom sheet that fits an
// iPhone SE (320 px) with the actions stuck to the bottom; window.print() (Stampa) is hidden, the main button
// is Crea PDF (200 dpi by default, a warning under 300); the ready screen's "Stampa o salva…" hands one
// application/pdf File named like the zine to the share sheet (navigator.share stubbed), can be tapped again
// after a cancelled share, and closes after a successful one. Home-screen app: no Apri; without Web Share no
// download, a message and Salva .json instead. Booklet and mini.

test.beforeEach(() => {
  test.skip(test.info().project.name !== 'iphone', 'phone layout')
})

interface Shared {
  name: string
  type: string
  size: number
  head: string
}

/** Stubs Web Share (absent in headless Chromium); `abortFirst`: the first share is cancelled by the user. */
async function stubShare(page: Page, abortFirst = false) {
  await page.addInitScript((abort) => {
    const w = window as unknown as { __shared: unknown[]; __shareCalls: number }
    w.__shared = []
    w.__shareCalls = 0
    Object.defineProperty(navigator, 'canShare', {
      configurable: true,
      value: (d?: ShareData) => !!d?.files?.length,
    })
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: async (d: ShareData) => {
        w.__shareCalls++
        if (abort && w.__shareCalls === 1) throw new DOMException('cancelled', 'AbortError')
        for (const f of d.files ?? [])
          w.__shared.push({ name: f.name, type: f.type, size: f.size, head: await f.slice(0, 5).text() })
      },
    })
  }, abortFirst)
}
const standalone = (page: Page) =>
  page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { configurable: true, value: true }))
const shared = (page: Page) => page.evaluate(() => (window as unknown as { __shared: Shared[] }).__shared)
const shareCalls = (page: Page) => page.evaluate(() => (window as unknown as { __shareCalls: number }).__shareCalls)

async function openPrint(page: Page) {
  await page.getByRole('button', { name: 'Altro' }).click()
  await page.getByRole('menuitem', { name: 'Stampa / Scarica PDF' }).click()
  const dialog = page.locator('dialog.z-dlg')
  await expect(dialog).toBeVisible()
  return dialog
}
async function newMini(page: Page) {
  await page.getByRole('button', { name: 'Altro' }).click()
  await page.getByRole('menuitem', { name: 'Nuova zine' }).click()
  await page
    .locator('dialog.z-newdlg')
    .getByRole('button', { name: /Mini zine/ })
    .click()
  await expect(page.locator('.z-stage .el-text').filter({ hasText: 'MINI ZINE' }).first()).toBeVisible()
}
/** Crea PDF → the ready screen; returns the file name it announces. */
async function createPdf(page: Page) {
  await page.locator('dialog.z-dlg').getByRole('button', { name: 'Crea PDF' }).click()
  const progress = page.locator('dialog.z-progress')
  const ready = progress.getByText(/PDF pronto/)
  await expect(ready).toBeVisible({ timeout: 120_000 })
  return { progress, name: /PDF pronto: (\S+\.pdf)/.exec((await ready.textContent()) ?? '')?.[1] ?? '' }
}

test('zine phone PDF: the dialog is a 320 px sheet, Crea PDF → Stampa o salva… shares the PDF', async ({ page }) => {
  test.setTimeout(180_000)
  await stubShare(page, true)
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('#/zine')
  await expect(page.locator('.z-stage .el-text').first()).toBeVisible()
  const dialog = await openPrint(page)

  // window.print() is not offered on a touch device; the main button makes the PDF.
  await expect(dialog.getByRole('button', { name: 'Stampa', exact: true })).toBeHidden()
  await expect(dialog.getByRole('button', { name: 'Scarica PDF' })).toHaveCount(0)
  const create = dialog.getByRole('button', { name: 'Crea PDF' })
  await expect(create).toBeVisible()

  // Fits the SE: full width at most, bottom sheet, actions stuck to the bottom while the rest scrolls.
  const box = (await dialog.boundingBox())!
  expect(box.x).toBeGreaterThanOrEqual(0)
  expect(box.x + box.width).toBeLessThanOrEqual(320.5)
  expect(box.y + box.height).toBeGreaterThan(567)
  const actions = dialog.locator('.dlg-actions')
  for (const top of [0, 10_000]) {
    await dialog.evaluate((d, t) => (d.scrollTop = t), top)
    const a = (await actions.boundingBox())!
    expect(a.y + a.height).toBeGreaterThan(box.y + box.height - 1.5)
    expect(a.y + a.height).toBeLessThanOrEqual(568.5)
  }
  await dialog.evaluate((d) => (d.scrollTop = 0))
  for (const c of [
    create,
    dialog.getByRole('button', { name: 'Annulla' }),
    dialog.getByLabel('Formato'),
    dialog.getByLabel('Qualità'),
    dialog.locator('summary'),
  ]) {
    const b = (await c.boundingBox())!
    expect(b.height).toBeGreaterThanOrEqual(43.5)
  }

  // The how-to is folded, with the iPhone steps for the booklet inside.
  const how = dialog.locator('.z-how')
  await expect(how.locator('.z-info')).toBeHidden()
  await expect(dialog.locator('.z-sum')).toContainText('fogli A4')
  await how.locator('summary').click()
  await expect(how.locator('.z-info')).toContainText('Fronte/retro')
  await expect(how.locator('.z-info')).toContainText('Solo fronti')
  await expect(how.locator('.z-info')).toContainText('100%')

  // 200 dpi by default on a phone; a warning under Alta.
  const quality = dialog.getByLabel('Qualità')
  await expect(quality).toHaveValue('200')
  const warn = dialog.locator('.z-dpi-warn')
  await expect(warn).toBeHidden()
  await quality.selectOption('300')
  await expect(warn).toBeVisible()
  await quality.selectOption('200')
  await expect(warn).toBeHidden()

  const { progress, name } = await createPdf(page)
  expect(name).toMatch(/^[\w-]+\.pdf$/)
  const pbox = (await progress.boundingBox())!
  expect(pbox.x + pbox.width).toBeLessThanOrEqual(320.5)
  await expect(progress.getByRole('button', { name: 'Apri' })).toBeVisible()
  await expect(progress.getByRole('button', { name: 'Scarica', exact: true })).toHaveCount(0)
  const share = progress.getByRole('button', { name: 'Stampa o salva…' })
  expect((await share.boundingBox())!.height).toBeGreaterThanOrEqual(43.5)

  // A cancelled share keeps the ready screen; a fresh tap shares again and closes it.
  await share.click()
  await expect.poll(() => shareCalls(page)).toBe(1)
  await expect(progress).toBeVisible()
  await share.click()
  await expect(progress).toBeHidden()
  const files = await shared(page)
  expect(files).toHaveLength(1)
  expect(files[0]).toMatchObject({ name, type: 'application/pdf', head: '%PDF-' })
  expect(files[0]!.size).toBeGreaterThan(10_000)
})

test('zine phone PDF: mini zine from the home-screen app shares the PDF, no Apri', async ({ page }) => {
  test.setTimeout(180_000)
  await stubShare(page)
  await standalone(page)
  await page.goto('#/zine')
  await expect(page.locator('.z-stage .el-text').first()).toBeVisible()
  await newMini(page)
  const dialog = await openPrint(page)
  await expect(dialog.getByLabel('Formato')).toBeHidden()
  await expect(dialog.getByRole('button', { name: 'Stampa', exact: true })).toBeHidden()
  await expect(dialog.locator('.z-sum')).toContainText('1 foglio A4')
  await dialog.locator('summary').click()
  await expect(dialog.locator('.z-info')).toContainText('carta A4')
  const { progress, name } = await createPdf(page)
  await expect(progress.getByRole('button', { name: 'Apri' })).toHaveCount(0)
  await progress.getByRole('button', { name: 'Stampa o salva…' }).click()
  await expect(progress).toBeHidden()
  const files = await shared(page)
  expect(files).toHaveLength(1)
  expect(files[0]).toMatchObject({ name, type: 'application/pdf', head: '%PDF-' })
})

test('zine phone PDF: home-screen app without Web Share never downloads, offers Salva .json', async ({ page }) => {
  test.setTimeout(180_000)
  await standalone(page)
  await page.goto('#/zine')
  await expect(page.locator('.z-stage .el-text').first()).toBeVisible()
  await openPrint(page)
  let downloads = 0
  page.on('download', () => downloads++)
  await page.locator('dialog.z-dlg').getByRole('button', { name: 'Crea PDF' }).click()
  const progress = page.locator('dialog.z-progress')
  await expect(progress.getByText(/aggiorna iOS/i)).toBeVisible({ timeout: 120_000 })
  await expect(progress.getByRole('button', { name: /Scarica|Apri|Stampa o salva/ })).toHaveCount(0)
  await page.waitForTimeout(500)
  expect(downloads).toBe(0)
  const dl = page.waitForEvent('download')
  await progress.getByRole('button', { name: 'Salva .json' }).click()
  expect((await dl).suggestedFilename()).toMatch(/\.zine\.json$/)
  await progress.getByRole('button', { name: 'Chiudi' }).click()
  await expect(progress).toBeHidden()
})

test('zine phone PDF: a sheet that runs out of memory is redone at 150 dpi and the ready screen says so', async ({
  page,
}) => {
  test.setTimeout(180_000)
  await stubShare(page)
  // Simulate the iPhone canvas budget: no 2d context for a canvas wider than 2000 px. The mini zine's one
  // A4-landscape sheet is ~2339 px wide at 200 dpi (fails) and ~1754 px at 150 dpi (fits).
  await page.addInitScript(() => {
    const proto = HTMLCanvasElement.prototype
    const orig = Object.getOwnPropertyDescriptor(proto, 'getContext')!.value as (...a: unknown[]) => unknown
    proto.getContext = function (this: HTMLCanvasElement, ...args: unknown[]) {
      if (this.width > 2000) return null
      return orig.apply(this, args)
    } as typeof proto.getContext
  })
  await page.goto('#/zine')
  await expect(page.locator('.z-stage .el-text').first()).toBeVisible()
  await newMini(page)
  const dialog = await openPrint(page)
  await expect(dialog.getByLabel('Qualità')).toHaveValue('200')
  const { progress } = await createPdf(page)
  await expect(progress).toContainText('1 foglio è a 150 dpi')
  // The shared PDF holds the 150 dpi image (297 mm → 1754 px wide).
  await page.evaluate(() => {
    const w = window as unknown as { __pdfText: string }
    const share = navigator.share.bind(navigator)
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: async (d: ShareData) => {
        w.__pdfText = new TextDecoder('latin1').decode(await d.files![0]!.arrayBuffer())
        return share(d)
      },
    })
  })
  await progress.getByRole('button', { name: 'Stampa o salva…' }).click()
  await expect(progress).toBeHidden()
  const text = await page.evaluate(() => (window as unknown as { __pdfText: string }).__pdfText)
  expect(text.startsWith('%PDF-')).toBe(true)
  expect(text).toMatch(/\/Width 175\d /)
})
