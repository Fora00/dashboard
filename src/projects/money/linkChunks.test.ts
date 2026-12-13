import { describe, expect, it } from 'vitest'
import { chunkMonthRange, monthUnits, monthsBetween, yearUnits, type Chunk } from './linkChunks'

// Fake rows: one per listed month; a "param" is 10 characters per row in range.
interface P {
  from: string
  to: string
  months: string[]
}
const maker = (months: string[]) => {
  const calls: string[] = []
  const make = async (from: string, to: string): Promise<Chunk<P>> => {
    calls.push(`${from}..${to}`)
    const inRange = months.filter((m) => m >= from && m <= to)
    return { payload: { from, to, months: inRange }, param: 'x'.repeat(inRange.length * 10) }
  }
  return { make, calls }
}
const ranges = (out: Chunk<P>[]) => out.map((c) => `${c.payload.from}..${c.payload.to}`)

describe('monthsBetween / units', () => {
  it('lists months inclusively across years', () => {
    expect(monthsBetween('2023-11', '2024-02')).toEqual(['2023-11', '2023-12', '2024-01', '2024-02'])
    expect(monthsBetween('2024-03', '2024-02')).toEqual([])
  })
  it('year units are the years with rows, clipped to the range', () => {
    expect(yearUnits(['2022-07', '2022-09', '2024-01', '2025-03'], '2022-05', '2025-03')).toEqual([
      { label: '2022', from: '2022-05', to: '2022-12' },
      { label: '2024', from: '2024-01', to: '2024-12' },
      { label: '2025', from: '2025-01', to: '2025-03' },
    ])
  })
  it('month units cover every month, empty ones included', () => {
    expect(monthUnits('2024-11', '2025-01').map((u) => u.label)).toEqual(['2024-11', '2024-12', '2025-01'])
  })
})

describe('chunkMonthRange', () => {
  const months = ['2022-07', '2022-08', '2023-01', '2023-02', '2023-03', '2025-01', '2025-02']

  it('one link when the whole range fits; units are not even computed', async () => {
    const { make } = maker(months)
    let asked = false
    const out = await chunkMonthRange({
      from: '2022-07',
      to: '2025-02',
      max: 1000,
      make,
      units: () => {
        asked = true
        return []
      },
    })
    expect(ranges(out)).toEqual(['2022-07..2025-02'])
    expect(asked).toBe(false)
  })

  it('packs whole years greedily and stretches over a year without rows', async () => {
    const { make } = maker(months)
    const out = await chunkMonthRange({
      from: '2022-07',
      to: '2025-02',
      max: 50,
      make,
      units: () => yearUnits(months, '2022-07', '2025-02'),
    })
    // 2022 (2 rows) + 2023 (3 rows) = 50 characters fit; 2025 alone; 2024 has
    // no rows, so the first link stretches to 2024-12.
    expect(ranges(out)).toEqual(['2022-07..2024-12', '2025-01..2025-02'])
    expect(out.flatMap((c) => c.payload.months)).toEqual(months)
  })

  it('packs single months contiguously, empty months riding along', async () => {
    const { make } = maker(months)
    const out = await chunkMonthRange({
      from: '2022-07',
      to: '2025-02',
      max: 20,
      make,
      units: () => monthUnits('2022-07', '2025-02'),
    })
    expect(ranges(out)).toEqual(['2022-07..2022-12', '2023-01..2023-02', '2023-03..2025-01', '2025-02..2025-02'])
    for (let i = 0; i + 1 < out.length; i++)
      expect(monthsBetween(out[i]!.payload.to, out[i + 1]!.payload.from)).toHaveLength(2)
  })

  it('throws naming the unit that alone is too large', async () => {
    const { make } = maker(months)
    await expect(
      chunkMonthRange({
        from: '2022-07',
        to: '2025-02',
        max: 25,
        make,
        units: () => yearUnits(months, '2022-07', '2025-02'),
      }),
    ).rejects.toThrow('2023 alone is too large for a link (30 characters, max 25)')
  })
})
