import { useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { FOCUS_RING } from '../../components/focus'
import { PageHeader } from '../../components/PageHeader'
import { MUTED } from '../../components/text'
import {
  ALLERGEN_LABELS,
  CATEGORY_LABELS,
  foodById,
  inSeasonNow,
  monthRanges,
  portionKcal,
  seasonOf,
  STORAGE_LABELS,
} from './foods'
import { BAR_PARTS, MAX_COMPARE } from './glossarioKit'

// Compare 2-3 foods side by side (CU8): /cucina/glossario/confronta?ids=a,b,c.

const TH = 'border-b border-slate-200 p-2 text-left align-top font-semibold dark:border-slate-700'
const TD = 'border-b border-slate-100 p-2 align-top dark:border-slate-800'
const STICKY = 'sticky left-0 z-10 bg-white dark:bg-slate-950'

function CompareRow({ label, cells }: { label: string; cells: ReactNode[] }) {
  return (
    <tr>
      <th scope="row" className={`${TH} ${STICKY} min-w-24 text-xs`}>
        {label}
      </th>
      {cells.map((c, i) => (
        <td key={i} className={`${TD} min-w-40`}>
          {c}
        </td>
      ))}
    </tr>
  )
}

export function GlossarioConfronto() {
  const [params] = useSearchParams()
  const [now] = useState(() => new Date().getMonth() + 1)
  const foods = (params.get('ids') ?? '')
    .split(',')
    .map((id) => foodById(id))
    .filter((f) => f !== undefined)
    .slice(0, MAX_COMPARE)
  const back = { to: '/cucina/glossario', label: 'Glossario' }

  if (foods.length < 2) {
    return (
      <div>
        <PageHeader emoji="⚖️" title="Confronto" back={back} />
        <p className="text-sm">Scegli almeno due alimenti da confrontare.</p>
        <Link
          to="/cucina/glossario"
          className={`mt-2 inline-flex min-h-10 items-center text-sm underline ${FOCUS_RING}`}
        >
          Torna al glossario
        </Link>
      </div>
    )
  }

  const dash = <span className={MUTED}>—</span>
  return (
    <div>
      <PageHeader emoji="⚖️" title="Confronto" subtitle={foods.map((f) => f.name).join(' · ')} back={back} />
      <div className="overflow-x-auto" data-testid="compare-scroll">
        <table className="w-full border-separate border-spacing-0 text-sm" data-testid="compare-table">
          <thead>
            <tr>
              <th className={`${TH} ${STICKY}`} scope="col">
                <span className="sr-only">Voce</span>
              </th>
              {foods.map((f) => (
                <th key={f.id} scope="col" className={`${TH} min-w-40`} data-testid="compare-col">
                  <Link
                    to={`/cucina/glossario/${f.id}`}
                    className={`inline-flex min-h-10 items-center gap-1 ${FOCUS_RING}`}
                  >
                    <span className="text-xl" aria-hidden="true">
                      {f.emoji}
                    </span>
                    {f.name}
                  </Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <CompareRow label="Categoria" cells={foods.map((f) => CATEGORY_LABELS[f.category])} />
            <CompareRow
              label="Prezzo"
              cells={foods.map((f) => (
                <span key={f.id} aria-label={`fascia ${f.priceBand} di 3`}>
                  {'€'.repeat(f.priceBand)}
                </span>
              ))}
            />
            <CompareRow
              label="Stagione"
              cells={foods.map((f) => {
                const m = seasonOf(f)
                return m ? (
                  <span key={f.id}>
                    {monthRanges(m)}
                    {inSeasonNow(f, now) && ' 🌱'}
                  </span>
                ) : (
                  dash
                )
              })}
            />
            <CompareRow
              label="Energia (100 g)"
              cells={foods.map((f) => (f.nutrition ? <b key={f.id}>{f.nutrition.kcal} kcal</b> : dash))}
            />
            {BAR_PARTS.map((p) => (
              <CompareRow
                key={p.key}
                label={p.label}
                cells={foods.map((f) => (f.nutrition ? `${f.nutrition[p.key]} g` : dash))}
              />
            ))}
            <CompareRow
              label="Porzione"
              cells={foods.map((f) => {
                const n = f.nutrition
                if (!n?.portion) return dash
                const pk = portionKcal(n)
                return `${n.portion}${pk !== null ? ` (~${pk} kcal)` : ''}`
              })}
            />
            <CompareRow
              label="Cotture"
              cells={foods.map((f) => (
                <ul key={f.id} className="space-y-1">
                  {f.cucina.methods.map((m) => (
                    <li key={m.name}>
                      {m.name}
                      {m.time && <span className={MUTED}> · {m.time}</span>}
                    </li>
                  ))}
                </ul>
              ))}
            />
            <CompareRow
              label="Conservazione"
              cells={foods.map((f) => (
                <ul key={f.id} className="space-y-1">
                  {f.conserva.places.map((p) => (
                    <li key={p.where}>
                      <span className="font-medium">{STORAGE_LABELS[p.where]}</span>
                      <span className={MUTED}> · {p.lasts}</span>
                    </li>
                  ))}
                </ul>
              ))}
            />
            <CompareRow
              label="Allergeni"
              cells={foods.map((f) =>
                f.allergens && f.allergens.length > 0 ? f.allergens.map((a) => ALLERGEN_LABELS[a]).join(', ') : dash,
              )}
            />
          </tbody>
        </table>
      </div>
    </div>
  )
}
