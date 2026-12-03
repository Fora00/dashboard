import { expect, test } from '@playwright/test'

// Tarocchi: pick a spread (one card by default), draw, the reading lands in the
// diary with its notes. Signed out, against Dexie only; the card images come
// from the precache, so it all survives an offline reload.

test('tarocchi: default spread, three-card draw, notes, diary, offline reload', async ({ page, context }) => {
  await page.goto('#/tarocchi')
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined))
  await page.reload()
  await expect(page.getByText('Nessuna lettura')).toBeVisible()
  await expect(page.getByRole('radio', { name: 'Una carta' })).toHaveAttribute('aria-checked', 'true')

  await page.getByRole('radio', { name: /Tre carte/ }).click()
  await page.getByRole('textbox', { name: 'Domanda' }).fill('Il nuovo lavoro?')
  await page.getByRole('button', { name: '🔮 Pesca' }).click()

  const current = page.getByRole('region', { name: 'Lettura appena fatta' })
  for (const label of ['Passato', 'Presente', 'Futuro'])
    await expect(current.getByText(new RegExp(`^${label}`))).toBeVisible()
  const images = current.locator('img')
  await expect(images).toHaveCount(3)
  for (const img of await images.all()) {
    await expect.poll(() => img.evaluate((el) => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
  }
  await current.getByRole('textbox', { name: 'Note della lettura' }).fill('Da rileggere tra un mese')
  await current.getByRole('textbox', { name: 'Note della lettura' }).blur()
  await current.getByRole('button', { name: 'Chiudi' }).click()

  const entry = page.getByRole('button', { name: /Il nuovo lavoro\?/ })
  await expect(entry).toBeVisible()

  await context.setOffline(true)
  await page.reload()
  await entry.click()
  await expect(page.getByRole('textbox', { name: 'Note della lettura' })).toHaveValue('Da rileggere tra un mese')
  const offlineImg = page.locator('img').first()
  await expect.poll(() => offlineImg.evaluate((el) => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)

  // A yes/no draw shows an answer.
  await page.getByRole('radio', { name: 'Sì o no' }).click()
  await page.getByRole('button', { name: '🔮 Pesca' }).click()
  await expect(page.getByRole('region', { name: 'Lettura appena fatta' }).getByText(/^(SÌ|NO|FORSE)$/)).toBeVisible()
})

test('tarocchi: pick a card and its orientation, read it at once, save it', async ({ page }) => {
  await page.goto('#/tarocchi')
  await page.getByRole('radio', { name: '🃏 Scegli tu' }).click()
  await expect(page.getByRole('button', { name: 'Salva nel diario' })).toBeDisabled()

  await page.getByRole('radio', { name: 'La Torre' }).click()
  const meaning = page.getByRole('region', { name: 'Significato della carta' })
  await expect(meaning.getByText('XVI · La Torre')).toBeVisible()
  await expect(meaning.getByText('(rovesciata)')).toHaveCount(0)

  await page.getByRole('radio', { name: '↺ Rovesciata' }).click()
  await expect(meaning.getByText('(rovesciata)')).toBeVisible()

  await page.getByRole('textbox', { name: 'Domanda' }).fill('Carta dal mazzo')
  await page.getByRole('button', { name: 'Salva nel diario' }).click()
  const current = page.getByRole('region', { name: 'Lettura appena fatta' })
  await expect(current.getByText('XVI · La Torre')).toBeVisible()
  await current.getByRole('button', { name: 'Chiudi' }).click()
  await expect(page.getByRole('button', { name: /Carta dal mazzo/ })).toContainText('La Torre ↺')
})
