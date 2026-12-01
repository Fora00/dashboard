// Text of a money habit's week (M3, habitMoney.ts) shared by the Habits views
// and the Life exports. No imports: the Life model is also loaded by plain
// node (scripts/life-link.ts), so this file must stay dependency-free.

/** One category of a money week, as the text needs it (habitMoney.ts MoneyCatWeek). Cents. */
export interface MoneyCatText {
  category: string
  limit: number | null
  from: 'habit' | 'budget' | null
  spent: number | null
  allowed: number
  over: number
}

/** "€62" / "€62.50": cents as euros, no decimals when whole. */
export function euros(cents: number): string {
  const sign = cents < 0 ? '-' : ''
  const abs = Math.abs(cents)
  return `${sign}€${abs % 100 === 0 ? String(abs / 100) : (abs / 100).toFixed(2)}`
}

/**
 * The categories as export text, like the app-limits lines:
 * "Cat A €312 vs €250 allowed (12/30 of €900 budget): +€62 over; Cat B not in Soldi (no evidence)".
 */
export function moneyCatsText(
  e: { day: number; days: number; cats: readonly MoneyCatText[] },
  onlyOver = false,
): string {
  return e.cats
    .filter((c) => !onlyOver || c.over > 0)
    .map((c) => {
      if (c.spent === null) return `${c.category} not in Soldi (no evidence)`
      if (c.limit === null) return `${c.category} ${euros(c.spent)}, no budget in Soldi (no evidence)`
      const of = `${e.day}/${e.days} of ${euros(c.limit)}${c.from === 'budget' ? ' budget' : ''}`
      return `${c.category} ${euros(c.spent)} vs ${euros(c.allowed)} allowed (${of})${c.over ? `: +${euros(c.over)} over` : ''}`
    })
    .join('; ')
}
