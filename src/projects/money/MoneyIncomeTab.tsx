import { useState } from 'react'
import { useListParams } from '../../lib/listState'
import { Card } from '../../components/Card'
import { euro } from './moneyStats'
import { foldSmall, type Group, type SpendNode } from './moneyGroups'
import type { CategoryRow } from './moneyStats'
import { scopeLabel, type TxScope } from './txView'
import { MUTED } from '../../components/text'
import { colorize, ROW } from './moneyStyle'
import { Donut, SliceList } from './MoneyDonut'
import { MoneyCategoryRow } from './MoneyCategoryRow'

// Entrate tab of the month and year views: donut per source. RV13: a Need/Want category that took in more than it
// spent is a refund, not a pay: the tab says how much of the total that is.

export function IncomeTab({
  rows,
  groups,
  scope,
}: {
  rows: readonly CategoryRow[]
  groups: ReadonlyMap<string, Group>
  scope: TxScope
}) {
  const [active, setActive] = useState<number | null>(null)
  const [params, change] = useListParams()
  const openCat = params.get('cat')
  const nodes: SpendNode[] = rows
    .filter((r) => r.value > 0)
    .map((r) => ({
      id: r.category,
      label: r.category,
      value: r.value,
      budget: null,
      over: 0,
      children: [],
    }))
  if (nodes.length === 0)
    return (
      <Card>
        <p className={MUTED}>Nessuna entrata in {scopeLabel(scope)}.</p>
      </Card>
    )
  const slices = colorize(foldSmall(nodes), 1)
  const total = nodes.reduce((a, n) => a + n.value, 0)
  const refunds = nodes.reduce((a, n) => {
    const uber = groups.get(n.id)?.uber
    return uber === 'need' || uber === 'want' ? a + n.value : a
  }, 0)
  return (
    <Card data-testid="money-income">
      {refunds > 0 && (
        <p className={`mb-2 ${MUTED}`} data-testid="money-refunds">
          {euro(total)}, di cui rimborsi {euro(refunds)}
        </p>
      )}
      <div className="flex flex-col items-center gap-4 sm:flex-row">
        <Donut slices={slices} total={total} title="Entrate" active={active} onHover={setActive} onPick={() => {}} />
        <SliceList
          slices={slices}
          total={total}
          active={active}
          onHover={setActive}
          row={(s, _i, body) =>
            s.node.id === '__altro__' ? (
              <div className={ROW}>{body}</div>
            ) : (
              <MoneyCategoryRow
                category={s.node.id}
                scope={scope}
                open={openCat === s.node.id}
                onToggle={() => change({ cat: openCat === s.node.id ? null : s.node.id })}
              >
                {body}
              </MoneyCategoryRow>
            )
          }
        />
      </div>
      <p className={`mt-2 ${MUTED}`}>
        Tocca una categoria per le sue transazioni {'month' in scope ? 'del mese' : "dell'anno"}; il grafico in fondo
        alla riga apre il suo storico.
      </p>
      <p className={`mt-2 ${MUTED}`}>
        Una categoria che {'month' in scope ? 'nel mese' : "nell'anno"} incassa più di quanto spende (es. Dudexpress)
        conta qui; {'month' in scope ? 'nei mesi' : 'negli anni'} in cui spende, è tra le spese.
      </p>
    </Card>
  )
}
