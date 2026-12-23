import { expect, test } from '@playwright/test'

// Strumenti (/strumenti), signed out: each tool row opens its tool and has its own share button.

test('a tool row opens the tool', async ({ page }) => {
  await page.goto('#/strumenti')
  await expect(page.getByRole('button', { name: 'Condividi il link di Zine' })).toBeVisible()
  await page
    .getByRole('link', { name: /Local Transfer/ })
    .last()
    .click()
  await expect(page).toHaveURL(/#\/local-transfer$/)
})
