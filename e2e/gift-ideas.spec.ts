import { expect, test, type Page } from '@playwright/test'

// Idee regalo: a ListPage config (people, occasions as tags, "Comprato" flag,
// "Regalato" = done). Signed out, against Dexie only; survives an offline reload.

const row = (page: Page, text: string) => page.getByRole('button', { name: new RegExp(`^${text}`) })

async function addIdea(page: Page, text: string, person: string, occasion: string) {
  await page.getByRole('textbox', { name: /^Aggiungi un.idea regalo$/ }).fill(text)
  await page.getByRole('button', { name: 'Aggiungi', exact: true }).click()
  await row(page, text).click()
  await expect(row(page, text)).toHaveAttribute('aria-expanded', 'true')
  await page.getByRole('button', { name: '+ Persona' }).click()
  await page.getByRole('textbox', { name: 'Nome della nuova persona' }).fill(person)
  await page.getByRole('textbox', { name: 'Nome della nuova persona' }).press('Enter')
  await expect(
    page.getByRole('group', { name: `Persone per ${text}` }).getByRole('button', { name: person }),
  ).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('combobox', { name: `Aggiungi un’occasione a ${text}` }).fill(occasion)
  await page.getByRole('combobox', { name: `Aggiungi un’occasione a ${text}` }).press('Enter')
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
  await page.getByRole('button', { name: '✕ Azzera' }).click()
  await expect(row(page, 'Un libro di viaggi')).toBeVisible()

  // Filter by the flag: "Da comprare" leaves only what is still to buy.
  await page.getByRole('button', { name: 'Da comprare', exact: true }).click()
  await expect(row(page, 'Un libro di viaggi')).toBeVisible()
  await expect(row(page, 'Lego Technic')).toHaveCount(0)
  await page.getByRole('button', { name: '✕ Azzera' }).click()

  // Regalato = done: moves to the done section, the flag toggle goes away.
  await page.getByRole('button', { name: 'Segna Lego Technic come regalato' }).click()
  await expect(page.getByText('Regalati · 1')).toBeVisible()
  await expect(page.getByText('Da regalare · 1')).toBeVisible()
  await expect(bought).toHaveCount(0)

  // People manager: rename, then delete removes the person from the ideas.
  await page.getByRole('button', { name: 'Persone', exact: true }).click()
  const sheet = page.getByRole('dialog', { name: 'Persone' })
  const marco = sheet.getByRole('textbox', { name: 'Nome di Marco' })
  await marco.fill('Marco R.')
  await marco.press('Enter')
  await expect(sheet.getByRole('textbox', { name: 'Nome di Marco R.' })).toBeVisible()
  await sheet.getByRole('button', { name: 'Elimina Anna' }).click()
  await page.getByRole('button', { name: 'Elimina', exact: true }).click()
  await expect(page.getByText(/Eliminata Anna da 1 idea/)).toBeVisible()
  await expect(row(page, 'Lego Technic')).not.toContainText('Anna')
  await expect(row(page, 'Un libro di viaggi')).toContainText('Marco R.')

  await context.setOffline(true)
  await page.reload()
  await expect(page.getByText('Regalati · 1')).toBeVisible()
  await expect(row(page, 'Lego Technic')).toContainText('Natale')
  await expect(row(page, 'Un libro di viaggi')).toContainText('Marco R.')
  await expect(row(page, 'Un libro di viaggi')).toContainText('Compleanno')
  await expect(page.getByRole('button', { name: 'Comprato: Un libro di viaggi' })).toHaveAttribute(
    'aria-pressed',
    'false',
  )
})
