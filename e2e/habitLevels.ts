import type { Locator } from '@playwright/test'

/** Precise levels are required to save a habit (owner 2026-12-02): fill Pieno 30 min and Minimo 10 min. */
export async function fillLevels(form: Locator) {
  await form.getByLabel('Pieno: quantità').fill('30')
  await form.getByLabel('Pieno: unità').fill('min')
  await form.getByLabel('Minimo: quantità').fill('10')
  await form.getByLabel('Minimo: unità').fill('min')
}
