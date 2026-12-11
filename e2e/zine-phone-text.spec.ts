import { expect, test, type CDPSession, type Locator, type Page } from '@playwright/test'

// Zine phone pass (T14), phone only, with real touch events (CDP): a double tap on a text zooms the page so
// the font reads at ~17 px and puts the caret at the tapped word (no select-all); Fatto ends writing and
// gives back the view from before; a tap outside the text only ends writing; Testo lungo edits the text in a
// big box, keeping a bold word and a real line break, as one undo step.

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
  }
}
// The style bar re-renders on every caret move: retry until the button holds still.
const centre = async (l: Locator) => {
  await expect.poll(async () => (await l.boundingBox()) !== null).toBe(true)
  const b = (await l.boundingBox()) ?? (await l.boundingBox())
  if (!b) throw new Error('no box')
  return [b.x + b.width / 2, b.y + b.height / 2] as const
}
// Let the view settle (sheet, pan, zoom glide).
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
/** Screen centre of `word` inside the element's text. */
const wordAt = (l: Locator, word: string) =>
  l.evaluate((n, w) => {
    const walk = document.createTreeWalker(n, NodeFilter.SHOW_TEXT)
    for (let t = walk.nextNode() as Text | null; t; t = walk.nextNode() as Text | null) {
      const i = t.data.indexOf(w)
      if (i < 0) continue
      const r = document.createRange()
      r.setStart(t, i)
      r.setEnd(t, i + w.length)
      const b = r.getBoundingClientRect()
      return [b.left + b.width / 2, b.top + b.height / 2] as const
    }
    throw new Error('word not found: ' + w)
  }, word)
/** Plain-text caret offset in the editable being written, and whether the selection is collapsed. */
const caret = (page: Page) =>
  page.evaluate(() => {
    const root = document.activeElement as HTMLElement
    const s = getSelection()!
    const r = document.createRange()
    r.selectNodeContents(root)
    r.setEnd(s.focusNode!, s.focusOffset)
    return { at: r.toString().length, collapsed: s.isCollapsed, text: root.textContent ?? '' }
  })
/** Font size of the text on screen (CSS px times the page scale). */
const screenFont = (l: Locator) =>
  l.evaluate((n) => {
    const t = n.querySelector('.txt')!
    const scale = parseFloat(document.querySelector<HTMLElement>('.z-spread')!.style.getPropertyValue('--scale'))
    return parseFloat(getComputedStyle(t).fontSize) * scale
  })

async function selectSmall(page: Page) {
  await page.goto('#/zine')
  // By id: the text changes while writing.
  const id = await page.locator('.z-stage .el-text').filter({ hasText: 'fotocopiato male' }).getAttribute('data-id')
  const small = page.locator(`.z-stage .el[data-id="${id}"]`)
  await expect(small).toBeVisible()
  const f = await fingers(page)
  const [x, y] = await centre(small)
  await f.tap(x, y)
  await expect(small).toHaveClass(/selected/)
  await settle(page)
  return { small, f, bar: page.getByRole('toolbar', { name: 'Stile parole' }) }
}
async function doubleTap(page: Page, f: Awaited<ReturnType<typeof fingers>>, x: number, y: number) {
  await f.tap(x, y)
  await page.waitForTimeout(80)
  await f.tap(x, y)
}

test('zine phone text: double tap zooms and puts the caret at the word; Fatto restores the view', async ({ page }) => {
  const { small, f, bar } = await selectSmall(page)
  const wrap = page.locator('.z-spreadwrap')
  const before = (await wrap.boundingBox())!
  const fontBefore = await screenFont(small)
  expect(fontBefore).toBeLessThan(14)

  const [x, y] = await wordAt(small, 'fotocopiato')
  await doubleTap(page, f, x, y)
  const ed = small.locator('[contenteditable]')
  await expect(ed).toBeFocused()
  await expect(bar).toBeVisible()
  await expect(bar.getByRole('button', { name: 'Fatto' })).toBeVisible()
  // Caret inside the tapped word, nothing selected.
  const c = await caret(page)
  expect(c.collapsed).toBe(true)
  const i = c.text.indexOf('fotocopiato')
  expect(c.at).toBeGreaterThanOrEqual(i)
  expect(c.at).toBeLessThanOrEqual(i + 'fotocopiato'.length)
  // Zoomed: the font reads at ~17 px, the caret line sits between the stage top and the style bar.
  await settle(page)
  expect(await screenFont(small)).toBeCloseTo(17, 0)
  const line = await page.evaluate(() => getSelection()!.getRangeAt(0).getClientRects()[0]!.toJSON() as DOMRect)
  const st = (await page.locator('.z-stage').boundingBox())!
  const bb = (await bar.boundingBox())!
  expect(line.top).toBeGreaterThan(st.y)
  expect(line.bottom).toBeLessThan(bb.y)

  // Typing goes in at the caret: the rest of the text stays.
  await page.keyboard.type('X')
  await expect(ed).toContainText('fatto a mano')
  await expect(ed).toContainText('X')

  // Fatto: writing ends, the view goes back to how it was, the text is saved (one undo step).
  const [fx, fy] = await centre(bar.getByRole('button', { name: 'Fatto' }))
  await f.tap(fx, fy)
  await expect(bar).toBeHidden()
  await expect(small.locator('[contenteditable]')).toHaveCount(0)
  await settle(page)
  const after = (await wrap.boundingBox())!
  for (const k of ['x', 'y', 'width', 'height'] as const) expect(after[k]).toBeCloseTo(before[k], 0)
  await expect(small.locator('.txt')).toContainText('X')
  await page.getByRole('button', { name: 'Annulla' }).click()
  await expect(small.locator('.txt')).toHaveText('n°1 — fatto a mano, fotocopiato male')
})

test('zine phone text: Scrivi puts the caret at the end; a tap outside only ends writing', async ({ page }) => {
  const { small, f, bar } = await selectSmall(page)
  await page.getByRole('button', { name: 'Modifica' }).click()
  await page.locator('.z-panel-body').getByRole('button', { name: 'Scrivi' }).click()
  const ed = small.locator('[contenteditable]')
  await expect(ed).toBeFocused()
  const c = await caret(page)
  expect(c.collapsed).toBe(true)
  expect(c.at).toBe(c.text.length)
  await settle(page)

  // A point on another element, on screen and clear of the text and the bar.
  const spot = await page.evaluate(() => {
    const stage = document.querySelector('.z-stage')!.getBoundingClientRect()
    const barTop = document.querySelector('.z-wordbar')!.getBoundingClientRect().top
    const editing = document.querySelector('.z-stage [contenteditable]')!.closest('.el')
    for (const n of document.querySelectorAll<HTMLElement>('.z-stage .page .el')) {
      if (n === editing) continue
      const r = n.getBoundingClientRect()
      const l = Math.max(r.left, stage.left + 4),
        rr = Math.min(r.right, stage.right - 4),
        t = Math.max(r.top, stage.top + 4),
        b = Math.min(r.bottom, barTop - 4)
      if (rr - l < 6 || b - t < 6) continue
      for (const [x, y] of [
        [(l + rr) / 2, (t + b) / 2],
        [l + 3, t + 3],
        [rr - 3, b - 3],
      ] as const)
        if (document.elementFromPoint(x, y)?.closest('.el') === n) return { x, y, id: n.dataset.id! }
    }
    return null
  })
  expect(spot).not.toBeNull()
  const other = page.locator(`.z-stage .el[data-id="${spot!.id}"]`)
  const style = await other.getAttribute('style')
  await f.tap(spot!.x, spot!.y)
  await expect(bar).toBeHidden()
  await expect(small.locator('[contenteditable]')).toHaveCount(0)
  await page.waitForTimeout(600)
  // Nothing else got selected, moved or opened for writing.
  await expect(other).not.toHaveClass(/selected/)
  expect(await other.getAttribute('style')).toBe(style)
  await expect(page.locator('.z-stage [contenteditable]')).toHaveCount(0)
})

test('zine phone text: Testo lungo edits in a big box, keeps a bold word and a line break', async ({ page }) => {
  const { small, f, bar } = await selectSmall(page)
  const [x, y] = await wordAt(small, 'mano')
  await doubleTap(page, f, x, y)
  await expect(small.locator('[contenteditable]')).toBeFocused()

  const [bx, by] = await centre(bar.getByRole('button', { name: 'Testo lungo' }))
  await f.tap(bx, by)
  const sheet = page.getByRole('dialog', { name: 'Testo lungo' })
  await expect(sheet).toBeVisible()
  const box = sheet.getByRole('textbox', { name: 'Testo lungo' })
  await expect(box).toBeFocused()
  await expect(box).toHaveCSS('font-size', '17px')
  await expect(box).toHaveText('n°1 — fatto a mano, fotocopiato male')
  // The bar stays clear of the text box.
  const bb = (await bar.boundingBox())!
  const tb = (await box.boundingBox())!
  expect(tb.y + tb.height).toBeLessThanOrEqual(bb.y + 1)

  // Bold on "mano" from the bar, then a new line at the end.
  await box.evaluate((root) => {
    const t = document.createTreeWalker(root, NodeFilter.SHOW_TEXT).nextNode() as Text
    const i = t.data.indexOf('mano')
    const r = document.createRange()
    r.setStart(t, i)
    r.setEnd(t, i + 4)
    getSelection()!.removeAllRanges()
    getSelection()!.addRange(r)
  })
  await bar.getByRole('button', { name: 'Grassetto' }).click()
  await expect(box.locator('span', { hasText: /^mano$/ })).toHaveCSS('font-weight', '700')
  await expect(box).toBeFocused()
  await box.evaluate((root) => {
    const r = document.createRange()
    r.selectNodeContents(root)
    r.collapse(false)
    getSelection()!.removeAllRanges()
    getSelection()!.addRange(r)
  })
  await page.keyboard.press('Enter')
  await page.keyboard.type('riga due')

  const [fx, fy] = await centre(bar.getByRole('button', { name: 'Fatto' }))
  await f.tap(fx, fy)
  await expect(sheet).toHaveCount(0)
  await expect(bar).toBeHidden()
  const txt = small.locator('.txt')
  await expect(txt.locator('span', { hasText: /^mano$/ })).toHaveCSS('font-weight', '700')
  expect(await txt.evaluate((n) => n.textContent)).toBe('n°1 — fatto a mano, fotocopiato male\nriga due')

  // The writing is one undo step: the new line goes, the bold (its own step) stays.
  await page.getByRole('button', { name: 'Annulla' }).click()
  await expect(txt).toHaveText('n°1 — fatto a mano, fotocopiato male')
  await expect(txt.locator('span', { hasText: /^mano$/ })).toHaveCSS('font-weight', '700')
})

async function newMini(page: Page) {
  await page.goto('#/zine')
  await page.getByRole('button', { name: 'Altro' }).click()
  await page.getByRole('menuitem', { name: 'Nuova zine' }).click()
  await page
    .locator('dialog.z-newdlg')
    .getByRole('button', { name: /Mini zine/ })
    .click()
  await expect(page.locator('.z-stage .page')).toHaveCount(1)
  await settle(page)
}

test('zine phone text on a mini zine: double tap writes, Testo lungo edits, Fatto saves', async ({ page }) => {
  await newMini(page)
  const id = await page.locator('.z-stage .el-text').filter({ hasText: 'un foglio, un taglio' }).getAttribute('data-id')
  const small = page.locator(`.z-stage .el[data-id="${id}"]`)
  await expect(small).toBeVisible()
  const f = await fingers(page)
  const [sx, sy] = await centre(small)
  await f.tap(sx, sy)
  await expect(small).toHaveClass(/selected/)
  await settle(page)
  const bar = page.getByRole('toolbar', { name: 'Stile parole' })

  const [x, y] = await wordAt(small, 'taglio')
  await doubleTap(page, f, x, y)
  await expect(small.locator('[contenteditable]')).toBeFocused()
  await expect(bar).toBeVisible()
  const c = await caret(page)
  expect(c.collapsed).toBe(true)
  const i = c.text.indexOf('taglio')
  expect(c.at).toBeGreaterThanOrEqual(i)
  expect(c.at).toBeLessThanOrEqual(i + 'taglio'.length)

  const [bx, by] = await centre(bar.getByRole('button', { name: 'Testo lungo' }))
  await f.tap(bx, by)
  const sheet = page.getByRole('dialog', { name: 'Testo lungo' })
  await expect(sheet).toBeVisible()
  const box = sheet.getByRole('textbox', { name: 'Testo lungo' })
  await expect(box).toBeFocused()
  await expect(box).toHaveText('n°1 — un foglio, un taglio, qualche piega')
  await box.evaluate((root) => {
    const r = document.createRange()
    r.selectNodeContents(root)
    r.collapse(false)
    getSelection()!.removeAllRanges()
    getSelection()!.addRange(r)
  })
  await page.keyboard.type(' e via')
  const [fx, fy] = await centre(bar.getByRole('button', { name: 'Fatto' }))
  await f.tap(fx, fy)
  await expect(sheet).toHaveCount(0)
  await expect(bar).toBeHidden()
  await expect(small.locator('.txt')).toHaveText('n°1 — un foglio, un taglio, qualche piega e via')
  await page.getByRole('button', { name: 'Annulla' }).click()
  await expect(small.locator('.txt')).toHaveText('n°1 — un foglio, un taglio, qualche piega')
})

test('zine phone text: Testo lungo shows a ransom-font text in the typewriter font', async ({ page }) => {
  await page.goto('#/zine')
  const id = await page.locator('.z-stage .el-text').filter({ hasText: 'SPORCA' }).getAttribute('data-id')
  const title = page.locator(`.z-stage .el[data-id="${id}"]`)
  await expect(title).toBeVisible()
  const f = await fingers(page)
  const [tx, ty] = await centre(title)
  await f.tap(tx, ty)
  await expect(title).toHaveClass(/selected/)
  await settle(page)
  await page.getByRole('button', { name: 'Modifica' }).click()
  await page.locator('.z-panel-body').getByRole('button', { name: 'Scrivi' }).click()
  const bar = page.getByRole('toolbar', { name: 'Stile parole' })
  const [bx, by] = await centre(bar.getByRole('button', { name: 'Testo lungo' }))
  await f.tap(bx, by)
  const box = page.getByRole('dialog', { name: 'Testo lungo' }).getByRole('textbox', { name: 'Testo lungo' })
  await expect(box).toBeVisible()
  await expect(box).toHaveCSS('font-family', /Special Elite/)
})
