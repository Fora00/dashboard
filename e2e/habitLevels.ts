import type { Locator } from '@playwright/test'

/** Precise levels are required to save a habit (owner 2026-12-02): fill Pieno 30 min and Minimo 10 min.
 *  For a daily single habit (every day, one tap): multi-tap and weekly habits pick their Minimo as chips
 *  ("Minimo al giorno" / "Minimo a settimana", HB1c). */
export async function fillLevels(form: Locator) {
  await form.getByLabel('Pieno: quantità').fill('30')
  await form.getByLabel('Pieno: unità').fill('min')
  await form.getByLabel('Minimo: quantità').fill('10')
  await form.getByLabel('Minimo: unità').fill('min')
}
