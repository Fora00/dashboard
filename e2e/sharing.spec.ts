import { expect, test } from '@playwright/test'

test('signed out, sharing shows no guest controls', async ({ page }) => {
  await page.goto('#/sharing')
  await expect(page.getByRole('heading', { name: 'Sharing' })).toBeVisible()
  await expect(page.getByRole('button', { name: /Invita/ })).toHaveCount(0)
})
