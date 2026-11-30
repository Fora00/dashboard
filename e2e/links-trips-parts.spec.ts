import { expect, test } from '@playwright/test'

// Links tag editor + filter bar and Trips people picker + filter chips run on
// the shared ListPageParts. Signed out, against Dexie only.

test('links: add a tag, filter by it, clear', async ({ page }) => {
  await page.goto('#/links')
  // Wait for each row before the next add: the field is cleared after the save.
  for (const url of ['example.com/a', 'example.org/b']) {
    await page.getByRole('textbox', { name: 'Link URL' }).fill(url)
    await page.getByRole('button', { name: 'Add', exact: true }).click()
    await expect(page.getByRole('button', { name: new RegExp(`^${url.replace('.', '\\.')} `) })).toBeVisible()
  }

  await page
    .getByRole('button', { name: /example\.com\/a/ })
    .first()
    .click()
  const tagInput = page.getByRole('combobox', { name: /^Add a tag to / })
  await tagInput.fill('reading')
  await tagInput.press('Enter')
  await expect(page.getByRole('button', { name: /^Remove tag reading$/ })).toBeVisible()

  const chip = page.getByRole('button', { name: 'reading', exact: true })
  await chip.click()
  await expect(page.getByRole('button', { name: '✕ Clear' })).toBeVisible()
  await expect(page.getByText('example.org/b')).toHaveCount(0)
  await page.getByRole('button', { name: '✕ Clear' }).click()
  await expect(page.getByText('example.org/b').first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Manage tags' })).toBeVisible()
})

test('trips: add a person inline, trip with others, filter by person', async ({ page }) => {
  await page.goto('#/trips')
  await page.getByRole('textbox', { name: 'Trip destination' }).fill('Lisbon')
  await page.getByRole('radio', { name: /With others/ }).click()
  await page.getByRole('button', { name: '+ Person' }).click()
  await page.getByRole('textbox', { name: "New person's name" }).fill('Anna')
  await page.getByRole('textbox', { name: "New person's name" }).press('Enter')
  // The inline field closes once the person is saved (its own Add goes away).
  await expect(page.getByRole('textbox', { name: "New person's name" })).toHaveCount(0)
  await page.getByRole('button', { name: 'Add', exact: true }).click()
  await expect(page.getByText('Lisbon').first()).toBeVisible()

  await page.getByRole('button', { name: 'With others' }).first().click()
  const anna = page.getByRole('button', { name: '🙂 Anna', exact: true })
  await anna.last().click()
  await expect(page.getByRole('button', { name: '✕ Clear' })).toBeVisible()
  await page.getByRole('button', { name: '✕ Clear' }).click()
  await expect(page.getByRole('button', { name: '✕ Clear' })).toHaveCount(0)
})
