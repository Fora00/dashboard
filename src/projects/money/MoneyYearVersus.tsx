import { useMemo, useState } from 'react'
import { Card } from '../../components/Card'
import { MUTED } from '../../components/text'
import { dateKey } from './findRecurring'
import { groupIndex } from './moneyGroups'
import { addMonths, availableMonths, monthLabel, shortMonth } from './moneyPeriod'
import { categoryRows, type Line } from './moneyStats'
import { YearChangesRow } from './MoneyYearExtras'
import { spendTx } from './recurring'
import { useMoneyStatus } from './moneyStatus'
import { useMoneyTransactions } from './useMoneyRows'
import { spanTx } from './yearChanges'
import { kindIndex, spanLines, yearComparison, yearSpan, type YearCompare, type YearSpan } from './yearView'

/** A year against the same span of the year before: what changed per category, then its payees (MO24). */
export function YearVersus({ year, lines }: { year: number; lines: readonly Line[] }) {
  const [now] = useState(() => new Date())
  const status = useMoneyStatus()
  const asOf = status?.asOf
  const span = useMemo(() => yearSpan(year, availableMonths(lines), now, asOf), [year, lines, now, asOf])
  const tx = useMoneyTransactions(`${year - 1}-01`, `${year}-12`)
  // The month in progress a year before is counted to the day the data reaches, from its transactions.
  const cmp = useMemo(() => {
    if (tx === undefined) return undefined
    const prevMonth = span.day === null ? null : addMonths(span.to, -12)
    return yearComparison(
      lines,
      tx.filter((t) => t.month === prevMonth),
      span,
    )
  }, [lines, tx, span])
  const changeTx = useMemo(() => {
    if (tx === undefined) return undefined
    const ubers = new Map([...groupIndex(lines)].map(([c, g]) => [c, g.uber]))
    return spanTx(spendTx(tx, dateKey(now), kindIndex(lines), ubers), span)
  }, [tx, lines, now, span])
  const spendRows = (ls: readonly Line[]) => [...categoryRows(ls, 'spend', null), ...categoryRows(ls, 'oneoff', null)]
  if (!cmp || !status) return null
  return (
    <Card className="!p-0">
      <YearChangesRow
        key={year}
        year={year}
        cur={spendRows(spanLines(lines, span.from, span.to))}
        prev={spendRows(cmp.lines)}
        tx={changeTx}
        note={<SpanNote span={span} cmp={cmp} now={now} />}
      />
    </Card>
  )
}

/** What the changes cover and what they are compared with, in words. */
function SpanNote({ span, cmp, now }: { span: YearSpan; cmp: YearCompare; now: Date }) {
  const prev = span.year - 1
  const what = !span.inProgress
    ? `Anno intero, confrontato con il ${prev}.`
    : span.day !== null
      ? `Da gennaio al ${span.day} ${shortMonth(span.to)}${span.day === now.getDate() ? ' (oggi)' : ' (dati fino a lì)'}, confrontato con lo stesso periodo del ${prev}.`
      : `Da gennaio a ${shortMonth(span.to)} (l'ultimo mese con dati), confrontato con lo stesso periodo del ${prev}.`
  return (
    <div className="space-y-0.5" data-testid="money-year-compare">
      <p className={MUTED}>{what}</p>
      {cmp.covered < cmp.length && (
        <p className={MUTED}>
          Il {prev} ha dati solo per {cmp.covered} {cmp.covered === 1 ? 'mese' : 'mesi'} su {cmp.length}.
        </p>
      )}
      {cmp.partial && (
        <p className={MUTED} data-testid="money-year-partial">
          {cmp.partial.source === 'tx'
            ? `${monthLabel(cmp.partial.month)} contato fino al ${cmp.partial.day}, dalle transazioni.`
            : `${monthLabel(cmp.partial.month)} contato per intero: nessuna transazione importata per quel mese.`}
        </p>
      )}
    </div>
  )
}
