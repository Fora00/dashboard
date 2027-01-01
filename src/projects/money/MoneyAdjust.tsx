import { Card } from '../../components/Card'
import { SectionTitle } from '../../components/SectionTitle'
import {
  ADJUST_CATEGORY,
  ADJUST_OK,
  ADJUST_WATCH,
  MONTHS_IT,
  adjustStatus,
  euro,
  outOf,
  type AdjustLevel,
  type Totals,
} from './moneyStats'
import { FoldRow } from './MoneyParts'
import { MoneyTxList } from './MoneyTxList'

// Soldi: the Gestione block. Gestione is the owner's reconciliation line
// (GreenBooks vs the real balances): months swing both ways because an entry
// lands in the wrong month, what matters is the net over the period against
// the money that went out. Violet is its own colour on this page (sky/orange
// are kept, the category bars are slate), and the level is always written in
// words too, never colour alone.

const LEVEL: Record<AdjustLevel, { mark: string; text: string; cls: string }> = {
  ok: { mark: '✓', text: 'nella norma', cls: 'text-emerald-700 dark:text-emerald-400' },
  watch: { mark: '!', text: 'da tenere d’occhio', cls: 'text-amber-700 dark:text-amber-400' },
  off: { mark: '✕', text: 'sballato: vale un controllo', cls: 'text-red-700 dark:text-red-400' },
}

const pct = (share: number) => `${(share * 100).toLocaleString('it-IT', { maximumFractionDigits: 1 })}%`
const signed = (cents: number) => `${cents > 0 ? '+' : ''}${euro(cents)}`

export function MoneyAdjust(props: {
  t: Totals
  ct: Totals | null
  compareLabel: string | null
  months: readonly string[]
  values: readonly (Totals | null)[]
  multiYear: boolean
  label: string
}) {
  const { t, ct, compareLabel, months, values, multiYear, label } = props
  const perMonth = months.map((m, i) => ({ m, v: values[i]?.adjust ?? 0 })).filter((x) => x.v !== 0)
  if (perMonth.length === 0 && t.adjust === 0) return null
  const status = adjustStatus(t)
  const gross = perMonth.reduce((s, x) => s + Math.abs(x.v), 0)
  const max = Math.max(1, ...perMonth.map((x) => Math.abs(x.v)))
  const tolerance = Math.round(outOf(t) * ADJUST_OK)
  const monthName = (m: string) => `${MONTHS_IT[Number(m.slice(5, 7)) - 1]}${multiYear ? ` ${m.slice(2, 4)}` : ''}`
  return (
    <section aria-label={ADJUST_CATEGORY}>
      <SectionTitle>
        {ADJUST_CATEGORY} · riallineamenti ({label})
      </SectionTitle>
      <Card className="border-l-4 border-l-violet-500 text-sm dark:border-l-violet-400" data-testid="money-adjust">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">netto del periodo</div>
            <div className="text-2xl font-semibold tabular-nums text-violet-700 dark:text-violet-300">
              {signed(t.adjust)}
            </div>
          </div>
          {status && (
            <div className={`text-right ${LEVEL[status.level].cls}`} data-testid="money-adjust-level">
              <div className="font-medium">
                {LEVEL[status.level].mark} {LEVEL[status.level].text}
              </div>
              <div className="text-xs">{pct(status.share)} delle uscite</div>
            </div>
          )}
        </div>
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          Nessuna preoccupazione entro ±{pct(ADJUST_OK)} delle uscite
          {tolerance > 0 ? ` (qui ±${euro(tolerance)})` : ''}; fino al {pct(ADJUST_WATCH)} da tenere d’occhio, oltre
          vale un controllo. Già contata nel messo da parte, non in entrate e uscite. I mesi si compensano tra loro
          (movimenti lordi {euro(gross)}): conta il netto.
          {compareLabel !== null && ct && ` ${compareLabel}: ${signed(ct.adjust)}.`}
        </p>
        {perMonth.length > 0 && (
          <ul className="mt-3 space-y-1" aria-label={`${ADJUST_CATEGORY} mese per mese`}>
            {perMonth.map(({ m, v }) => (
              <li key={m} className="grid grid-cols-[4.5rem_1fr_5rem] items-center gap-2 text-xs">
                <span className="text-slate-600 dark:text-slate-300">{monthName(m)}</span>
                <span className="relative h-2" aria-hidden="true">
                  <span className="absolute inset-y-0 left-1/2 w-px bg-slate-300 dark:bg-slate-600" />
                  <span
                    className="absolute inset-y-0 rounded-sm bg-violet-500 dark:bg-violet-400"
                    style={
                      v >= 0
                        ? { left: '50%', width: `${(v / max) * 50}%` }
                        : { right: '50%', width: `${(-v / max) * 50}%` }
                    }
                  />
                </span>
                <span className="text-right tabular-nums">{signed(v)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </section>
  )
}

/**
 * The month view's Gestione row (Mese, MoneyMonth.tsx): the shown month's net
 * and its Gestione transactions, then the year so far (January up to the shown
 * month) with its level, since single months swing and what counts is the net.
 * Hidden when neither the month nor the year so far has any Gestione.
 */
export function MoneyMonthAdjust(props: { month: string; t: Totals; ytd: Totals }) {
  const { month, t, ytd } = props
  if (t.adjust === 0 && ytd.adjust === 0) return null
  const status = adjustStatus(ytd)
  const upTo = MONTHS_IT[Number(month.slice(5, 7)) - 1]
  const tolerance = Math.round(outOf(ytd) * ADJUST_OK)
  return (
    <FoldRow
      title={ADJUST_CATEGORY}
      testId="money-month-adjust"
      tone={status?.level === 'off' ? 'bad' : status?.level === 'watch' ? 'warn' : undefined}
      summary={`${signed(ytd.adjust)} nell’anno${status ? ` · ${LEVEL[status.level].text.split(':')[0]}` : ''}`}
    >
      <div className="grid grid-cols-2 gap-3">
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">questo mese</div>
          <div
            className="text-xl font-semibold tabular-nums text-violet-700 dark:text-violet-300"
            data-testid="money-month-adjust-net"
          >
            {signed(t.adjust)}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            anno fino a {upTo} {month.slice(0, 4)}
          </div>
          <div
            className="text-xl font-semibold tabular-nums text-violet-700 dark:text-violet-300"
            data-testid="money-month-adjust-ytd"
          >
            {signed(ytd.adjust)}
          </div>
          {status && (
            <div className={`text-xs ${LEVEL[status.level].cls}`} data-testid="money-month-adjust-level">
              {LEVEL[status.level].mark} {LEVEL[status.level].text} · {pct(status.share)} delle uscite
            </div>
          )}
        </div>
      </div>
      <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
        I mesi si compensano tra loro: conta il netto dell’anno, nella norma entro ±{pct(ADJUST_OK)} delle uscite
        {tolerance > 0 ? ` (qui ±${euro(tolerance)})` : ''}. Già contata nel messo da parte.
      </p>
      {t.adjust !== 0 && (
        <div className="-mx-2 mt-2">
          <MoneyTxList id={`adjust-${month}`} scope={{ month }} category={ADJUST_CATEGORY} />
        </div>
      )}
    </FoldRow>
  )
}
