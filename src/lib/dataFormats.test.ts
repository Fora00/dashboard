import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { parseAutoFileJson } from '../projects/life/model/autoDays'
import { parseEngineHistoryJson } from '../projects/life/model/engineHistory'
import { parseScreenFileJson } from '../projects/life/model/screenDays'
import { parseBalancesCsv } from '../projects/money/balancesCsv'
import { parseMoneyCsv } from '../projects/money/moneyCsv'
import { parseEmojiMap, parseGroupMap } from '../projects/money/moneyGroups'
import { parseTxCsv } from '../projects/money/txCsv'

// docs/DATA_FORMATS.md is what a connector is written against: every sample in it must pass the real parser.

const samples = new Map(
  [...readFileSync('docs/DATA_FORMATS.md', 'utf8').matchAll(/^```(?:csv|tsv|json) (\S+)\n([\s\S]*?)^```$/gm)].map(
    (m) => [m[1]!, m[2]!],
  ),
)
const sample = (name: string) => samples.get(name) ?? ''

const readers: Record<string, () => unknown> = {
  'monthly-totals.csv': () => parseMoneyCsv(sample('monthly-totals.csv')),
  'category-macros.tsv': () => parseGroupMap(sample('category-macros.tsv'), sample('category-groups.tsv')),
  'category-groups.tsv': () => parseGroupMap(sample('category-macros.tsv'), sample('category-groups.tsv')),
  'category-emoji.tsv': () => ({ ok: parseEmojiMap(sample('category-emoji.tsv')).size === 1 }),
  'transactions.csv': () => parseTxCsv(sample('transactions.csv')),
  'account-balances.csv': () => parseBalancesCsv(sample('account-balances.csv')),
  screentime: () => parseScreenFileJson(sample('screentime')),
  sessions: () => parseAutoFileJson(sample('sessions')),
  reach: () => parseAutoFileJson(sample('reach')),
  'engines-history.json': () => parseEngineHistoryJson(sample('engines-history.json')),
}

it('has a reader for every sample, and a sample for every reader', () => {
  expect([...samples.keys()].sort()).toEqual(Object.keys(readers).sort())
})

it.each(Object.keys(readers))('the real parser accepts the sample: %s', (name) => {
  expect(readers[name]!()).toMatchObject({ ok: true })
})
