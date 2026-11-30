import { expect, test, type Page } from '@playwright/test'

// Idee regalo: a ListPage config (people, occasions as tags, "Comprato" flag,
// "Regalato" = done). Signed out, against Dexie only; survives an offline reload.

const row = (page: Page, text: string) => page.getByRole('button', { name: new RegExp(`^${text}`) })

async function addIdea(page: Page, text: string, person: string, occasion: string) {
  await page.getByRole('textbox', { name: /^Aggiungi un.idea regalo$/ }).fill(text)
  await page.getByRole('button', { name: 'Add', exact: true }).click()
  await row(page, text).click()
  await expect(row(page, text)).toHaveAttribute('aria-expanded', 'true')
  await page.getByRole('button', { name: '+ Person' }).click()
  await page.getByRole('textbox', { name: "New person's name" }).fill(person)
  await page.getByRole('textbox', { name: "New person's name" }).press('Enter')
  await expect(
    page.getByRole('group', { name: `People for ${text}` }).getByRole('button', { name: person }),
  ).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('combobox', { name: `Add a tag to ${text}` }).fill(occasion)
  await page.getByRole('combobox', { name: `Add a tag to ${text}` }).press('Enter')
  await row(page, text).click()
  await expect(row(page, text)).toHaveAttribute('aria-expanded', 'false')
}

test('gift ideas: person, occasion, comprato, regalato, filters, offline reload', async ({ page, context }) => {
  await page.goto('#/gift-ideas')
  // Let the service worker take control, so the offline reload below is served from it.
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined))
  await page.reload()
  await expect(page.getByText('Nessuna idea regalo')).toBeVisible()

  await addIdea(page, 'Lego Technic', 'Anna', 'natale')
  await addIdea(page, 'Un libro di viaggi', 'Marco', 'Compleanno')
  // The collapsed row shows the person and the occasion, normalized.
  await expect(row(page, 'Lego Technic')).toContainText('Anna')
  await expect(row(page, 'Lego Technic')).toContainText('Natale')
  await expect(page.getByText('Da regalare · 2')).toBeVisible()

  // Comprato: the toggle on the row, then a chip in the row's preview.
  const bought = page.getByRole('button', { name: 'Comprato: Lego Technic' })
  await expect(bought).toHaveAttribute('aria-pressed', 'false')
  await bought.click()
  await expect(bought).toHaveAttribute('aria-pressed', 'true')
  await expect(row(page, 'Lego Technic')).toContainText('Comprato')

  // Filter by person (AND chips above the list).
  await page.getByRole('button', { name: 'Anna', exact: true }).click()
  await expect(row(page, 'Lego Technic')).toBeVisible()
  await expect(row(page, 'Un libro di viaggi')).toHaveCount(0)
  await page.getByRole('button', { name: '✕ Clear' }).click()
  await expect(row(page, 'Un libro di viaggi')).toBeVisible()

  // Filter by the flag: "Da comprare" leaves only what is still to buy.
  await page.getByRole('button', { name: 'Da comprare', exact: true }).click()
  await expect(row(page, 'Un libro di viaggi')).toBeVisible()
  await expect(row(page, 'Lego Technic')).toHaveCount(0)
  await page.getByRole('button', { name: '✕ Clear' }).click()

  // Regalato = done: moves to the done section, the flag toggle goes away.
  await page.getByRole('button', { name: 'Mark Lego Technic as done' }).click()
  await expect(page.getByText('Regalati · 1')).toBeVisible()
  await expect(page.getByText('Da regalare · 1')).toBeVisible()
  await expect(bought).toHaveCount(0)

  await context.setOffline(true)
  await page.reload()
  await expect(page.getByText('Regalati · 1')).toBeVisible()
  await expect(row(page, 'Lego Technic')).toContainText('Anna')
  await expect(row(page, 'Un libro di viaggi')).toContainText('Compleanno')
  await expect(page.getByRole('button', { name: 'Comprato: Un libro di viaggi' })).toHaveAttribute(
    'aria-pressed',
    'false',
  )
})
