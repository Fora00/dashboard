import { expect, test } from '@playwright/test'

// Resume where you were: reopening the app at its start url (what iOS does
// after closing it in the background or activating an update) goes back to
// the last page; a url with its own route keeps it.

test('reopening the app without a route goes back to the last page', async ({ page }) => {
  await page.goto('#/habits')
  await expect(page.getByRole('button', { name: /New habit/ })).toBeVisible()
  await page.goto('./')
  await expect(page).toHaveURL(/#\/habits$/)
  await expect(page.getByRole('button', { name: /New habit/ })).toBeVisible()

  await page.goto('#/')
  await page.goto('./')
  await expect(page).not.toHaveURL(/#\/habits/)
})
