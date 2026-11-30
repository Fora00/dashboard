import { expect, test } from '@playwright/test'

// ListPage (D1): Todo and Book/Boardgame Ideas are configs of one page. Signed
// out, against Dexie only: add, done split + Clear done with Undo (Todo),
// notes + editable title + delete with Undo (Ideas).

test('todo: mark done, clear done, undo', async ({ page }) => {
  // The row's name gains the circle's "✓" once done.
  const todoRow = (text: string) => page.getByRole('button', { name: new RegExp(`^(✓ )?${text}$`) })
  await page.goto('#/todo')
  const input = page.getByRole('textbox', { name: 'Add a todo' })
  for (const text of ['post the letter', 'water the plants']) {
    await input.fill(text)
    await page.getByRole('button', { name: 'Add', exact: true }).click()
    await expect(todoRow(text)).toBeVisible()
  }
  await expect(page.getByText('Open · 2')).toBeVisible()

  await todoRow('post the letter').click()
  await expect(todoRow('post the letter')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText('Open · 1')).toBeVisible()
  await expect(page.getByText('Done · 1')).toBeVisible()

  await page.getByRole('button', { name: 'Clear done' }).click()
  await expect(page.getByText('Cleared 1 done todo · Undo')).toBeVisible()
  await expect(todoRow('post the letter')).toHaveCount(0)

  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(todoRow('post the letter')).toBeVisible()
  await expect(page.getByText('Done · 1')).toBeVisible()
})

test('book ideas: notes, title edit, delete and undo survive a reload', async ({ page }) => {
  await page.goto('#/book-ideas')
  await expect(page.getByText('No book ideas yet')).toBeVisible()

  await page.getByRole('textbox', { name: 'Add a book idea' }).fill('A lighthouse keeper')
  await page.getByRole('button', { name: 'Add', exact: true }).click()

  const row = page.getByRole('button', { name: /^A lighthouse keeper/ })
  await row.click()
  await expect(row).toHaveAttribute('aria-expanded', 'true')
  await page.getByRole('textbox', { name: 'Notes for A lighthouse keeper' }).fill('set on a   windy island')
  await page.getByRole('textbox', { name: 'Title of A lighthouse keeper' }).fill('The last lighthouse keeper')
  await page.getByRole('textbox', { name: 'Title of A lighthouse keeper' }).blur()

  const renamed = page.getByRole('button', { name: /^The last lighthouse keeper/ })
  await renamed.click()
  await expect(renamed).toHaveAttribute('aria-expanded', 'false')
  // The collapsed row previews the notes on one line, whitespace collapsed.
  await expect(page.getByText('set on a windy island')).toBeVisible()

  await page.reload()
  await expect(page.getByText('set on a windy island')).toBeVisible()

  await page.getByRole('button', { name: 'Delete The last lighthouse keeper' }).click()
  await expect(page.getByText('No book ideas yet')).toBeVisible()
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByRole('button', { name: /^The last lighthouse keeper/ })).toBeVisible()
})

test('boardgame ideas renders its empty list', async ({ page }) => {
  await page.goto('#/boardgame-ideas')
  await expect(page.getByText('No boardgame ideas yet')).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'Add a boardgame idea' })).toBeVisible()
})
