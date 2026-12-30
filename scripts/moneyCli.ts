// What the three Soldi link scripts (life-money-link.ts, life-money-balances-link.ts, life-money-tx-link.ts) share
// and what `npm run sync` shows of them (RV12): the labels their lines start with, the errors, the check that the
// CSV is whole, and the last months gone from GreenBooks (goneMonths.ts).
import { existsSync, readFileSync } from 'node:fs'
import { currentMonth } from '../src/projects/money/moneyPeriod.ts'
import { goneMonths, isWholeCsv } from '../src/projects/money/goneMonths.ts'
import { isMonthKey } from '../src/projects/money/moneyCsv.ts'

export const MONEY_LABELS = { totals: 'Soldi', balances: 'Patrimonio', transactions: 'Transazioni' } as const
export type MoneyLabel = (typeof MONEY_LABELS)[keyof typeof MONEY_LABELS]

const COMMAND: Record<MoneyLabel, string> = {
  Soldi: 'sync:soldi:link',
  Patrimonio: 'sync:patrimonio:link',
  Transazioni: 'sync:transazioni:link',
}

/** Prints the errors, each with its label (so sync.ts shows them), and exits 1. */
export function failMoney(label: MoneyLabel, errors: readonly string[]): never {
  console.error(errors.map((e) => `${label}: errore: ${e}`).join('\n'))
  process.exit(1)
}

/** The CSV's text; exits 1 when it is missing or cut in the middle. */
export function readWholeCsv(label: MoneyLabel, file: string): string {
  if (!existsSync(file)) failMoney(label, [`manca il file ${file}`])
  const text = readFileSync(file, 'utf8')
  if (!isWholeCsv(text))
    failMoney(label, ['il CSV è vuoto o tagliato a metà: rifai la sincronizzazione, non invio niente'])
  return text
}

/** The error text when the file ends earlier than the last link and is not clearly whole. */
export function shortFileError(label: MoneyLabel, g: { until: string; last: string; reason: 'short' | 'fewer-rows' }) {
  const why =
    g.reason === 'short' ? 'non arriva al mese in corso' : 'anche nei mesi rimasti ci sono meno righe di prima'
  return (
    `il file finisce a ${g.last}, l'ultimo link arrivava a ${g.until}, e ${why}: può essere incompleto, ` +
    `non invio niente. Se è giusto: npm run ${COMMAND[label]} -- --changed --until ${g.until} --open`
  )
}

/**
 * How far the link reaches past the file's last month, to empty the months deleted in GreenBooks: --until when the
 * owner says so, else what goneMonths allows against the last link's copy (`before`, null = no copy: nothing).
 */
export function emptyUntil(
  label: MoneyLabel,
  asked: string | undefined,
  before: readonly string[] | null,
  after: readonly string[],
): string | null {
  if (asked !== undefined) {
    if (!isMonthKey(asked)) failMoney(label, ['--until vuole un mese: --until YYYY-MM'])
    return asked
  }
  const g = goneMonths(before ?? [], after, currentMonth())
  if (!g.ok) failMoney(label, [shortFileError(label, g)])
  return g.until
}

const QUOTED = /"[^"]*"|'[^']*'/g

/**
 * The lines of greenbooks-sync.sh that `npm run sync` may show: the queue lines, the errors and the failures of the
 * three links, never its per-account sums. Quoted values (an amount, a category) are masked. When the script itself
 * stopped (`failed`) without any of these, its last error line.
 */
export function moneyOutput(stdout: string, stderr: string, failed: boolean): string[] {
  const keep = new RegExp(`^(${Object.values(MONEY_LABELS).join('|')}):|failed`)
  const lines = (t: string) => t.split(/\r?\n/).filter((l) => l.trim() !== '')
  const shown = [...lines(stdout), ...lines(stderr)].filter((l) => keep.test(l))
  if (failed) {
    const last = lines(stderr).at(-1)
    if (last && !shown.includes(last)) shown.push(last)
  }
  return shown.map((l) => l.replace(QUOTED, '"…"'))
}
