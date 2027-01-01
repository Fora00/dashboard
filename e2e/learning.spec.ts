import { expect, test, type Page } from '@playwright/test'

// Learning is local-first: signed out, a quiz answer survives a reload and feeds progress.

test('a quiz answer persists across a reload and moves the progress', async ({ page }) => {
  await page.goto('#/learning/backend-interview-lab')
  await expect(page.getByRole('progressbar', { name: 'Progresso complessivo' })).toHaveAttribute('aria-valuenow', '0')

  await page
    .getByRole('link', { name: /HTTP e REST/ })
    .first()
    .click()
  await page.getByRole('tab', { name: /^Quiz/ }).click()
  await expect(page.getByText('0 / 4 corrette')).toBeVisible()

  // Pick the first option of the first question: right or wrong, it locks.
  const first = page.locator('fieldset').first().getByRole('button').first()
  await first.click()
  await expect(first).toBeDisabled()
  await expect(page.getByText(/Esatto\.|Non proprio\./).first()).toBeVisible()

  await page.reload()
  await page.getByRole('tab', { name: /^Quiz/ }).click()
  await expect(page.locator('fieldset').first().getByRole('button').first()).toBeDisabled()
  await expect(page.getByText(/Esatto\.|Non proprio\./).first()).toBeVisible()
})

test('flashcards: "Lo so" removes the card from the deck and survives a reload', async ({ page }) => {
  await page.goto('#/learning/backend-interview-lab')
  await page
    .getByRole('link', { name: /HTTP e REST/ })
    .first()
    .click()
  await page.getByRole('tab', { name: 'Carte' }).click()
  await expect(page.getByText('Carta 1 di 4 da imparare')).toBeVisible()
  await page.getByRole('button', { name: 'Mostra la risposta' }).click()
  await page.getByRole('button', { name: 'Lo so' }).click()
  await expect(page.getByText('Carta 1 di 3 da imparare')).toBeVisible()

  await page.reload()
  await page.getByRole('tab', { name: 'Carte' }).click()
  await expect(page.getByText('Carta 1 di 3 da imparare')).toBeVisible()
})

test('reopening comes back to the tab and to the heading reached; "Letta ✓" shows on the course', async ({ page }) => {
  await page.goto('#/learning/russo/ru-alfabeto')
  const heading = page.getByRole('heading', { level: 3 }).nth(3)
  await heading.evaluate((el) => el.scrollIntoView({ block: 'start' }))
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('learning.lesson-place') ?? ''))
    .toContain('ru-alfabeto')
  await page.reload()
  await expect(heading).toBeInViewport()
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(300)

  await page.getByRole('button', { name: 'Segna come letta' }).click()
  await expect(page.getByRole('button', { name: /^Letta ✓/ })).toBeVisible()
  await page.getByRole('tab', { name: 'Carte' }).click()
  await page.reload()
  await expect(page.getByRole('tab', { name: 'Carte' })).toHaveAttribute('aria-selected', 'true')

  await page.goto('#/learning/russo')
  await expect(page.getByRole('link', { name: /Letta ✓/ })).toHaveCount(1)
  await expect(page.getByRole('progressbar', { name: 'Progresso complessivo' })).toHaveAttribute('aria-valuenow', '0')
})

test('the search finds words of the Vocabolario too, and Back keeps it', async ({ page }) => {
  await page.goto('#/learning')
  const box = page.getByRole('searchbox')
  await box.fill('formaggio')
  await page
    .getByRole('region', { name: /Vocabolario/ })
    .getByRole('link')
    .first()
    .click()
  await expect(page).toHaveURL(/vocabolario\?q=/)
  await page.getByRole('link', { name: /Risultati/ }).click()
  await expect(box).toHaveValue('formaggio')
})

/** Lets every row of the schedule come due, as if the days had passed. */
async function allDueToday(page: Page): Promise<void> {
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open('dashboard')
        open.onerror = () => reject(open.error)
        open.onsuccess = () => {
          const tx = open.result.transaction('learningReviews', 'readwrite')
          const store = tx.objectStore('learningReviews')
          const all = store.getAll()
          all.onsuccess = () => all.result.forEach((r) => store.put({ ...r, due: '2026-11-18' }))
          tx.oncomplete = () => {
            open.result.close()
            resolve()
          }
        }
      }),
  )
  await page.reload()
}

test('"Non ancora" brings the card back in Ripasso, and "5 minuti" goes on with new cards', async ({ page }) => {
  await page.goto('#/learning/backend-interview-lab')
  await page
    .getByRole('link', { name: /HTTP e REST/ })
    .first()
    .click()
  await page.getByRole('tab', { name: 'Carte' }).click()
  await page.getByRole('button', { name: 'Mostra la risposta' }).click()
  await page.getByRole('button', { name: 'Non ancora' }).click()
  await expect(page.getByText('Carta 2 di 4 da imparare')).toBeVisible()

  await page.goto('#/learning/ripasso')
  await expect(page.getByText('Niente da ripassare oggi')).toBeVisible()
  await allDueToday(page)
  await expect(page.getByText('Oggi 1 di 1')).toBeVisible()

  await page.goto('#/learning')
  await page.getByRole('link', { name: /5 minuti/ }).click()
  await expect(page.getByText('1 di 11', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Mostra la risposta' }).click()
  await page.getByRole('button', { name: /Facile/ }).click()
  await expect(page.getByText('2 di 11 · carta nuova')).toBeVisible()
})

/** Presses the button, unless the page (which loads every course while idle) got there first. */
async function downloadCourses(page: Page): Promise<void> {
  await page
    .getByRole('button', { name: 'Scarica per offline' })
    .click({ timeout: 3000 })
    .catch(() => undefined)
  await expect(page.getByText('Tutti i corsi disponibili offline.')).toBeVisible({ timeout: 45_000 })
}

// E4a: course content is not precached; the service worker caches a course chunk when it is first loaded.
test('a course opened online opens offline after a reload', async ({ page, context }) => {
  await page.goto('#/learning')
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined))
  // The first load is not controlled by the new worker; from the reload on, chunk requests go through it.
  await page.reload()
  await page.goto('#/learning/backend-interview-lab')
  await expect(page.getByRole('progressbar', { name: 'Progresso complessivo' })).toBeVisible()

  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('progressbar', { name: 'Progresso complessivo' })).toBeVisible()
  await expect(page.getByText(/qualcosa è andato storto/i)).toHaveCount(0)
})

test('"Scarica per offline" fetches every course and shows the done state', async ({ page }) => {
  test.slow() // every course is fetched: under load 30 s are not enough
  await page.goto('#/learning')
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined))
  await page.reload()
  await downloadCourses(page)
  const cached = await page.evaluate(async () => (await (await caches.open('learning-courses')).keys()).length)
  expect(cached).toBeGreaterThan(0)

  // A file gone from the cache (an update changed it): online, opening Learning is enough to get it back.
  await page.evaluate(async () => {
    const cache = await caches.open('learning-courses')
    await cache.delete(
      (await cache.keys()).find((r) => r.url.includes('learn-course-'))!,
      { ignoreVary: true },
    )
  })
  await page.reload()
  await expect(page.getByText('Tutti i corsi disponibili offline.')).toBeVisible({ timeout: 45_000 })
  expect(await page.evaluate(async () => (await (await caches.open('learning-courses')).keys()).length)).toBe(cached)
})

test('a course downloaded but never opened opens offline', async ({ page, context }) => {
  test.slow() // every course is fetched: under load 30 s are not enough
  await page.goto('#/learning')
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined))
  await page.reload()
  await downloadCourses(page)
  await context.setOffline(true)
  await page.goto('#/learning/russo')
  await page.reload()
  await expect(page.getByRole('progressbar', { name: 'Progresso complessivo' })).toBeVisible()
})

test('offline, a course never downloaded says so instead of "non trovato"', async ({ page, context }) => {
  await page.goto('#/links')
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined))
  await page.reload()
  await context.setOffline(true)
  await page.goto('#/learning/russo')
  await expect(page.getByText('Non scaricato su questo dispositivo')).toBeVisible()
  await page.goto('#/learning/inesistente')
  await expect(page.getByText('Corso non trovato')).toBeVisible()
})

test('the home lists every course; a course opens one level at a time', async ({ page }) => {
  await page.goto('#/learning')
  await expect(page.getByRole('link', { name: /Disegno da zero/ })).toBeVisible()
  await page.getByRole('link', { name: /Spagnolo/ }).click()
  const second = page.getByRole('link', { name: /Pretérito indefinido/ })
  await expect(page.getByRole('link', { name: /Pronuncia, accento/ })).toBeVisible()
  await expect(second).toHaveCount(0)
  await page.getByRole('button', { name: /^A2/ }).click()
  await expect(second).toBeVisible()

  // The old area pages lead to the home.
  await page.goto('#/learning/lingue')
  await expect(page).toHaveURL(/#\/learning$/)
})
