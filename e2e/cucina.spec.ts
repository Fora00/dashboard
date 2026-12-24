import { expect, test } from '@playwright/test'

test('Cucina: the three sections are one tap apart; a product opens its food page', async ({ page }) => {
  await page.goto('#/cucina')
  const nav = page.getByRole('navigation', { name: 'Sezioni di Cucina' })
  await page.getByTestId('product').getByRole('link').first().click()
  await expect(page).toHaveURL(/#\/cucina\/glossario\/.+/)

  await page.goto('#/cucina')
  await nav.getByRole('link', { name: 'Glossario' }).click()
  await page.getByRole('button', { name: 'Filtri' }).click()
  await page.getByRole('button', { name: /Confronta/ }).click()
  await expect(page.getByTestId('compare-bar')).toBeVisible()

  await nav.getByRole('link', { name: 'Tecniche' }).click()
  // By name: the Glossario's own search box is still there until the page changes.
  const search = page.getByRole('searchbox', { name: 'Cerca una tecnica o una parola' })
  await expect(search).toBeVisible()
  await expect(page.getByTestId('lesson-card')).toHaveCount(0)
  await search.fill('brunoise')
  await expect(page.getByTestId('lesson-card').first()).toBeVisible()
})

test('Ricettario: a dish enters the Menu once made, its ingredients open the glossary, a new one takes its place', async ({
  page,
}) => {
  await page.goto('#/cucina/ricettario')
  const add = async (name: string) => {
    await page.getByRole('textbox', { name: 'Nuovo piatto' }).fill(name)
    await page.getByRole('combobox', { name: 'Portata' }).selectOption('dolce')
    await page.getByRole('button', { name: 'Aggiungi' }).click()
    await expect(page.getByRole('heading', { name })).toBeVisible()
  }
  await add('Torta di prova')
  const enter = page.getByRole('button', { name: 'Metti nel Menu' })
  await expect(enter).toBeDisabled()
  await page.getByRole('button', { name: 'Modifica' }).click()
  await page.getByLabel('Ingredienti').fill('3 uova\n200 g di farina')
  await page.getByLabel('Da dove viene').fill('Un libro')
  await page.getByRole('button', { name: 'Salva' }).click()
  await expect(page.getByTestId('recipe-source')).toContainText('Un libro')
  await expect(page.getByTestId('ingredient')).toHaveCount(2)
  await expect(page.getByTestId('recipe-macros')).toContainText(/[1-9]\d* kcal/)
  await page.getByRole('button', { name: 'Fatto, voto 4 su 5' }).click()
  await expect(page.getByTestId('cook')).toHaveCount(1)
  await enter.click()
  await expect(page.getByTestId('recipe-menu')).toContainText('Nel Menu dal')

  await page.getByTestId('ingredient').getByRole('link', { name: /Uova/ }).click()
  await expect(page.getByTestId('food-recipes')).toContainText('Torta di prova')

  await page.goto('#/cucina/ricettario')
  await expect(page.getByTestId('menu-dolce')).toContainText('Torta di prova')
  await add('Budino di prova')
  await page.getByRole('switch', { name: 'L’ho fatto io' }).click()
  await enter.click()
  await page.getByRole('button', { name: 'Sostituisci' }).click()
  await page.goto('#/cucina/ricettario')
  await expect(page.getByTestId('menu-dolce')).toContainText('Budino di prova')
  await expect(page.getByTestId('menu-dolce')).not.toContainText('Torta di prova')
})
