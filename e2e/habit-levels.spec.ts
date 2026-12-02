import { expect, test, type Locator, type Page } from '@playwright/test'

// HB2: check-in with levels from the Habits page. Tap = Pieno; hold opens the
// sheet with Minimo / Pieno / Over (amount) / Riposo / Saltato, each with its
// exact value; Over is disabled on a "don't" habit. Local-first, signed out.

async function hold(page: Page, target: Locator) {
  const box = await target.boundingBox()
  if (!box) throw new Error('no tile')
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.waitForTimeout(800)
  await page.mouse.up()
}

async function create(page: Page, name: string, avoid = false) {
  await page.getByRole('button', { name: /New habit/ }).click()
  const form = page.getByRole('dialog', { name: 'New habit' })
  await form.getByLabel('Nome').fill(name)
  if (avoid) {
    // A "don't" habit with an amount limit (HB1c): only the Minimo quantity, no Pieno (clean is Pieno).
    await form.getByRole('button', { name: /Da evitare/ }).click()
    await expect(form.getByLabel('Pieno: quantità')).toHaveCount(0)
    await form.getByRole('button', { name: 'una quantità' }).click()
    await form.getByLabel('Minimo: quantità').fill('1')
    await form.getByLabel('Minimo: unità').fill('caffè')
  } else {
    await form.getByLabel('Pieno: quantità').fill('30')
    await form.getByLabel('Pieno: unità').fill('min')
    await form.getByLabel('Minimo: quantità').fill('10')
    await form.getByLabel('Minimo: unità').fill('min')
  }
  await form.getByRole('group', { name: 'Engine' }).getByRole('button', { name: 'Mind' }).click()
  await form.getByRole('button', { name: 'Create habit' }).click()
  await expect(form).toBeHidden()
}

test('hold → Over with an amount shows ⚡ and the amount on the tile', async ({ page }) => {
  await page.goto('#/habits')
  await create(page, 'Levels test run')
  const tile = page.getByRole('button', { name: /^Levels test run: / })

  await hold(page, tile)
  const sheet = page.getByRole('dialog', { name: /Levels test run/ })
  // Each level shows its exact value.
  await expect(sheet.getByRole('button', { name: /Minimo.*10 min/ })).toBeVisible()
  await expect(sheet.getByRole('button', { name: /Pieno.*30 min/ })).toBeVisible()
  await expect(sheet.getByRole('button', { name: /Over.*> 30 min/ })).toBeEnabled()
  await sheet.getByRole('button', { name: /Over/ }).click()
  await sheet.getByLabel(/Quantità Over/).fill('1,5')
  await sheet.getByRole('button', { name: 'Salva Over' }).click()
  await expect(sheet).toBeHidden()
  await expect(tile).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByTestId('tile-icon')).toHaveText('⚡')
  await expect(page.getByTestId('tile-amount')).toHaveText('⚡ 1.5 min')

  // Minimo replaces it: 🌱, no amount.
  await hold(page, tile)
  await page
    .getByRole('dialog', { name: /Levels test run/ })
    .getByRole('button', { name: /Minimo/ })
    .click()
  await expect(page.getByTestId('tile-icon')).toHaveText('🌱')
  await expect(page.getByTestId('tile-amount')).toHaveCount(0)
})

test('Over is disabled on a "don\'t" habit, with the reason', async ({ page }) => {
  await page.goto('#/habits')
  await create(page, 'Levels test avoid', true)
  const tile = page.getByRole('button', { name: /^Levels test avoid: / })
  await hold(page, tile)
  const sheet = page.getByRole('dialog', { name: /Levels test avoid/ })
  await expect(sheet.getByRole('button', { name: /Over/ })).toBeDisabled()
  await expect(sheet.getByText(/does not apply to a "don't" habit/)).toBeVisible()
  await expect(sheet.getByRole('button', { name: /Nel limite.*1 caffè/ })).toBeEnabled()
  await expect(sheet.getByRole('button', { name: /Tenuto/ })).toBeEnabled()
})

// HB1c: the Minimo of a multi-tap habit is taps a day; of a weekly habit, days a week.
test('multi-tap habit: Minimo 1 tap → one tap makes the tile 🌱, three make it ✅', async ({ page }) => {
  await page.goto('#/habits')
  await page.getByRole('button', { name: /New habit/ }).click()
  const form = page.getByRole('dialog', { name: 'New habit' })
  await form.getByLabel('Nome').fill('Levels test water')
  await form.getByRole('group', { name: 'Tocchi al giorno' }).getByRole('button', { name: '3×' }).click()
  // No quantity for a multi-tap habit: the Minimo is taps, right under "Tocchi al giorno".
  await expect(form.getByLabel('Pieno: quantità')).toHaveCount(0)
  await expect(form.getByTestId('levels-problem')).toContainText('tocchi al giorno')
  const minimo = form.getByRole('group', { name: 'Minimo al giorno' })
  await expect(minimo.getByRole('button')).toHaveText(['1×', '2×'])
  await minimo.getByRole('button', { name: '1×' }).click()
  await expect(form.getByTestId('levels-problem')).toHaveCount(0)
  await form.getByRole('group', { name: 'Engine' }).getByRole('button', { name: 'Mind' }).click()
  await form.getByRole('button', { name: 'Create habit' }).click()
  await expect(form).toBeHidden()

  const tile = page.getByRole('button', { name: /^Levels test water: / })
  await tile.click()
  await expect(tile.getByTestId('tile-icon')).toHaveText('🌱')
  await tile.click()
  await expect(tile.getByTestId('tile-icon')).toHaveText('🌱')
  await tile.click()
  await expect(tile.getByTestId('tile-icon')).toHaveText('✅')

  // The hold sheet reads the levels in taps.
  await hold(page, tile)
  const sheet = page.getByRole('dialog', { name: /Levels test water/ })
  await expect(sheet.getByRole('button', { name: /Minimo.*1 tocco/ })).toBeVisible()
  await expect(sheet.getByRole('button', { name: /Pieno.*3 tocchi/ })).toBeVisible()
})

test('weekly habit: Minimo in days under "Quanto spesso"; the sheet shows the week', async ({ page }) => {
  await page.goto('#/habits')
  await page.getByRole('button', { name: /New habit/ }).click()
  const form = page.getByRole('dialog', { name: 'New habit' })
  await form.getByLabel('Nome').fill('Levels test climb')
  await form.getByRole('group', { name: 'Volte a settimana' }).getByRole('button', { name: '3×' }).click()
  const minimo = form.getByRole('group', { name: 'Minimo a settimana' })
  await expect(minimo.getByRole('button')).toHaveText(['1×', '2×'])
  await minimo.getByRole('button', { name: '2×' }).click()
  // Down to 2× a week: 2 days is no longer below the target, the form says so and will not save.
  await form.getByRole('group', { name: 'Volte a settimana' }).getByRole('button', { name: '2×' }).click()
  await expect(form.getByTestId('levels-problem')).toContainText('sotto i 2 giorni')
  await form.getByRole('group', { name: 'Engine' }).getByRole('button', { name: 'Mind' }).click()
  await expect(form.getByRole('button', { name: 'Create habit' })).toBeDisabled()
  await form.getByRole('group', { name: 'Minimo a settimana' }).getByRole('button', { name: '1×' }).click()
  await form.getByRole('button', { name: 'Create habit' }).click()
  await expect(form).toBeHidden()

  const tile = page.getByRole('button', { name: /^Levels test climb: / })
  await hold(page, tile)
  const sheet = page.getByRole('dialog', { name: /Levels test climb/ })
  await expect(sheet.getByTestId('week-progress')).toHaveText('Questa settimana 0/2 (minimo 1)')
  await sheet.getByRole('button', { name: /Fatto/ }).click()
  await expect(sheet).toBeHidden()
  await expect(tile.getByTestId('tile-icon')).toHaveText('✅')
})

test('multi-tap weekly habit (HB1d): both Minimi; one tap → 🌱, the week line shows the minimo', async ({ page }) => {
  await page.goto('#/habits')
  await page.getByRole('button', { name: /New habit/ }).click()
  const form = page.getByRole('dialog', { name: 'New habit' })
  await form.getByLabel('Nome').fill('Levels test gym')
  await form.getByRole('group', { name: 'Volte a settimana' }).getByRole('button', { name: '4×' }).click()
  await form.getByRole('group', { name: 'Tocchi al giorno' }).getByRole('button', { name: '3×' }).click()
  // Both selectors: taps a day and days a week; both are required.
  const perDay = form.getByRole('group', { name: 'Minimo al giorno' })
  const perWeek = form.getByRole('group', { name: 'Minimo a settimana' })
  await expect(perDay.getByRole('button')).toHaveText(['1×', '2×'])
  await expect(perWeek.getByRole('button')).toHaveText(['1×', '2×', '3×'])
  await form.getByRole('group', { name: 'Engine' }).getByRole('button', { name: 'Mind' }).click()
  await perDay.getByRole('button', { name: '1×' }).click()
  await expect(form.getByTestId('levels-problem')).toContainText('giorni a settimana')
  await expect(form.getByRole('button', { name: 'Create habit' })).toBeDisabled()
  await perWeek.getByRole('button', { name: '2×' }).click()
  await expect(form.getByTestId('levels-problem')).toHaveCount(0)
  await form.getByRole('button', { name: 'Create habit' }).click()
  await expect(form).toBeHidden()

  const tile = page.getByRole('button', { name: /^Levels test gym: / })
  await tile.click()
  await expect(tile.getByTestId('tile-icon')).toHaveText('🌱')
  await hold(page, tile)
  const sheet = page.getByRole('dialog', { name: /Levels test gym/ })
  await expect(sheet.getByTestId('week-progress')).toHaveText('Questa settimana 1/4 (minimo 2)')
  await expect(sheet.getByRole('button', { name: /Minimo.*1 tocco/ })).toBeVisible()
})

test('"don\'t" habit counted per day: taps within the limit 🌱, past it ❌, clean ✅', async ({ page }) => {
  await page.goto('#/habits')
  await page.getByRole('button', { name: /New habit/ }).click()
  const form = page.getByRole('dialog', { name: 'New habit' })
  await form.getByLabel('Nome').fill('Levels test phone')
  await form.getByRole('button', { name: /Da evitare/ }).click()
  await form.getByRole('button', { name: 'scivoloni al giorno' }).click()
  await form.getByRole('group', { name: 'Scivoloni tollerati' }).getByRole('button', { name: '1×' }).click()
  await expect(form.getByTestId('levels-problem')).toHaveCount(0)
  await form.getByRole('group', { name: 'Engine' }).getByRole('button', { name: 'Mind' }).click()
  await form.getByRole('button', { name: 'Create habit' }).click()
  await expect(form).toBeHidden()

  const tile = page.getByRole('button', { name: /^Levels test phone: / })
  await expect(tile.getByTestId('tile-icon')).toHaveText('✅')
  await tile.click()
  await expect(tile.getByTestId('tile-icon')).toHaveText('🌱')
  await tile.click()
  await expect(tile.getByTestId('tile-icon')).toHaveText('❌')
})

test('app-limits habit: the Minimo is the extensions a week, required to save', async ({ page }) => {
  await page.goto('#/habits')
  await page.getByRole('button', { name: /New habit/ }).click()
  const form = page.getByRole('dialog', { name: 'New habit' })
  await form.getByLabel('Nome').fill('Levels test apps')
  await form.getByRole('group', { name: 'Verifica' }).getByRole('button', { name: '📱 limiti app' }).click()
  await expect(form.getByTestId('levels-problem')).toContainText('estensioni')
  await form.getByRole('group', { name: 'Minimo: estensioni a settimana' }).getByRole('button', { name: '2×' }).click()
  await expect(form.getByTestId('levels-problem')).toHaveCount(0)
  // No manual quantity for a measured habit.
  await expect(form.getByLabel('Minimo: quantità')).toHaveCount(0)
})

// HB4: the ⋯ quick sheet uses the same level cards as the hold sheet; the detail page splits the last 30 days.
test('⋯ sheet sets Over with an amount; the detail page shows the 30-day split', async ({ page }) => {
  await page.goto('#/habits')
  await create(page, 'Levels test progress')
  const tile = page.getByRole('button', { name: /^Levels test progress: / })
  await page.getByRole('button', { name: 'Scheda rapida per Levels test progress' }).click()
  const sheet = page.getByRole('dialog', { name: /Levels test progress/ })
  const today = sheet.getByRole('group', { name: 'Oggi: stato' })
  await expect(today.getByRole('button', { name: /Minimo.*10 min/ })).toBeVisible()
  await today.getByRole('button', { name: /Over/ }).click()
  await today.getByLabel(/Quantità Over/).fill('2')
  await today.getByRole('button', { name: 'Salva Over' }).click()
  await expect(tile.getByTestId('tile-icon')).toHaveText('⚡')
  await expect(page.getByTestId('tile-amount')).toHaveText('⚡ 2 min')
  // Yesterday: Minimo from the same cards.
  const yesterday = sheet.getByRole('group', { name: 'Ieri: stato' })
  if (await yesterday.count()) await yesterday.getByRole('button', { name: /Minimo/ }).click()

  // The sheet's overview already carries the split; the page too.
  await expect(sheet.getByTestId('progress-numbers')).toBeVisible()
  await sheet.getByRole('link', { name: /Apri dettaglio/ }).click()
  const progress = page.getByTestId('habit-progress')
  await expect(progress).toBeVisible()
  const expected = (await yesterday.count()) ? '🌱 1 · ✅ 0 · ⚡ 1' : '🌱 0 · ✅ 0 · ⚡ 1'
  await expect(progress.getByTestId('progress-numbers')).toHaveText(expected)
})
