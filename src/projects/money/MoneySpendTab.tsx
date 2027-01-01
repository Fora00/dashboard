import { useMemo, useState } from 'react'
import { useListParams } from '../../lib/listState'
import { Card } from '../../components/Card'
import { FOCUS_RING } from '../../components/focus'
import { foldSmall, spendTree, type Group, type SpendNode } from './moneyGroups'
import type { CategoryRow } from './moneyStats'
import { scopeLabel, type TxScope } from './txView'
import { MUTED } from '../../components/text'
import { colorize, ROW } from './moneyStyle'
import { Donut, SliceList } from './MoneyDonut'
import { MoneyCategoryRow } from './MoneyCategoryRow'

// Spese tab of the month and year views: donut Need/Want → macro → category.
// The level (?dove=, ids joined by /) and the open category (?cat=) are in the URL.

export function SpendTab({
  rows,
  groups,
  scope,
  onBudget,
  left,
}: {
  rows: readonly CategoryRow[]
  groups: ReadonlyMap<string, Group>
  scope: TxScope
  /** MO25: the month view's Budget button in an open category row. */
  onBudget?: ((category: string) => void) | undefined
  /** One month: the word for what is left of a category's budget. */
  left?: 'restano' | 'avanzati' | undefined
}) {
  const tree = useMemo(() => spendTree(rows, groups), [rows, groups])
  const [params, change] = useListParams()
  const path = (params.get('dove') ?? '').split('/').filter(Boolean).map(decodeURIComponent)
  const goTo = (ids: readonly string[]) => change({ dove: ids.map(encodeURIComponent).join('/'), cat: null })
  const [active, setActive] = useState<number | null>(null)
  const openCat = params.get('cat')
  // Tapping "Altro" unfolds the level: every item gets its own slice and row.
  const [showAll, setShowAll] = useState(false)
  // Walk the path; a level that no longer exists (other month) falls back to the top.
  let level: SpendNode[] = tree
  const names: string[] = []
  for (const id of path) {
    const next = level.find((n) => n.id === id)
    if (!next) break
    names.push(next.label)
    level = next.children
  }
  const depth = names.length
  if (tree.length === 0)
    return (
      <Card>
        <p className={MUTED}>Nessuna spesa in {scopeLabel(scope)}.</p>
      </Card>
    )
  const folded = foldSmall(level)
  const unfolded = showAll && folded.length < level.length
  const slices = colorize(unfolded ? level : folded, depth)
  const total = level.reduce((a, n) => a + n.value, 0)
  const title = depth === 0 ? 'Tutte le spese' : names[depth - 1]!
  const go = (n: SpendNode) => {
    setActive(null)
    if (n.id === '__altro__') return setShowAll(true)
    if (depth >= 2) return
    setShowAll(false)
    goTo([...path.slice(0, depth), n.id])
  }
  return (
    <Card data-testid="money-spend">
      <div className="mb-2 flex flex-wrap items-center gap-1 text-sm">
        {['Tutte', ...names].map((n, i) =>
          i === depth ? (
            <b key={i} className="px-1">
              {n}
            </b>
          ) : (
            <span key={i} className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setShowAll(false)
                  goTo(path.slice(0, i))
                }}
                className={`min-h-9 rounded-full bg-slate-100 px-3 dark:bg-slate-800 ${FOCUS_RING}`}
              >
                {n}
              </button>
              <span className="text-slate-400" aria-hidden>
                ›
              </span>
            </span>
          ),
        )}
      </div>
      <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
        <Donut
          slices={slices}
          total={total}
          title={title}
          active={active}
          onHover={setActive}
          onPick={(i) => go(slices[i]!.node)}
        />
        <SliceList
          slices={slices}
          total={total}
          active={active}
          onHover={setActive}
          left={left}
          shareOf={depth === 0 ? undefined : `di ${title}`}
          row={(s, _i, body) =>
            s.node.id === '__altro__' ? (
              <button
                type="button"
                onClick={() => go(s.node)}
                className={ROW}
                aria-label={`Altro: mostra tutte le ${s.node.children.length} voci`}
              >
                {body}
              </button>
            ) : depth >= 2 ? (
              <MoneyCategoryRow
                category={s.node.id}
                scope={scope}
                open={openCat === s.node.id}
                onToggle={() => change({ cat: openCat === s.node.id ? null : s.node.id })}
                onBudget={onBudget}
              >
                {body}
              </MoneyCategoryRow>
            ) : (
              <button type="button" onClick={() => go(s.node)} className={ROW}>
                {body}
              </button>
            )
          }
        />
      </div>
      {unfolded && (
        <button
          type="button"
          onClick={() => {
            setActive(null)
            setShowAll(false)
          }}
          className={`mt-2 min-h-10 rounded-full bg-slate-100 px-4 text-sm dark:bg-slate-800 ${FOCUS_RING}`}
        >
          Meno: raggruppa le più piccole in Altro
        </button>
      )}
      {depth === 0 && tree.some((n) => n.id === 'none') && (
        <p className={`mt-2 ${MUTED}`}>
          «Fuori da Need/Want»: uscite di macro senza uber (es. Investimenti) e categorie senza macro («Da assegnare»).
          La mappa è in ~/life (money/data/category-macros.tsv); arriva con il prossimo link.
        </p>
      )}
      <p className={`mt-2 ${MUTED}`}>
        {depth < 2
          ? 'Tocca una fetta o una riga per scendere di livello.'
          : `Tocca una categoria per le sue transazioni ${'month' in scope ? 'del mese' : "dell'anno"}; il grafico in fondo alla riga apre il suo storico.`}
      </p>
    </Card>
  )
}
