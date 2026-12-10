import { expect, test, type CDPSession, type Locator, type Page } from '@playwright/test'

// Zine phone pass (T13), phone only, with real touch events (CDP): the first touch on an element only
// selects it; Calamita snaps a dragged element to the page centre and shows a pink guide; a tap again on the
// same spot selects the element underneath; Livelli reorders (Giù, grip drag, undo) and locks.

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
const centre = async (l: Locator) => {
  const b = (await l.boundingBox())!
  return [b.x + b.width / 2, b.y + b.height / 2] as const
}
// The element's box from its style, in mm.
const boxMm = (l: Locator) =>
  l.evaluate((n) => {
    const s = (n as HTMLElement).style
    return { x: parseFloat(s.left), y: parseFloat(s.top), w: parseFloat(s.width) }
  })
// Let the view settle (sheet opening, pan to keep the selection visible).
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

test('zine touch: first touch only selects, then the drag snaps to the page centre with a guide', async ({ page }) => {
  await page.goto('#/zine')
  const tape = page.locator('.z-stage .el-tape').first()
  await expect(tape).toBeVisible()
  const f = await fingers(page)
  const before = await boxMm(tape)

  // A drag starting on an unselected element moves the view, not the element, and selects nothing.
  let [x, y] = await centre(tape)
  await f.drag(x, y, x + 40, y + 30)
  await settle(page)
  expect(await boxMm(tape)).toEqual(before)
  await expect(page.locator('.z-stage .el.selected')).toHaveCount(0)

  // A tap selects it: frame with handles over the page.
  ;[x, y] = await centre(tape)
  await f.tap(x, y)
  await expect(tape).toHaveClass(/selected/)
  await expect(page.locator('.z-selframe .handle.rotate')).toBeVisible()
  await page.getByRole('button', { name: 'Chiudi' }).first().click()
  await settle(page)

  // Now it moves: aim 3 px right of the page centre line, it lands on it while a pink guide shows.
  const pg = (await page.locator('.z-stage .page').first().boundingBox())!
  ;[x, y] = await centre(tape)
  let guides = 0
  await f.drag(x, y, pg.x + pg.width / 2 + 3, y + 80, async () => {
    guides = await page.locator('.z-snapline.x').count()
  })
  expect(guides).toBeGreaterThan(0)
  await expect(page.locator('.z-snapline')).toHaveCount(0)
  const b = await boxMm(tape)
  expect(b.y).toBeGreaterThan(before.y + 10)
  expect(b.x + b.w / 2).toBeCloseTo(74, 1)
})

test('zine touch: Calamita off in the settings = no snap', async ({ page }) => {
  await page.goto('#/zine')
  await page.getByRole('button', { name: 'Altro' }).click()
  await page.getByRole('menuitem', { name: 'Impostazioni zine' }).click()
  const snap = page.locator('.z-panel-body').getByLabel(/Calamita/)
  await expect(snap).toBeChecked()
  await snap.uncheck()
  await page.getByRole('button', { name: 'Chiudi' }).first().click()
  await settle(page)
  const tape = page.locator('.z-stage .el-tape').first()
  const f = await fingers(page)
  let [x, y] = await centre(tape)
  await f.tap(x, y)
  await page.getByRole('button', { name: 'Chiudi' }).first().click()
  await settle(page)
  const pg = (await page.locator('.z-stage .page').first().boundingBox())!
  ;[x, y] = await centre(tape)
  let guides = -1
  await f.drag(x, y, pg.x + pg.width / 2 + 3, y + 80, async () => {
    guides = await page.locator('.z-snapline').count()
  })
  expect(guides).toBe(0)
  const b = await boxMm(tape)
  expect(Math.abs(b.x + b.w / 2 - 74)).toBeGreaterThan(0.5)
})

test('zine touch: a tap again on the same spot selects the element underneath, round the stack', async ({ page }) => {
  await page.goto('#/zine')
  const tape = page.locator('.z-stage .el-tape').first()
  const title = page.locator('.z-stage .el-text:has(.f-ransom)').first()
  await expect(tape).toBeVisible()
  const f = await fingers(page)
  // Put the tape over the middle of the title.
  let [x, y] = await centre(tape)
  await f.tap(x, y)
  await expect(tape).toHaveClass(/selected/)
  await page.getByRole('button', { name: 'Chiudi' }).first().click()
  await settle(page)
  ;[x, y] = await centre(tape)
  const [tx, ty] = await centre(title)
  await f.drag(x, y, tx, ty)
  await settle(page)

  // Tap it (still the tape), then the same spot again: the title under it; again: back to the tape.
  ;[x, y] = await centre(tape)
  await f.tap(x, y)
  await expect(tape).toHaveClass(/selected/)
  await settle(page)
  ;[x, y] = await centre(tape)
  await f.tap(x, y)
  await expect(title).toHaveClass(/selected/)
  await expect(tape).not.toHaveClass(/selected/)
  await page.waitForTimeout(500) // past the double tap that would start writing the title
  await settle(page)
  ;[x, y] = await centre(tape)
  await f.tap(x, y)
  await expect(tape).toHaveClass(/selected/)
})

test('zine Livelli: reorder with Giù and the grip, undo, lock', async ({ page }) => {
  await page.goto('#/zine')
  await expect(page.locator('.z-stage .el-text').first()).toBeVisible()
  await page.locator('.z-tools').getByRole('button', { name: 'Livelli' }).click()
  const sheet = page.locator('.z-lsheet')
  await expect(sheet.getByText('Livelli · Copertina')).toBeVisible()
  const rows = sheet.locator('.z-layer')
  const names = () => rows.locator('.z-lname').allTextContents()
  await expect.poll(names).toEqual(['Nastro', 'LA MIA ZINE SPORCA', 'n°1 — fatto a mano, fotocopiato male', 'Blocco'])
  // Touch targets.
  for (const b of await rows.first().getByRole('button').all())
    expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(40)

  // Giù: the tape goes under the title, on the page too.
  await rows.nth(0).getByRole('button', { name: 'Giù' }).click()
  await expect.poll(names).toEqual(['LA MIA ZINE SPORCA', 'Nastro', 'n°1 — fatto a mano, fotocopiato male', 'Blocco'])
  const z = (l: Locator) => l.evaluate((n) => +(n as HTMLElement).style.zIndex)
  const tape = page.locator('.z-stage .el-tape').first()
  const title = page.locator('.z-stage .el-text:has(.f-ransom)').first()
  expect(await z(tape)).toBeLessThan(await z(title))

  // Grip drag: the Blocco row onto the top.
  const g = (await rows.nth(3).locator('.z-lgrip').boundingBox())!
  const top = (await rows.nth(0).boundingBox())!
  await page.mouse.move(g.x + g.width / 2, g.y + g.height / 2)
  await page.mouse.down()
  await page.mouse.move(g.x + g.width / 2, top.y + 4, { steps: 8 })
  await page.mouse.up()
  await expect.poll(names).toEqual(['Blocco', 'LA MIA ZINE SPORCA', 'Nastro', 'n°1 — fatto a mano, fotocopiato male'])

  // Undo takes back the drag, then the Giù.
  await page.getByRole('button', { name: 'Annulla' }).click()
  await expect.poll(names).toEqual(['LA MIA ZINE SPORCA', 'Nastro', 'n°1 — fatto a mano, fotocopiato male', 'Blocco'])
  await page.getByRole('button', { name: 'Annulla' }).click()
  await expect.poll(names).toEqual(['Nastro', 'LA MIA ZINE SPORCA', 'n°1 — fatto a mano, fotocopiato male', 'Blocco'])

  // Lock the title: a touch on it no longer selects it; the list still does (frame without handles).
  const lock = rows.nth(1).getByRole('button', { name: 'Blocca' })
  await expect(lock).toHaveAttribute('aria-pressed', 'false')
  await lock.click()
  await expect(rows.nth(1).getByRole('button', { name: 'Blocca' })).toHaveAttribute('aria-pressed', 'true')
  await expect(title).toHaveClass(/locked/)
  await page.getByRole('button', { name: 'Chiudi' }).first().click()
  await settle(page)
  const f = await fingers(page)
  const tb = (await title.boundingBox())!
  // Lower part of the title, clear of the tape.
  await f.tap(tb.x + tb.width * 0.3, tb.y + tb.height * 0.8)
  await page.waitForTimeout(200)
  await expect(title).not.toHaveClass(/selected/)

  await page.locator('.z-tools').getByRole('button', { name: 'Livelli' }).click()
  await rows.nth(1).locator('.z-lpick').click()
  await expect(title).toHaveClass(/selected/)
  await expect(page.locator('.z-selframe.locked')).toBeVisible()
  await expect(page.locator('.z-selframe .handle')).toHaveCount(0)

  // Undo unlocks.
  await page.getByRole('button', { name: 'Annulla' }).click()
  await expect(title).not.toHaveClass(/locked/)
})
