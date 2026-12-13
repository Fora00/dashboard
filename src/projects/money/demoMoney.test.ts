import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db, resetDb } from '../../test/fakeDb'
import { seedDemoMoney } from './demoMoney'
import { detectRecurring, recurringSections, spendTx } from './recurring'
import { kindIndex } from './yearView'

// MO22: the dev demo (invented figures) shows a few believable recurring
// payments, whatever the day it is seeded on: the subscriptions, not the shops.

beforeEach(resetDb)
afterEach(() => vi.useRealTimers())

const pad = (n: number) => String(n).padStart(2, '0')

describe('demo recurring payments', () => {
  for (const day of [new Date(2026, 11, 13, 12), new Date(2027, 0, 3, 12), new Date(2026, 6, 28, 12)])
    it(`on ${day.toDateString()}`, async () => {
      vi.useFakeTimers({ toFake: ['Date'] })
      vi.setSystemTime(day)
      await seedDemoMoney()
      const today = `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`
      const tx = await db.moneyTransactions.toArray()
      const kinds = kindIndex(await db.moneyTotals.toArray())
      const items = detectRecurring(spendTx(tx, today, kinds), today)
      const s = recurringSections(items, [])
      const keys = items.map((r) => r.key)
      expect(keys).toEqual(
        expect.arrayContaining([
          'streaming demo',
          'musica demo',
          'telefono demo',
          'rivista demo',
          'assicurazione casa demo',
        ]),
      )
      expect(keys).not.toContain('supermercato demo')
      expect(keys).not.toContain('bar demo')
      expect(items.find((r) => r.key === 'streaming demo')!.changes).toHaveLength(1)
      expect(items.find((r) => r.key === 'assicurazione casa demo')!.cadence).toBe('yearly')
      expect(s.gone.map((r) => r.key)).toContain('rivista demo')
      expect(s.fresh.map((r) => r.key)).toContain('cloud foto demo')
      expect(items.length).toBeLessThanOrEqual(8)
    })
})
