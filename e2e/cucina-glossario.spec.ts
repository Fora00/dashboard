import { expect, test } from '@playwright/test'

// Cucina glossario (CU3): fixed clock on 15 April 2026 (asparagus in season, apples not).
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 3, 15, 12))
})

test('glossario: lista, ricerca, scheda con quattro tab, link a Cucina', async ({ page }) => {
  await page.goto('/#/cucina')
  await page.getByRole('link', { name: /Glossario degli alimenti/ }).click()
  await expect(page.getByRole('heading', { name: /Glossario degli alimenti/ })).toBeVisible()
  await expect(page.getByTestId('food-row').first()).toBeVisible()

  // Search is accent- and case-insensitive.
  await page.getByRole('searchbox', { name: 'Cerca un alimento' }).fill('CILIEGIE')
  await expect(page.getByTestId('food-row')).toHaveCount(1)
  await page.getByRole('searchbox', { name: 'Cerca un alimento' }).fill('')

  // In season now: asparagus has the sprout, apples do not.
  await expect(
    page.getByTestId('food-row').filter({ hasText: 'Asparagi' }).getByLabel('di stagione adesso'),
  ).toBeVisible()
  await expect(page.getByTestId('food-row').filter({ hasText: 'Mele' }).getByLabel('di stagione adesso')).toHaveCount(0)

  // Category chip and allergen filter.
  await page.getByRole('button', { name: 'Frutta', exact: true }).click()
  await expect(page.getByTestId('food-row').filter({ hasText: 'Asparagi' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Tutti', exact: true }).click()
  await page.getByText('Senza…').click()
  await page.getByRole('button', { name: 'Sedano', exact: true }).click()
  await expect(page.getByTestId('food-row').filter({ hasText: 'Sedano' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Sedano', exact: true }).click()

  // Open an entry and go through the four tabs.
  await page.getByRole('searchbox', { name: 'Cerca un alimento' }).fill('sedano')
  await page
    .getByTestId('food-row')
    .filter({ has: page.getByText('Sedano', { exact: true }) })
    .click()
  await expect(page.getByRole('heading', { name: /Sedano/ })).toBeVisible()
  await expect(page.getByTestId('food-allergens')).toContainText('Sedano')

  await page.goto('/#/cucina/glossario/asparagi')
  await expect(page.getByTestId('food-description')).toBeVisible()
  await expect(page.getByText('Come sceglierlo')).toBeVisible()
  await expect(page.getByText('nella sua categoria')).toBeVisible()
  await expect(page.getByTestId('season-months')).toHaveText('apr–mag')
  await expect(page.getByText('Di stagione adesso')).toBeVisible()
  await page.getByRole('tab', { name: 'Cucina' }).click()
  await expect(page.getByText('Come cucinarlo')).toBeVisible()
  await page.getByRole('tab', { name: 'Conserva' }).click()
  await expect(page.getByText('Come capire che è andato a male')).toBeVisible()
  await page.getByRole('tab', { name: 'Idee' }).click()
  await expect(page.getByText('Sta bene con')).toBeVisible()

  // Back to the list, and from Cucina's product row to the entry.
  await page.getByRole('link', { name: '← Glossario' }).click()
  await expect(page.getByTestId('food-row').first()).toBeVisible()
  await page.goto('/#/cucina')
  await page.getByTestId('product').getByRole('link', { name: 'Asparagi' }).click()
  await expect(page).toHaveURL(/#\/cucina\/glossario\/asparagi$/)
  await page.getByRole('tab', { name: 'Spesa' }).click()
  await page.getByRole('link', { name: /Vedi la stagionalità in Cucina/ }).click()
  await expect(page).toHaveURL(/#\/cucina$/)
})

test('glossario: funziona offline (ricerca e scheda)', async ({ page, context }) => {
  await page.goto('/#/cucina/glossario')
  // Let the service worker take control, so the offline navigation below is served from it.
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined))
  await page.reload()
  await expect(page.getByTestId('food-row').first()).toBeVisible()

  await context.setOffline(true)
  await page.reload()
  await page.getByRole('searchbox', { name: 'Cerca un alimento' }).fill('renetta')
  await expect(page.getByTestId('food-row')).toHaveCount(1)
  await page.getByTestId('food-row').first().click()
  await expect(page.getByRole('heading', { name: /Mele/ })).toBeVisible()
  await page.getByRole('tab', { name: 'Conserva' }).click()
  await expect(page.getByText('Cantina o luogo fresco')).toBeVisible()
})

test('glossario: valori nutrizionali e tecniche nella tab Cucina', async ({ page }) => {
  await page.goto('/#/cucina/glossario/cipolle')
  await page.getByRole('tab', { name: 'Cucina' }).click()
  await expect(page.getByText('Valori nutrizionali (per 100 g)')).toBeVisible()
  await expect(page.getByTestId('nutrition-kcal')).toHaveText('26')
  await expect(page.getByTestId('nutrition-portion')).toContainText('circa 26 kcal')
  await page
    .getByTestId('food-lessons')
    .getByRole('link', { name: /Tritare la cipolla/ })
    .click()
  await expect(page).toHaveURL(/#\/cucina\/tecniche\/tritare-cipolla$/)
})

test('glossario: confronta due alimenti, anche offline', async ({ page, context }) => {
  await page.goto('/#/cucina/glossario')
  await page
    .getByRole('button', { name: /Confronta/ })
    .first()
    .click()
  await page.getByRole('searchbox', { name: 'Cerca un alimento' }).fill('mele')
  await page
    .getByTestId('food-row')
    .filter({ has: page.getByText('Mele', { exact: true }) })
    .click()
  await page.getByRole('searchbox', { name: 'Cerca un alimento' }).fill('pere')
  await page
    .getByTestId('food-row')
    .filter({ has: page.getByText('Pere', { exact: true }) })
    .click()
  await page.getByTestId('compare-bar').getByRole('link', { name: 'Confronta (2)' }).click()
  await expect(page).toHaveURL(/#\/cucina\/glossario\/confronta\?ids=mele,pere$/)
  await expect(page.getByTestId('compare-col')).toHaveCount(2)
  await expect(page.getByTestId('compare-table')).toContainText('45 kcal')
  await expect(page.getByTestId('compare-table')).toContainText('38 kcal')

  // From an entry: Confronta preselects it.
  await page.goto('/#/cucina/glossario/mele')
  await page.getByRole('link', { name: /Confronta/ }).click()
  await expect(page.getByTestId('compare-bar')).toContainText('(1)')

  // Offline: the compare page still renders after a reload.
  await page.goto('/#/cucina/glossario/confronta?ids=mele,pere')
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined))
  await page.reload()
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByTestId('compare-col')).toHaveCount(2)
})

// CU7: the star and "Le mie note" are local-first (Dexie), signed out included.
test('glossario: preferiti e note restano dopo il ricaricamento', async ({ page }) => {
  await page.goto('/#/cucina/glossario/mele')
  const star = page.getByTestId('food-favourite')
  await expect(star).toHaveText('☆')
  await star.click()
  await expect(star).toHaveText('★')
  await expect(star).toHaveAttribute('aria-pressed', 'true')
  const note = page.getByTestId('food-note')
  await note.fill('Renetta per lo strudel')
  await note.blur()

  await page.reload()
  await expect(page.getByTestId('food-favourite')).toHaveText('★')
  await expect(page.getByTestId('food-note')).toHaveValue('Renetta per lo strudel')

  // The list marks it, and the Preferiti chip keeps only the starred foods.
  await page.goto('/#/cucina/glossario')
  await expect(page.getByTestId('food-row').filter({ hasText: 'Mele' }).getByLabel('preferito')).toBeVisible()
  await page.getByRole('button', { name: /Preferiti/ }).click()
  await expect(page.getByTestId('food-row')).toHaveCount(1)
  await expect(page.getByTestId('food-row')).toContainText('Mele')
  await page.getByRole('button', { name: /Preferiti/ }).click()
  await expect(page.getByTestId('food-row').nth(1)).toBeVisible()

  // Un-star: the chip shows nothing, with a hint.
  await page.goto('/#/cucina/glossario/mele')
  await page.getByTestId('food-favourite').click()
  await expect(page.getByTestId('food-favourite')).toHaveText('☆')
  await page.goto('/#/cucina/glossario')
  await page.getByRole('button', { name: /Preferiti/ }).click()
  await expect(page.getByTestId('food-row')).toHaveCount(0)
  await expect(page.getByText('Nessun preferito')).toBeVisible()
})

test('glossario: preferiti e note funzionano offline', async ({ page, context }) => {
  await page.goto('/#/cucina/glossario/pere')
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined))
  await page.reload()
  await expect(page.getByTestId('food-favourite')).toBeVisible()

  await context.setOffline(true)
  await page.reload()
  await page.getByTestId('food-favourite').click()
  await expect(page.getByTestId('food-favourite')).toHaveText('★')
  // Saved by the pause while typing (no blur).
  await page.getByTestId('food-note').fill('Abate, mature in due giorni')
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          new Promise<string>((resolve) => {
            const open = indexedDB.open('dashboard')
            open.onsuccess = () => {
              const get = open.result.transaction('cucinaFoodNotes').objectStore('cucinaFoodNotes').get('pere')
              get.onsuccess = () => {
                resolve((get.result as { note?: string } | undefined)?.note ?? '')
                open.result.close()
              }
            }
          }),
      ),
    )
    .toBe('Abate, mature in due giorni')

  await page.reload()
  await expect(page.getByTestId('food-favourite')).toHaveText('★')
  await expect(page.getByTestId('food-note')).toHaveValue('Abate, mature in due giorni')
  await page.getByRole('link', { name: '← Glossario' }).click()
  await page.getByRole('button', { name: /Preferiti/ }).click()
  await expect(page.getByTestId('food-row')).toHaveCount(1)
  await expect(page.getByTestId('food-row')).toContainText('Pere')
})
