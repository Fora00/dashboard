import { expect, test } from '@playwright/test'

// UR1: Life is two tabs, Oggi and Settimana. Local-first, signed out.

function thisMonday(): string {
  const d = new Date()
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

test('Life: Oggi and Settimana, closed rows, Riordina in the menu', async ({ page }) => {
  const main = page.getByRole('main')

  // Oggi works without a week plan.
  await page.goto('#/life')
  await expect(main.getByRole('tab', { name: 'Oggi' })).toHaveAttribute('aria-selected', 'true')
  await expect(main.getByRole('heading', { name: /Focus di oggi/ })).toBeVisible()
  await main.getByRole('tab', { name: 'Settimana' }).click()
  await expect(main.getByText('Nessun piano per questa settimana')).toBeVisible()

  // A saved week opens on its tab.
  const plan = {
    version: 1,
    week: thisMonday(),
    focus: [{ id: 'f1', title: 'Tab focus' }],
    rules: ['Tab rule'],
    tasks: [],
    trackers: [],
    sundayCheck: [],
    checkins: [],
    playbook: { section: 'Calm', practice: 'Tab practice' },
    engines: { attention: { mind: 60, system: 40 }, lens: 'mind', lensNote: '' },
  }
  await page.goto('#/life/import')
  await page.getByLabel('JSON della settimana').fill(JSON.stringify(plan))
  await page.getByRole('button', { name: /^Salva/ }).click()
  await expect(page).toHaveURL(/#\/life\?vista=settimana$/)
  await expect(main.getByText('Tab focus')).toBeVisible()

  // Second-order sections are closed until asked, and remember it.
  const rules = main.getByRole('button', { name: /Regole/ })
  await expect(rules).toHaveAttribute('aria-expanded', 'false')
  await rules.click()
  await expect(main.getByText('Tab rule')).toBeVisible()
  await page.reload()
  await expect(main.getByText('Tab rule')).toBeVisible()

  // Riordina lives in the ⋯ menu.
  await main.getByRole('button', { name: 'Altro' }).click()
  await page.getByRole('menuitem', { name: 'Riordina la settimana' }).click()
  await expect(main.getByRole('button', { name: 'Sposta giù' }).first()).toBeVisible()
  await main.getByRole('button', { name: 'Fatto', exact: true }).click()
  await expect(main.getByRole('button', { name: 'Sposta giù' })).toHaveCount(0)

  // The mini habit is ticked in Oggi.
  await main.getByRole('tab', { name: 'Oggi' }).click()
  await main.getByRole('button', { name: /Mini abitudine/ }).click()
  await main.getByRole('button', { name: 'Fatto', exact: true }).click()
  await expect(main.getByRole('button', { name: /Mini abitudine/ })).toBeVisible()
  await expect(main.getByRole('button', { name: 'Fatto', exact: true })).toHaveAttribute('aria-pressed', 'true')

  // Today's meals are one line in Oggi, and no longer in Settimana.
  await expect(main.getByRole('link', { name: /Pasti di oggi/ })).toContainText('ancora niente')
  await main.getByRole('tab', { name: 'Settimana' }).click()
  await expect(main.getByText('Tab focus')).toBeVisible()
  await expect(main.getByRole('link', { name: /Pasti|Cibo/ })).toHaveCount(0)

  // Editing the week by hand keeps its lens; the plan's shares are another week's and never show (RV10).
  await page.goto(`#/life/edit?week=${plan.week}`)
  await page.getByRole('button', { name: 'Salva', exact: true }).click()
  await page.getByRole('button', { name: 'Conferma' }).click()
  await expect(page.getByTestId('week-glance')).toHaveAccessibleName(/engine nessun dato; lente Mind/)
})

test('Oggi: yesterday’s focus lines can be closed the day after, in the Ieri tab', async ({ page }) => {
  const main = page.getByRole('main')
  const tab = main.getByRole('tab', { name: /^Ieri/ })
  const yesterday = main.getByRole('region', { name: 'Focus di ieri' })
  const add = async (text: string) => {
    const field = main.getByPlaceholder(/Aggiungi \(! = urgente/)
    await field.fill(text)
    await field.press('Enter')
    await expect(main.getByRole('button', { name: `Annulla: ${text.replace(/^[!~]/, '')}`, exact: true })).toBeVisible()
  }
  await page.clock.setFixedTime(new Date(2026, 9, 6, 10))
  await page.goto('#/life')
  for (const line of ['Open one', 'Done one', 'Again today', '~Late one']) await add(line)
  await main.getByRole('button', { name: 'Done one', exact: true }).click()
  await expect(main.getByText('1/3')).toBeVisible()
  await expect(tab).toHaveText('Ieri')

  await page.clock.setFixedTime(new Date(2026, 9, 7, 10))
  await page.reload()
  await expect(tab).toHaveText('Ieri · 2')
  await add('Again today')
  await expect(tab).toHaveText('Ieri · 1')
  await tab.click()
  await expect(page).toHaveURL(/vista=ieri$/)
  await expect(yesterday.getByRole('listitem')).toHaveCount(4)
  await yesterday.getByRole('button', { name: 'Open one', exact: true }).click()
  await expect(tab).toHaveText('Ieri')

  // Still there after a reload, so a wrong tap can be undone.
  await page.reload()
  await yesterday.getByRole('button', { name: '✓ Open one', exact: true }).click()
  await expect(tab).toHaveText('Ieri · 1')
})

test('a week is prepared on Sunday and closed on Monday, with yesterday’s mini habit', async ({ page }) => {
  const main = page.getByRole('main')
  await page.clock.setFixedTime(new Date(2026, 9, 11, 10)) // a Sunday
  await page.goto('#/life/import')
  await page.getByLabel('JSON della settimana').fill(
    JSON.stringify({
      version: 1,
      week: '2026-10-05',
      focus: [{ id: 'f1', title: 'Left open' }],
      rules: ['Kept rule'],
      tasks: [],
      trackers: [],
      sundayCheck: [],
      checkins: [],
      playbook: { section: 'S', practice: 'Practice', minimo: 'little', pieno: 'full' },
    }),
  )
  await page.getByRole('button', { name: /^Salva/ }).click()
  await expect(page).toHaveURL(/vista=settimana$/)

  // Next week from the phone, on the weekend: the unfinished focus comes with one tap.
  await main.getByRole('button', { name: 'Prepara', exact: true }).click()
  await main.getByRole('button', { name: 'Riporta: Left open' }).click()
  await expect(main.getByText(/1\/3 focus/)).toBeVisible()

  await page.clock.setFixedTime(new Date(2026, 9, 12, 10)) // Monday
  await page.goto('#/life?vista=ieri')
  await page.reload()
  await main.getByRole('button', { name: /Mini abitudine/ }).click()
  await main.getByRole('button', { name: /Minimo/ }).click()
  await expect(main.getByRole('button', { name: '2026-10-11: minimo' })).toBeVisible()
  // A note typed after the tick saves itself, with no blur.
  await main.getByText('Perché e note').click()
  await main.getByLabel('Nota della mini abitudine').pressSequentially('evening note')
  await expect(main.getByText('2026-10-11: evening note')).toBeVisible()

  // The prepared week is the current one, with the carried line and the rules.
  await main.getByRole('tab', { name: 'Settimana' }).click()
  await expect(main.getByRole('button', { name: 'Left open', exact: true })).toBeVisible()
  await expect(main.getByRole('button', { name: /Regole/ })).toBeVisible()

  // Last week's focus can still be ticked on Monday.
  await main.getByRole('button', { name: 'Chiudi la settimana scorsa' }).click()
  const old = main.getByRole('button', { name: /^(✓ )?Left open$/ })
  await old.click()
  await expect(old).toHaveAttribute('aria-pressed', 'true')
})
