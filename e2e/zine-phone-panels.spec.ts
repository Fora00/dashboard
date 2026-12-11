import { expect, test, type CDPSession, type Locator, type Page } from '@playwright/test'

// Zine phone pass (T15), phone only, with real touch events (CDP): the bottom bar has 4 tabs and + Aggiungi
// opens a small menu; a tap on an element shows the quick bar above it (no sheet), its actions are one undo
// step each and it hides while dragging and writing; the Modifica sheet is split into tabs, remembered per
// element type; dragging a slider makes the sheet peek (only that row stays). Fits an iPhone SE (320 px).

test.beforeEach(() => {
  test.skip(test.info().project.name !== 'iphone', 'phone layout')
})

async function fingers(page: Page) {
  const cdp: CDPSession = await page.context().newCDPSession(page)
  const send = (type: string, pts: [number, number][]) =>
    cdp.send('Input.dispatchTouchEvent', {
      type: type as 'touchStart',
      touchPoints: pts.map(([x, y], id) => ({ x, y, id })),
    })
  return {
    tap: async (x: number, y: number) => {
      await send('touchStart', [[x, y]])
      await send('touchEnd', [])
    },
    drag: async (x: number, y: number, tx: number, ty: number, hold?: () => Promise<void>) => {
      await send('touchStart', [[x, y]])
      for (let i = 1; i <= 10; i++) await send('touchMove', [[x + ((tx - x) * i) / 10, y + ((ty - y) * i) / 10]])
      await hold?.()
      await send('touchEnd', [])
    },
  }
}
// Touch targets: 44 px (43.5 allows sub-pixel boxes while a sheet slides in).
const centre = async (l: Locator) => {
  await expect(l).toBeVisible()
  const b = (await l.boundingBox())!
  return [b.x + b.width / 2, b.y + b.height / 2] as const
}
// Let the view settle (sheet, pan, glide).
async function settle(page: Page) {
  const wrap = page.locator('.z-spreadwrap')
  let prev = ''
  await expect
    .poll(async () => {
      await page.waitForTimeout(150)
      const b = JSON.stringify(await wrap.boundingBox())
      const same = b === prev
      prev = b
      return same
    })
    .toBe(true)
}
const quick = (page: Page) => page.getByRole('toolbar', { name: 'Azioni rapide' })
const names = (bar: Locator) => bar.getByRole('button').evaluateAll((bs) => bs.map((b) => b.getAttribute('aria-label')))
// Selects `el` with a tap (a tap on it when already selected would pick the element underneath).
async function tapEl(page: Page, el: Locator) {
  const f = await fingers(page)
  await expect(el).toBeVisible()
  if (/\bselected\b/.test((await el.getAttribute('class')) ?? '')) return f
  const [x, y] = await centre(el)
  await f.tap(x, y)
  await expect(el).toHaveClass(/selected/)
  await settle(page)
  return f
}
async function smallText(page: Page) {
  const id = await page.locator('.z-stage .el-text').filter({ hasText: 'fotocopiato male' }).getAttribute('data-id')
  return page.locator(`.z-stage .el[data-id="${id}"]`)
}
const fontPx = (el: Locator) => el.locator('.txt').evaluate((n) => parseFloat(getComputedStyle(n).fontSize))

test('zine phone bar: 4 tabs fit an iPhone SE, + Aggiungi adds a text', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('#/zine')
  const tabs = page.locator('.z-tools > button')
  await expect(tabs).toHaveCount(4)
  await expect(tabs).toHaveText([/Aggiungi/, /Modifica/, /Livelli/, /Pagine/])
  for (const t of await tabs.all()) {
    const b = (await t.boundingBox())!
    expect(b.height).toBeGreaterThanOrEqual(43.5)
    expect(b.width).toBeGreaterThanOrEqual(43.5)
    expect(b.x).toBeGreaterThanOrEqual(0)
    expect(b.x + b.width).toBeLessThanOrEqual(320)
  }
  const texts = page.locator('.z-stage .el-text')
  const n = await texts.count()
  await page.getByRole('button', { name: 'Aggiungi' }).click()
  const menu = page.getByRole('menu', { name: 'Aggiungi' })
  await expect(menu.getByRole('menuitem')).toHaveText([/Testo/, /Immagine/, /Nastro/, /Blocco/])
  for (const it of await menu.getByRole('menuitem').all())
    expect((await it.boundingBox())!.height).toBeGreaterThanOrEqual(43.5)
  await menu.getByRole('menuitem', { name: 'Testo' }).click()
  await expect(menu).toBeHidden()
  await expect(texts).toHaveCount(n + 1)
  // The new text is selected, with its quick bar and no sheet in the way.
  await expect(page.locator('.z-stage .el-text.selected')).toHaveCount(1)
  await expect(quick(page)).toBeVisible()
  await expect(page.locator('.z-panel')).toBeHidden()
  // A press outside closes the menu without adding.
  await page.getByRole('button', { name: 'Aggiungi' }).click()
  await expect(menu).toBeVisible()
  await page.getByRole('button', { name: 'Pagine' }).click()
  await expect(menu).toBeHidden()
  await expect(texts).toHaveCount(n + 1)
})

test('zine quick bar: above the element, size / duplicate / delete are one undo step each', async ({ page }) => {
  await page.goto('#/zine')
  const small = await smallText(page)
  await expect(small).toBeVisible()
  await tapEl(page, small)
  const bar = quick(page)
  await expect(bar).toBeVisible()
  // A tap selects, it does not open the Modifica sheet (T15).
  await expect(page.locator('.z-panel')).toBeHidden()
  await expect
    .poll(() => names(bar))
    .toEqual([
      'Scrivi',
      'Testo più piccolo',
      'Testo più grande',
      'Colore (cambia)',
      'Duplica',
      'Elimina',
      'Altre opzioni',
    ])
  for (const b of await bar.getByRole('button').all()) {
    const r = (await b.boundingBox())!
    expect(r.height).toBeGreaterThanOrEqual(43.5)
    expect(r.width).toBeGreaterThanOrEqual(43.5)
  }
  // Clear of the element (above, or below when there is no room), inside the screen.
  const qb = (await bar.boundingBox())!,
    eb = (await small.boundingBox())!,
    vw = page.viewportSize()!.width
  expect(qb.y + qb.height <= eb.y || qb.y >= eb.y + eb.height).toBe(true)
  expect(qb.x).toBeGreaterThanOrEqual(0)
  expect(qb.x + qb.width).toBeLessThanOrEqual(vw)

  // A+ grows the text; Annulla takes it back in one step.
  const f0 = await fontPx(small)
  await bar.getByRole('button', { name: 'Testo più grande' }).click()
  await expect.poll(() => fontPx(small)).toBeGreaterThan(f0 * 1.1)
  await page.getByRole('button', { name: 'Annulla' }).click()
  await expect.poll(() => fontPx(small)).toBeCloseTo(f0, 1)
  await bar.getByRole('button', { name: 'Testo più piccolo' }).click()
  await expect.poll(() => fontPx(small)).toBeLessThan(f0 * 0.95)
  await page.getByRole('button', { name: 'Annulla' }).click()

  // Duplica: a copy, selected; Annulla: gone.
  const texts = page.locator('.z-stage .el-text').filter({ hasText: 'fotocopiato male' })
  await expect(texts).toHaveCount(1)
  await tapEl(page, small)
  await bar.getByRole('button', { name: 'Duplica' }).click()
  await expect(texts).toHaveCount(2)
  await expect(small).not.toHaveClass(/selected/)
  await expect(bar).toBeVisible()
  await page.getByRole('button', { name: 'Annulla' }).click()
  await expect(texts).toHaveCount(1)

  // Colore: the next colour of the palette; one undo step.
  await tapEl(page, small)
  const col = () => small.locator('.txt').evaluate((n) => getComputedStyle(n).color)
  const c0 = await col()
  await bar.getByRole('button', { name: 'Colore (cambia)' }).click()
  await expect.poll(col).not.toBe(c0)
  await page.getByRole('button', { name: 'Annulla' }).click()
  await expect.poll(col).toBe(c0)

  // Elimina: gone with its bar; Annulla brings it back.
  await tapEl(page, small)
  await bar.getByRole('button', { name: 'Elimina' }).click()
  await expect(texts).toHaveCount(0)
  await expect(bar).toBeHidden()
  await page.getByRole('button', { name: 'Annulla' }).click()
  await expect(texts).toHaveCount(1)

  // Altro opens the Modifica sheet.
  await tapEl(page, small)
  await bar.getByRole('button', { name: 'Altre opzioni' }).click()
  await expect(page.locator('.z-panel')).toBeVisible()
  await expect(page.getByRole('tab', { name: 'Stile' })).toHaveAttribute('aria-selected', 'true')
})

test('zine quick bar: hidden while dragging and while writing', async ({ page }) => {
  await page.goto('#/zine')
  const tape = page.locator('.z-stage .el-tape').first()
  await expect(tape).toBeVisible()
  const f = await tapEl(page, tape)
  const bar = quick(page)
  await expect(bar).toBeVisible()
  await expect.poll(() => names(bar)).toEqual(['Colore (cambia)', 'Duplica', 'Elimina', 'Altre opzioni'])
  const [x, y] = await centre(tape)
  let during = true
  await f.drag(x, y, x + 10, y + 70, async () => {
    during = await bar.isVisible()
  })
  expect(during).toBe(false)
  await settle(page)
  await expect(bar).toBeVisible()
  // The bar followed the tape.
  const qb = (await bar.boundingBox())!,
    tb = (await tape.boundingBox())!
  expect(qb.y + qb.height <= tb.y || qb.y >= tb.y + tb.height).toBe(true)

  // Writing (Scrivi on the bar): no quick bar; Fatto brings it back.
  const small = await smallText(page)
  await tapEl(page, small)
  await bar.getByRole('button', { name: 'Scrivi' }).click()
  await expect(small.locator('[contenteditable]')).toBeFocused()
  await expect(bar).toBeHidden()
  await page.getByRole('toolbar', { name: 'Stile parole' }).getByRole('button', { name: 'Fatto' }).click()
  await settle(page)
  await expect(bar).toBeVisible()
})

test('zine Modifica sheet: tabs per element type, the last one remembered', async ({ page }) => {
  await page.goto('#/zine')
  const small = await smallText(page)
  await tapEl(page, small)
  await page.getByRole('button', { name: 'Modifica' }).click()
  const panel = page.locator('.z-panel-body')
  const tabs = page.getByRole('tablist', { name: 'Sezioni' }).getByRole('tab')
  await expect(tabs).toHaveText(['Stile', 'Testo', 'Effetti', 'Posizione'])
  for (const t of await tabs.all()) expect((await t.boundingBox())!.height).toBeGreaterThanOrEqual(43.5)
  await expect(panel.getByText('Font', { exact: true })).toBeVisible()
  await expect(panel.getByText('Curva', { exact: true })).toHaveCount(0)
  await page.getByRole('tab', { name: 'Effetti' }).click()
  await expect(page.getByRole('tab', { name: 'Effetti' })).toHaveAttribute('aria-selected', 'true')
  await expect(panel.getByText('Curva', { exact: true })).toBeVisible()
  await expect(panel.getByText('Font', { exact: true })).toHaveCount(0)
  await page.getByRole('tab', { name: 'Posizione' }).click()
  await expect(panel.getByRole('button', { name: 'Sullo sfondo' })).toBeVisible()
  await page.getByRole('tab', { name: 'Effetti' }).click()
  await page.getByRole('button', { name: 'Chiudi' }).first().click()
  await settle(page)

  // A tape: its own tabs.
  const tape = page.locator('.z-stage .el-tape').first()
  await tapEl(page, tape)
  await page.getByRole('button', { name: 'Modifica' }).click()
  await expect(tabs).toHaveText(['Stile', 'Posizione'])
  await expect(panel.getByText('Tipo', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Chiudi' }).first().click()
  await settle(page)

  // Back on the text: Effetti again.
  await tapEl(page, small)
  await page.getByRole('button', { name: 'Modifica' }).click()
  await expect(page.getByRole('tab', { name: 'Effetti' })).toHaveAttribute('aria-selected', 'true')
  await expect(panel.getByText('Curva', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Chiudi' }).first().click()
  await settle(page)

  // Nothing selected: Pagina and Zine.
  await page.keyboard.press('Escape')
  await expect(page.locator('.z-stage .el.selected')).toHaveCount(0)
  await page.getByRole('button', { name: 'Modifica' }).click()
  await expect(tabs).toHaveText(['Pagina', 'Zine'])
})

test('zine Modifica sheet: dragging a slider makes the sheet peek, release brings it back', async ({ page }) => {
  await page.goto('#/zine')
  const small = await smallText(page)
  await tapEl(page, small)
  await page.getByRole('button', { name: 'Modifica' }).click()
  await page.getByRole('tab', { name: 'Testo' }).click()
  const slider = page.locator('.z-panel-body').getByLabel('Spaziatura lettere')
  await slider.scrollIntoViewIfNeeded()
  await settle(page)
  const head = page.locator('.z-panel-head')
  await expect(head).toBeVisible()
  const b = (await slider.boundingBox())!
  await page.mouse.move(b.x + 20, b.y + b.height / 2)
  await page.mouse.down()
  await page.mouse.move(b.x + b.width * 0.7, b.y + b.height / 2, { steps: 6 })
  // Only the dragged row stays: the head, the tabs and the other rows go see-through.
  await expect(page.locator('.zine-app')).toHaveClass(/z-peek/)
  await expect(head).toBeHidden()
  await expect(page.getByRole('tab', { name: 'Testo' })).toBeHidden()
  await expect(page.locator('.z-panel-body').getByText('Interlinea')).toBeHidden()
  await expect(slider).toBeVisible()
  await page.mouse.up()
  await expect(page.locator('.zine-app')).not.toHaveClass(/z-peek/)
  await expect(head).toBeVisible()
  // The drag was one undo step and changed the text.
  await expect.poll(() => small.locator('.txt').evaluate((n) => getComputedStyle(n).letterSpacing)).not.toBe('normal')
})

test('zine quick bar on a mini zine at iPhone SE width stays on screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('#/zine')
  await page.getByRole('button', { name: 'Altro' }).click()
  await page.getByRole('menuitem', { name: 'Nuova zine' }).click()
  await page
    .locator('dialog.z-newdlg')
    .getByRole('button', { name: /Mini zine/ })
    .click()
  await expect(page.locator('.z-stage .page')).toHaveCount(1)
  await settle(page)
  const els = page.locator('.z-stage .page-inner > .el:not(.locked)')
  const n = await els.count()
  expect(n).toBeGreaterThan(0)
  for (let i = 0; i < n; i++) {
    const el = els.nth(i)
    if (!(await el.isVisible())) continue
    // The top element under the finger gets selected (maybe not this one: they overlap).
    const f = await fingers(page)
    const [x, y] = await centre(el)
    await f.tap(x, y)
    await expect(page.locator('.z-stage .el.selected')).toHaveCount(1)
    await settle(page)
    const bar = quick(page)
    await expect(bar).toBeVisible()
    const qb = (await bar.boundingBox())!
    expect(qb.x).toBeGreaterThanOrEqual(0)
    expect(qb.x + qb.width).toBeLessThanOrEqual(320)
    // Every button reachable: the bar is not cut (no sideways scroll needed).
    expect(await bar.evaluate((n) => n.scrollWidth <= n.clientWidth + 1)).toBe(true)
    // Under the header, above the tab bar.
    const stage = (await page.locator('.z-stage').boundingBox())!
    expect(qb.y).toBeGreaterThanOrEqual(stage.y)
    expect(qb.y + qb.height).toBeLessThanOrEqual(stage.y + stage.height)
  }
})

test('zine quick bar on an image and on a box: its own buttons, one undo step each', async ({ page }) => {
  await page.goto('#/zine')
  await page.getByRole('button', { name: 'Aggiungi' }).click()
  await page.getByRole('menuitem', { name: 'Blocco' }).click()
  const box = page.locator('.z-stage .el-box.selected')
  await expect(box).toHaveCount(1)
  await settle(page)
  const bar = quick(page)
  await expect(bar).toBeVisible()
  await expect.poll(() => names(bar)).toEqual(['Colore (cambia)', 'Duplica', 'Elimina', 'Altre opzioni'])
  const fill = () => box.evaluate((n) => getComputedStyle(n).backgroundColor)
  const f = await fingers(page)
  const before = await fill()
  const [cx, cy] = await centre(bar.getByRole('button', { name: 'Colore (cambia)' }))
  await f.tap(cx, cy)
  await expect.poll(fill).not.toBe(before)
  await page.getByRole('button', { name: 'Annulla' }).click()
  await expect.poll(fill).toBe(before)
  const count = () => page.locator('.z-stage .el-box').count()
  const n0 = await count()
  const [dx, dy] = await centre(bar.getByRole('button', { name: 'Duplica' }))
  await f.tap(dx, dy)
  await expect.poll(count).toBe(n0 + 1)
  await settle(page)
  const [lx, ly] = await centre(bar.getByRole('button', { name: 'Elimina' }))
  await f.tap(lx, ly)
  await expect.poll(count).toBe(n0)

  // An image: no colour button; duplicate, bring to front, delete, more.
  await page.locator('input.z-file-img').setInputFiles('e2e/fixtures/sideways-exif6.jpg')
  const img = page.locator('.z-stage .el-image.selected')
  await expect(img).toHaveCount(1)
  await settle(page)
  await expect.poll(() => names(bar)).toEqual(['Duplica', 'In primo piano', 'Elimina', 'Altre opzioni'])
  for (const b of await bar.getByRole('button').all()) {
    const r = (await b.boundingBox())!
    expect(r.height).toBeGreaterThanOrEqual(43.5)
    expect(r.width).toBeGreaterThanOrEqual(43.5)
  }
  const images = () => page.locator('.z-stage .el-image').count()
  const i0 = await images()
  const [ix, iy] = await centre(bar.getByRole('button', { name: 'Duplica' }))
  await f.tap(ix, iy)
  await expect.poll(images).toBe(i0 + 1)
  await page.getByRole('button', { name: 'Annulla' }).click()
  await expect.poll(images).toBe(i0)
  await settle(page)
  // Undo drops the selection: pick the image again.
  await tapEl(page, page.locator('.z-stage .el-image').last())
  await expect(bar).toBeVisible()
  const [ex, ey] = await centre(bar.getByRole('button', { name: 'Elimina' }))
  await f.tap(ex, ey)
  await expect.poll(images).toBe(i0 - 1)
})
