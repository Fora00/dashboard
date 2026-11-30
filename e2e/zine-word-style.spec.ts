import { expect, test, type Page } from '@playwright/test'

// Zine per-word style (T11c): write in the cover's small text, select one word (programmatic selection, as a
// mouse drag or the iOS selection handles would leave it), make it bold and red with the style bar; only that
// word changes, and it is still so after a reload (the doc lives in IndexedDB). The ransom title still renders
// its letters, and a bold word in it keeps the letters' random look.

/** Selects `word` inside the text being written (the contenteditable .txt). */
async function selectWord(page: Page, word: string) {
  await page.evaluate((w) => {
    const root = document.querySelector('.z-stage [contenteditable]')!
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
    for (let n = walk.nextNode() as Text | null; n; n = walk.nextNode() as Text | null) {
      const i = n.data.indexOf(w)
      if (i < 0) continue
      const r = document.createRange()
      r.setStart(n, i)
      r.setEnd(n, i + w.length)
      getSelection()!.removeAllRanges()
      getSelection()!.addRange(r)
      return
    }
    throw new Error('word not found: ' + w)
  }, word)
}

test('zine word style: bold + colour on one word persist across reload; ransom still renders', async ({ page }) => {
  const phone = test.info().project.name === 'iphone'
  await page.goto('#/zine')
  const panel = page.locator('.z-panel-body')
  const bar = page.getByRole('toolbar', { name: 'Stile parole' })
  const startWriting = async (el: ReturnType<typeof page.locator>) => {
    await el.click()
    if (phone) await page.getByRole('button', { name: 'Modifica' }).click()
    await expect(panel.getByText('Stile parole', { exact: true })).toBeVisible()
    await panel.getByRole('button', { name: 'Scrivi' }).click()
    await expect(el.locator('[contenteditable]')).toBeFocused()
    await expect(bar).toBeVisible()
  }
  const stopWriting = async () => {
    await page.evaluate(() => (document.activeElement as HTMLElement).blur())
    await expect(bar).toBeHidden()
  }

  const small = page.locator('.z-stage .el-text').filter({ hasText: 'fotocopiato male' })
  await startWriting(small)
  await selectWord(page, 'mano')
  await bar.getByRole('button', { name: 'Grassetto' }).click()
  await expect(bar.getByRole('button', { name: 'Grassetto' })).toHaveAttribute('aria-pressed', 'true')
  await bar.getByRole('button', { name: 'Colore: Rosso' }).click()
  // Still writing, the word still selected.
  await expect(small.locator('[contenteditable]')).toBeFocused()
  expect(await page.evaluate(() => getSelection()!.toString())).toBe('mano')
  await stopWriting()

  const txt = small.locator('.txt')
  const check = async () => {
    const word = txt.locator('span', { hasText: /^mano$/ })
    await expect(word).toHaveCSS('font-weight', '700')
    await expect(word).toHaveCSS('color', 'rgb(227, 52, 47)')
    const rest = txt.locator('span', { hasText: 'fatto a' })
    await expect(rest).toHaveCSS('font-weight', '400')
    await expect(rest).not.toHaveCSS('color', 'rgb(227, 52, 47)')
    await expect(txt).toHaveText('n°1 — fatto a mano, fotocopiato male')
  }
  await check()

  // Each style application is one undo step: Annulla takes the colour off, the bold stays; Ripeti puts it back.
  const word = txt.locator('span', { hasText: /^mano$/ })
  await page.getByRole('button', { name: 'Annulla' }).click()
  await expect(word).not.toHaveCSS('color', 'rgb(227, 52, 47)')
  await expect(word).toHaveCSS('font-weight', '700')
  await page.getByRole('button', { name: 'Ripeti' }).click()
  await check()

  // Debounced save (400ms); pagehide also flushes.
  await page.waitForTimeout(700)
  await page.reload()
  await check()

  // Ransom title: bold on one word, every letter is still a ransom cut-out.
  const title = page.locator('.z-stage .el-text:has(.f-ransom)').first()
  const letters = title.locator('.rs')
  const n = await letters.count()
  expect(n).toBeGreaterThan(10)
  await startWriting(title)
  await selectWord(page, 'ZINE')
  await bar.getByRole('button', { name: 'Grassetto' }).click()
  await stopWriting()
  await expect(letters).toHaveCount(n)
  const weights = await letters.evaluateAll((ls) => ls.map((l) => getComputedStyle(l).fontWeight))
  expect(weights.filter((w) => w === '700')).toHaveLength(4)
})
