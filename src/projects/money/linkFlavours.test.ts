import { describe, expect, it } from 'vitest'
import { chunkBalancesPayloads, decodeBalancesParam, encodeBalancesParam } from './balancesLink'
import { chunkTxPayloads, decodeTxParam, encodeTxParam } from './txLink'
import { chunkPayloads, decodeMoneyParam, encodeMoneyParam } from './moneyLink'

// The three import links (totals, balances, transactions) share the same contract:
// encode -> decode round-trips, `since` trims, a too-long link splits into
// contiguous ranges, a single unit that is too large throws.
let seed = 7
const word = () =>
  Array.from({ length: 12 }, () => {
    seed = (seed * 48271) % 2147483647
    return String.fromCharCode(97 + (seed % 26))
  }).join('')
const months = ['2023-01', '2023-02', '2024-01', '2024-02', '2025-01']
const rows = <T>(make: (m: string, i: number) => T) =>
  months.flatMap((m) => Array.from({ length: 20 }, (_, i) => make(m, i)))

type Chunks = { payload: { from: string; to: string }; param: string }[]
const flavours = [
  {
    name: 'totals',
    lines: rows((month, i) => ({ month, category: word(), kind: 'spend' as const, amount: -i - 1, budget: null })),
    encode: (p: never) => encodeMoneyParam(p),
    decode: (d: string) => decodeMoneyParam(d),
    chunk: (l: never, o?: { since?: string; until?: string; maxParam?: number }): Promise<Chunks> =>
      chunkPayloads(l, o),
  },
  {
    name: 'balances',
    lines: rows((month, i) => ({ month, account: word(), group: 'risparmi' as const, balance: (i + 1) * 101 })),
    encode: (p: never) => encodeBalancesParam(p),
    decode: (d: string) => decodeBalancesParam(d),
    chunk: (l: never, o?: { since?: string; until?: string; maxParam?: number }): Promise<Chunks> =>
      chunkBalancesPayloads(l, o),
  },
  {
    name: 'transactions',
    lines: rows((month, i) => ({
      date: `${month}-${String((i % 28) + 1).padStart(2, '0')}`,
      account: 'Conto test',
      category: 'Spesa test',
      title: word(),
      note: '',
      amount: -(i + 1),
    })),
    encode: (p: never) => encodeTxParam(p),
    decode: (d: string) => decodeTxParam(d),
    chunk: (l: never, o?: { since?: string; until?: string; maxParam?: number }): Promise<Chunks> =>
      chunkTxPayloads(l, o),
  },
]

describe.each(flavours)('$name link', ({ lines, encode, decode, chunk }) => {
  const L = lines as never
  it('round-trips and refuses damaged params', async () => {
    const payload = {
      from: '2023-01',
      to: '2023-02',
      lines: (lines as { month?: string; date?: string }[]).filter(
        (l) => (l.month ?? l.date!.slice(0, 7)) <= '2023-02',
      ),
    }
    const r = await decode(await encode(payload as never))
    expect(r.ok && [r.payload.from, r.payload.to, r.payload.lines.length]).toEqual([
      '2023-01',
      '2023-02',
      payload.lines.length,
    ])
    expect(await decode('***')).toMatchObject({ ok: false })
  })

  it('one link when it fits, since trims, empty selection throws', async () => {
    const one = await chunk(L)
    expect([one.length, one[0]!.payload.from, one[0]!.payload.to]).toEqual([1, '2023-01', '2025-01'])
    expect((await chunk(L, { since: '2025-01' }))[0]!.payload.from).toBe('2025-01')
    await expect(chunk(L, { since: '2030-01' })).rejects.toThrow('No rows')
  })

  // RV12: the last months deleted in GreenBooks go out empty, so the import removes them.
  it.each([
    ['whole history', { until: '2026-03' }, '2023-01', '2026-03', 100],
    ['only the months gone', { since: '2025-02', until: '2025-04' }, '2025-02', '2025-04', 0],
    ['until inside the file changes nothing', { until: '2024-05' }, '2023-01', '2025-01', 100],
  ])('until, %s', async (_name, opts, from, to, count) => {
    const out = await chunk(L, opts)
    const r = await decode(out[0]!.param)
    expect(r.ok && [out.length, r.payload.from, r.payload.to, r.payload.lines.length]).toEqual([1, from, to, count])
  })

  it('until with a split history: the last link reaches it; an empty file never empties anything', async () => {
    const whole = (await chunk(L))[0]!.param.length
    const split = await chunk(L, { until: '2027-02', maxParam: Math.ceil(whole * 0.6) })
    expect(split.length).toBeGreaterThan(1)
    expect(split.at(-1)!.payload.to).toBe('2027-02')
    await expect(chunk([] as never, { since: '2025-01', until: '2025-04' })).rejects.toThrow('No rows')
  })

  it('splits a too-long link into contiguous ranges, and throws when one unit alone is too large', async () => {
    const whole = (await chunk(L))[0]!.param.length
    const split = await chunk(L, { maxParam: Math.ceil(whole * 0.6) })
    expect(split.length).toBeGreaterThan(1)
    expect(split[0]!.payload.from).toBe('2023-01')
    expect(split.at(-1)!.payload.to).toBe('2025-01')
    for (let i = 0; i + 1 < split.length; i++) {
      const [y, m] = split[i]!.payload.to.split('-').map(Number)
      const next = m === 12 ? `${y! + 1}-01` : `${y}-${String(m! + 1).padStart(2, '0')}`
      expect(split[i + 1]!.payload.from).toBe(next)
    }
    await expect(chunk(L, { maxParam: 50 })).rejects.toThrow('alone is too large')
  })
})

// Made before RF4 unified the codec: links already printed must keep opening.
it.each([
  [
    'totals',
    decodeMoneyParam,
    'q1YqU7Iy1FFKK8rPVbJSMjIwMtU1MFTSUSrJR-EW5ZcXK1lFRyMJBRekFicq6SgVF6TmpSjp6BoaGZvomBoYGOgoOSeCZfJSU1OUdJQ-zJ89SSk2thYA',
    { month: '2025-01', category: 'Spesa', amount: -1234, uber: 'need', emoji: '🛒' },
  ],
  [
    'balances',
    decodeBalancesParam,
    'q1YqU7JSSkrMScxLTi3WNVTSUUorys9VslIyMjAy1TUACZTko3CL8suLlayio5GEnPPzSvJBUpnFBYlFuZlKOoYGBrGxtQA',
    { month: '2025-01', account: 'Conto', group: 'risparmi', balance: 100 },
  ],
  [
    'transactions',
    decodeTxParam,
    'VcixCoAgFEDRf7nzE0xwce0HgkZxcLCtXqRUEP17NDQ0nnOxE2in6RCmTWcCzjpv7BtNf9z0qIQYvzLWIfS6NEUY11IzwpCXgoAY521K9wM',
    { date: '2025-01-02', title: 'Pane', amount: -250 },
  ],
] as const)('still decodes a %s link printed by an older version', async (_name, decode, param, line) => {
  expect(await decode(param)).toMatchObject({ ok: true, payload: { from: '2025-01', to: '2025-01', lines: [line] } })
})
