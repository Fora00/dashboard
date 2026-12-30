import { LinkRow } from './LinkRow'

/** This month's budgets as one line (money's own reader, useBudgetSummary); nothing when every budget is fine. */
export function BudgetRow({ budget }: { budget: { text: string; date: string } | null }) {
  if (!budget) return null
  return (
    <LinkRow
      project="money"
      title="💶 Budget"
      summary={
        <>
          <span className="block truncate">{budget.text}</span>
          <span className="block truncate">{budget.date}</span>
        </>
      }
    />
  )
}
