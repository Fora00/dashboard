import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { db, resetDb } from '../../test/fakeDb'
import { drain } from '../../test/drain'
import { applyTxImport } from '../../lib/moneySync'
import type { MoneyTransaction } from '../../lib/db'
import { encodeBalancesParam } from './balancesLink'
import { encodeMoneyParam } from './moneyLink'
import { euroCents } from './moneyStats'
import { changedTxMonths, isDayKey, parseTxCsv, txRows, type TxLine } from './txCsv'
import { planTxImport, txMonthCounts, txPlanTotals } from './txDiff'
import { decodeTxParam, encodeTxLink, encodeTxParam, parseTxPayloadJson } from './txLink'
import { searchTx } from './txSearch'
import { categoryTx } from './txView'

// Soldi single transactions (MO20): CSV, link, plan, the month view's list and
// the import writer. Invented accounts, titles, notes and figures only.

const tx = (date: string, title: string, amount: number, more: Partial<TxLine> = {}): TxLine => ({
  date,
  account: 'Conto test',
  category: 'Spesa test',
  title,
  note: '',
  amount,
  ...more,
})

const HEADER = 'date,account,category,title,note,amount\n'

describe('parseTxCsv', () => {
  it('parses cents exactly, trims, keeps quoted commas and newlines, and sorts in the stable order', () => {
    const r = parseTxCsv(
      '﻿' +
        HEADER +
        '2026-02-03,Carta test,Bar test, Caffè ,,-1.2\n' +
        '2026-01-15,Conto test,Spesa test,"Negozio, test","una nota\nsu due righe",-45.50\n' +
        '2026-01-15,Conto test,Rimborsi test,Amico test,,0.05\n',
    )
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.lines).toEqual([
      tx('2026-01-15', 'Amico test', 5, { category: 'Rimborsi test' }),
      tx('2026-01-15', 'Negozio, test', -4550, { note: 'una nota\nsu due righe' }),
      tx('2026-02-03', 'Caffè', -120, { account: 'Carta test', category: 'Bar test' }),
    ])
  })

  it('refuses a wrong header, bad cells and over-long text, one error per problem', () => {
    expect(parseTxCsv('date,account,category,title,amount\n')).toEqual({
      ok: false,
      errors: ['The first line must be: date,account,category,title,note,amount'],
    })
    expect(parseTxCsv(HEADER)).toEqual({ ok: false, errors: ['The CSV has no rows'] })
    const r = parseTxCsv(
      HEADER +
        '2026-02-30,Conto test,Spesa test,x,,-1\n' +
        '2026-01-01,,Spesa test,x,,-1\n' +
        '2026-01-01,Conto test,,x,,1.234\n' +
        `2026-01-01,Conto test,Spesa test,${'t'.repeat(201)},,-1\n` +
        '2026-01-01,Conto test,Spesa test,x,-1\n',
    )
    expect(r.ok).toBe(false)
    if (r.ok) return
    expect(r.errors).toEqual([
      'line 2: date "2026-02-30" must be YYYY-MM-DD',
      'line 3: account is empty',
      'line 4: category is empty',
      'line 4: amount "1.234" must be euros with at most 2 decimals',
      'line 5: title is too long (201 characters, max 200)',
      'line 6: 5 columns, expected 6',
    ])
  })

  it('accepts two identical transactions (the same coffee twice)', () => {
    const r = parseTxCsv(HEADER + '2026-01-02,Conto test,Bar test,Caffè,,-1\n'.repeat(2))
    expect(r.ok && r.lines.length).toBe(2)
  })

  it('knows real days', () => {
    expect(isDayKey('2024-02-29')).toBe(true)
    expect(isDayKey('2025-02-29')).toBe(false)
  })
})

describe('txRows', () => {
  it('numbers each month from 1 by date, account, title, amount, whatever the input order', () => {
    const lines = [
      tx('2026-02-01', 'B', -1),
      tx('2026-01-20', 'Z', -1),
      tx('2026-01-05', 'B', -2, { account: 'Altro test' }),
      tx('2026-01-05', 'A', -1),
      tx('2026-01-05', 'A', -3),
    ]
    const rows = txRows(lines, 7)
    expect(rows.map((r) => `${r.id} ${r.date} ${r.account} ${r.title} ${r.amount}`)).toEqual([
      '2026-01:1 2026-01-05 Altro test B -2',
      '2026-01:2 2026-01-05 Conto test A -3',
      '2026-01:3 2026-01-05 Conto test A -1',
      '2026-01:4 2026-01-20 Conto test Z -1',
      '2026-02:1 2026-02-01 Conto test B -1',
    ])
    expect(txRows([...lines].reverse(), 7)).toEqual(rows)
  })
})

describe('changedTxMonths', () => {
  it('lists the months that gained, lost or changed a transaction, in any order of rows', () => {
    const before = [tx('2026-01-02', 'A', -1), tx('2026-02-02', 'B', -1), tx('2026-03-02', 'C', -1)]
    const after = [tx('2026-02-02', 'B', -1), tx('2026-01-02', 'A', -1), tx('2026-03-02', 'C', -1, { note: 'n' })]
    expect(changedTxMonths(before, after)).toEqual(['2026-03'])
    expect(changedTxMonths(before, [...after, tx('2026-04-01', 'D', 1)])).toEqual(['2026-03', '2026-04'])
    expect(changedTxMonths(before, before.slice(1))).toEqual(['2026-01'])
  })
})

describe('transactions link', () => {
  const payload = {
    from: '2026-01',
    to: '2026-02',
    lines: [tx('2026-01-05', 'Negozio test', -1250, { note: 'nota test' }), tx('2026-02-01', 'Stipendio test', 200000)],
  }

  it('round-trips through the d param and builds the page link', async () => {
    const d = await encodeTxParam(payload)
    expect(d).toMatch(/^[A-Za-z0-9_-]+$/)
    expect(await decodeTxParam(d)).toEqual({ ok: true, payload })
    expect(await encodeTxLink(payload, 'https://x.test/dashboard/')).toBe(
      `https://x.test/dashboard/#/soldi/transazioni/import?d=${d}`,
    )
  })

  it('refuses the other money links, damaged links and rows outside the range', async () => {
    const totals = await encodeMoneyParam({ from: '2026-01', to: '2026-01', lines: [] })
    expect(await decodeTxParam(totals)).toMatchObject({ ok: false, errors: [expect.stringContaining('/soldi/import')] })
    const balances = await encodeBalancesParam({ from: '2026-01', to: '2026-01', lines: [] })
    expect(await decodeTxParam(balances)).toMatchObject({
      ok: false,
      errors: [expect.stringContaining('/soldi/patrimonio/import')],
    })
    expect(await decodeTxParam('***')).toMatchObject({ ok: false })
    const out = parseTxPayloadJson(
      JSON.stringify({
        v: 'tx-1',
        from: '2026-01',
        to: '2026-01',
        rows: [
          ['2026-02-01', 'Conto test', 'Spesa test', 'x', '', -1],
          ['2026-01-01', 'Conto test', 'Spesa test', 'x', -1],
        ],
      }),
    )
    expect(out).toEqual({
      ok: false,
      errors: [
        'rows[0]: 2026-02-01 is outside 2026-01..2026-01',
        'rows[1] must be [date, account, category, title, note, amount]',
      ],
    })
  })
})

const stored = (lines: TxLine[]): MoneyTransaction[] => txRows(lines, 1)

describe('planTxImport', () => {
  it('replaces the covered months only, counts by content, and plans nothing the second time', () => {
    const before = stored([
      tx('2025-12-10', 'Fuori test', -1),
      tx('2026-01-05', 'A test', -100),
      tx('2026-01-10', 'B test', -200),
      tx('2026-01-20', 'C test', -300),
      tx('2026-02-01', 'Via test', -5),
    ])
    // January: one inserted at the start (shifts every n), one changed amount; February emptied.
    const payload = {
      from: '2026-01',
      to: '2026-02',
      lines: [
        tx('2026-01-01', 'Nuova test', -50),
        tx('2026-01-05', 'A test', -100),
        tx('2026-01-10', 'B test', -250),
        tx('2026-01-20', 'C test', -300),
      ],
    }
    const plan = planTxImport(payload, before, 9)
    expect(plan.months).toEqual([
      { month: '2026-01', status: 'changed', before: 3, after: 4, added: 1, changed: 1, removed: 0 },
      { month: '2026-02', status: 'removed', before: 1, after: 0, added: 0, changed: 0, removed: 1 },
    ])
    expect(txPlanTotals(plan)).toEqual({ added: 1, changed: 1, removed: 1 })
    // Writes go by id: every January n moved.
    expect(plan.upserts.map((r) => r.id)).toEqual(['2026-01:1', '2026-01:2', '2026-01:3', '2026-01:4'])
    expect(plan.upserts.every((r) => r.updatedAt === 9)).toBe(true)
    expect(plan.deletes).toEqual(['2026-02:1'])
    const after = [...before.filter((r) => r.month < '2026-01'), ...txRows(payload.lines, 9)]
    const again = planTxImport(payload, after, 10)
    expect(again.upserts).toEqual([])
    expect(again.deletes).toEqual([])
    expect(again.months.map((m) => m.status)).toEqual(['unchanged'])
  })

  it('counts a look-alike pair as changed and the rest as new or removed', () => {
    const b = [tx('2026-01-01', 'X', -1), tx('2026-01-01', 'X', -1), tx('2026-01-02', 'Y', -2)]
    const a = [tx('2026-01-01', 'X', -1), tx('2026-01-01', 'X', -3), tx('2026-01-03', 'Z', -2)]
    expect(txMonthCounts(b, a)).toEqual({ added: 1, changed: 1, removed: 1 })
  })
})

describe('categoryTx', () => {
  it('keeps one category, newest first (later n first on the same day), with the signed total', () => {
    const rows = stored([
      tx('2026-01-05', 'A', -100),
      tx('2026-01-20', 'B', -200),
      tx('2026-01-05', 'C', 50),
      tx('2026-01-07', 'Altro', -9, { category: 'Bar test' }),
    ])
    const { list, total } = categoryTx(rows, 'Spesa test')
    expect(list.map((t) => t.title)).toEqual(['B', 'C', 'A'])
    expect(total).toBe(-250)
  })

  it('formats to the cent', () => {
    expect(euroCents(5)).toMatch(/^0,05\s€$/)
  })
})

describe('applyTxImport (local-first, signed out)', () => {
  beforeEach(resetDb)
  afterEach(() => drain(async () => String(await db.outbox.count())))

  const ops = async () =>
    (await db.outbox.toArray()).filter((o) => o.table === 'money_transactions').map((o) => `${o.op} ${o.rowId}`)

  it('writes and queues the rows, replaces only the covered months, and a second run writes nothing', async () => {
    await applyTxImport({
      from: '2025-12',
      to: '2026-01',
      lines: [tx('2025-12-31', 'Tieni test', -1), tx('2026-01-02', 'A test', -100), tx('2026-01-03', 'Via test', -5)],
    })
    expect(await ops()).toEqual(['upsert 2025-12:1', 'upsert 2026-01:1', 'upsert 2026-01:2'])
    const payload = { from: '2026-01', to: '2026-01', lines: [tx('2026-01-02', 'A test', -150, { note: 'n' })] }
    await applyTxImport(payload)
    expect((await db.moneyTransactions.toArray()).map((r) => `${r.id} ${r.title} ${r.amount} ${r.note}`)).toEqual([
      '2025-12:1 Tieni test -1 ',
      '2026-01:1 A test -150 n',
    ])
    const plan = await applyTxImport(payload)
    expect(plan.upserts).toEqual([])
    expect(plan.deletes).toEqual([])
  })
})

describe('searchTx: amounts and dates (RV13)', () => {
  const rows = txRows(
    [
      tx('2026-03-12', 'Negozio test', -4550),
      tx('2026-12-03', 'Bar test', -4500),
      tx('2025-03-12', 'Viaggio 2026', -123450),
      tx('2026-04-01', 'Rimborso test', 4550),
    ],
    0,
  )
  it.each([
    ['45', ['Rimborso test', 'Negozio test', 'Bar test'].sort()],
    ['45,50', ['Negozio test', 'Rimborso test']],
    ['45.5 rimborso', ['Rimborso test']],
    ['1.234,50', ['Viaggio 2026']],
    ['12/3', ['Negozio test', 'Viaggio 2026']],
    ['12/3/2026', ['Negozio test']],
    ['3/2026', ['Negozio test']],
    ['marzo 2025', ['Viaggio 2026']],
    ['2026', ['Bar test', 'Negozio test', 'Rimborso test', 'Viaggio 2026']],
    ['99', []],
  ])('%s', (query, titles) => {
    expect(
      searchTx(rows, query)!
        .list.map((t) => t.title)
        .sort(),
    ).toEqual(titles)
  })
})
