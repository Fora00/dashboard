import { expect, test, type Page } from '@playwright/test'

// Vie da fare: a ListPage config (tags = place and grade, "Chiusa" = done).
// Signed out, against Dexie only; survives an offline reload.

const row = (page: Page, text: string) => page.getByRole('button', { name: new RegExp(`^${text}`) })

async function addWish(page: Page, text: string, tags: string[]) {
  await page.getByRole('textbox', { name: /^Aggiungi una via o un blocco$/ }).fill(text)
  await page.getByRole('button', { name: 'Aggiungi', exact: true }).click()
  await row(page, text).click()
  await expect(row(page, text)).toHaveAttribute('aria-expanded', 'true')
  const input = page.getByRole('combobox', { name: `Aggiungi un tag a ${text}` })
  for (const tag of tags) {
    await input.fill(tag)
    await input.press('Enter')
    // The input clears after the save: wait for it, or the next tag can be wiped.
    await expect(page.getByRole('button', { name: `Rimuovi il tag ${tag.toLowerCase()}`, exact: true })).toBeVisible()
  }
  await row(page, text).click()
  await expect(row(page, text)).toHaveAttribute('aria-expanded', 'false')
}

test('climb wishlist: add, tag filter, chiusa, offline reload', async ({ page, context }) => {
  await page.goto('#/climb-wishlist')
  // Let the service worker take control, so the offline reload below is served from it.
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined))
  await page.reload()
  await expect(page.getByText('Nessuna via in lista')).toBeVisible()

  await addWish(page, 'La Dura Dura', ['Oliana', '9b+'])
  await addWish(page, 'Blocco giallo', ['palestra', '6b'])
  await expect(row(page, 'La Dura Dura')).toContainText('oliana')
  await expect(page.getByText('Da fare · 2')).toBeVisible()

  // Tag filter.
  await page.getByRole('button', { name: '6b', exact: true }).click()
  await expect(row(page, 'Blocco giallo')).toBeVisible()
  await expect(row(page, 'La Dura Dura')).toHaveCount(0)
  await page.getByRole('button', { name: '✕ Azzera' }).click()
  await expect(row(page, 'La Dura Dura')).toBeVisible()

  // Chiusa = done.
  await page.getByRole('button', { name: 'Segna Blocco giallo come chiusa' }).click()
  await expect(page.getByText('Chiuse · 1')).toBeVisible()
  await expect(page.getByText('Da fare · 1')).toBeVisible()

  await context.setOffline(true)
  await page.reload()
  await expect(page.getByText('Chiuse · 1')).toBeVisible()
  await expect(row(page, 'La Dura Dura')).toContainText('oliana')
  await expect(row(page, 'Blocco giallo')).toContainText('palestra')
})
