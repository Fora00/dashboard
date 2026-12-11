import { expect, test } from '@playwright/test'

// Zine text spacing and lines (T11a): select the cover title (ransom letters), turn on uppercase, outline and
// a shadow; the page shows them, and they are still there after a reload (the doc lives in IndexedDB).

test('zine text style: uppercase, outline and shadow persist across reload', async ({ page }) => {
  await page.goto('#/zine')
  const title = page.locator('.z-stage .el-text:has(.f-ransom)').first()
  const select = async () => {
    await title.click()
    // Phone: properties live in a bottom sheet.
    if (test.info().project.name === 'iphone') {
      await page.getByRole('button', { name: 'Modifica' }).click()
      await page.getByRole('tab', { name: 'Testo' }).click()
    }
  }
  await select()
  const panel = page.locator('.z-panel-body')
  await expect(panel.getByText('Spaziatura e linee')).toBeVisible()

  await panel.getByLabel('Tutto maiuscolo').check()
  await panel.getByLabel('Contorno', { exact: true }).check()
  await panel.getByRole('combobox').filter({ hasText: 'Nessuna' }).selectOption('hard')

  const txt = title.locator('.txt')
  const check = async () => {
    await expect(txt).toHaveCSS('text-transform', 'uppercase')
    await expect(txt).toHaveCSS('paint-order', 'stroke')
    await expect(txt).not.toHaveCSS('text-shadow', 'none')
    // Ransom letters follow "Tutto maiuscolo" too.
    await expect(txt.locator('.rs').first()).toHaveCSS('text-transform', 'uppercase')
  }
  await check()

  // Debounced save (400ms); pagehide also flushes.
  await page.waitForTimeout(700)
  await page.reload()
  await check()
  await select()
  await expect(panel.getByLabel('Tutto maiuscolo')).toBeChecked()
  await panel.getByRole('button', { name: 'Stile normale' }).click()
  await expect(txt).toHaveCSS('text-shadow', 'none')
})
