import type { ComponentType } from 'react'
import { db, type LifeChoreEntry } from '../../lib/db'
import {
  applyAutoDaysImport,
  applyDayFocusImport,
  applyEngineHistoryImport,
  applyScreenImport,
  applyTicksImport,
  importWeek,
  planOverStored,
} from '../../lib/lifeSync'
import { decodeAutoParam, planAutoImport, type AutoFileDay } from '../life/model/autoDays'
import { AutoDaysImportPreview } from '../life/screen/AutoDaysImportPreview'
import { decodeScreenParam, planScreenImport, type ScreenFileDay } from '../life/model/screenDays'
import { ScreenImportPreview } from '../life/screen/ScreenImportPreview'
import { applyBalancesImport, applyMoneyImport, applyTxImport } from '../../lib/moneySync'
import { habitsImportView, habitsImportWrites } from '../habits/habitsPlan'
import { applyHabitsImport } from '../habits/habitsPlanApply'
import { HabitsImportPreview } from '../habits/HabitsImportPreview'
import { decodeHabitHistoryParam, historyWrites, planHistoryImport } from '../habits/habitHistoryImport'
import { applyHabitHistoryImport, historyToday } from '../habits/habitHistoryApply'
import { HabitHistoryImportPreview } from '../habits/HabitHistoryImportPreview'
import { DayFocusImportPreview } from '../life/DayFocusImportPreview'
import { decodeTicksParam, planTicks } from '../life/model/ticks'
import { TicksImportPreview } from '../life/TicksImportPreview'
import { dayFocusImportWrites, planDayFocusImport } from '../life/dayFocusPlan'
import { EngineHistoryImportPreview } from '../life/EngineHistoryImportPreview'
import { dayKey, diffPlans, planEngineHistoryImport, weekKey } from '../life/model'
import { WeekImportPreview } from '../life/WeekImportPreview'
import { applySitesImport } from '../../lib/sitiSync'
import { decodeBalancesParam } from '../money/balancesLink'
import { planBalancesImport } from '../money/balancesDiff'
import { BalancesImportPreview } from '../money/BalancesImportPreview'
import { planMoneyImport } from '../money/moneyDiff'
import { decodeMoneyParam } from '../money/moneyLink'
import { MoneyImportPreview } from '../money/MoneyImportPreview'
import { decodeTxParam } from '../money/txLink'
import { planTxImport } from '../money/txDiff'
import { TxImportPreview } from '../money/TxImportPreview'
import { decodeSitesParam } from '../siti/sitesLink'
import { planSitesImport } from '../siti/sitesMerge'
import { SitesImportPreview } from '../siti/SitesImportPreview'
import type { HubKindId } from './hubLink'
import { decodeEnginesPayload, decodeHabitsPayload, decodeOggiPayload, decodeWeekPayload } from './linkPayloads'

// What the import hub (/import) needs per kind: how to decode one `d` param,
// what is on the device now, the plan (preview with updatedAt 0: the apply
// function re-plans with the real time), the rows it writes, the preview, and
// the write itself. New kind = an id in hubLink.ts HUB_KINDS + one entry here,
// in the same order (the hub renders sections in HUB_KINDS order).

type Decoded<P> = { ok: true; payload: P } | { ok: false; errors: string[] }

export interface ImportKind<P, S, Plan> {
  /** Section title. */
  title: string
  /** The kind's own page, linked after the import. */
  to: string
  decode: (d: string) => Promise<Decoded<P>>
  /** What is on the device now (read in a live query). */
  load: () => Promise<S>
  plan: (payload: P, stored: S) => Plan
  /** Rows this plan would write; 0 = already up to date. */
  writes: (plan: Plan) => number
  Preview: ComponentType<{ plan: Plan }>
  apply: (payload: P) => Promise<unknown>
}

export type AnyImportKind = ImportKind<unknown, unknown, unknown>

/** Type-checks a kind against its own payload/plan types, then erases them for the registry. */
const kind = <P, S, Plan>(k: ImportKind<P, S, Plan>) => k as unknown as AnyImportKind

export const IMPORT_KINDS: Record<HubKindId, AnyImportKind> = {
  oggi: kind({
    title: 'Oggi',
    to: '/life',
    decode: async (d) => decodeOggiPayload(d),
    // Every day's lines (planned against the link's day) and the chore rows (only read when it carries chores).
    load: async () => ({
      focus: await db.lifeDayFocus.toArray(),
      chores: (await db.lifeEntries.filter((e) => e.kind === 'chore').toArray()) as LifeChoreEntry[],
    }),
    plan: (p, stored) =>
      planDayFocusImport(
        p,
        stored.focus.filter((r) => r.day === p.day),
        stored.chores,
        weekKey(),
        dayKey(new Date()),
      ),
    writes: dayFocusImportWrites,
    Preview: DayFocusImportPreview,
    // Appends: lines already on the day are skipped (addDayFocus).
    apply: applyDayFocusImport,
  }),
  week: kind({
    title: 'Settimana',
    to: '/life?vista=settimana',
    decode: async (d) => decodeWeekPayload(d),
    load: () => db.lifeWeeks.toArray(),
    // What importWeek saves: over a quick week, the lines typed there stay.
    plan: (p, stored) => {
      const existing = stored.find((w) => w.week === p.plan.week)
      return {
        plan: planOverStored(p.plan, existing).plan,
        existingPlan: existing?.plan ?? null,
        warnings: p.warnings,
      }
    },
    // One row (the week); 0 when the stored plan is identical.
    writes: (v) => (diffPlans(v.existingPlan, v.plan).unchanged ? 0 : 1),
    Preview: WeekImportPreview,
    apply: (p) => importWeek(p.plan),
  }),
  engines: kind({
    title: 'Engine (storico)',
    to: '/life?vista=settimana',
    decode: async (d) => decodeEnginesPayload(d),
    load: () => db.lifeEngineWeeks.toArray(),
    plan: (p, stored) => planEngineHistoryImport(p, stored, 0),
    // Upsert by week: only the new and changed weeks; 0 = already up to date.
    writes: (plan) => plan.upserts.length,
    Preview: EngineHistoryImportPreview,
    apply: applyEngineHistoryImport,
  }),
  habits: kind({
    title: 'Abitudini',
    to: '/habits',
    decode: async (d) => decodeHabitsPayload(d),
    load: () => db.habits.toArray(),
    plan: habitsImportView,
    writes: habitsImportWrites,
    // No per-row ticking here: the section checkbox applies every new and changed habit.
    Preview: HabitsImportPreview,
    apply: (p) => applyHabitsImport(p),
  }),
  'habit-history': kind({
    title: 'Storico abitudini',
    to: '/habits',
    decode: async (d) => {
      const r = decodeHabitHistoryParam(d, historyToday())
      return r.ok ? { ok: true as const, payload: r.rows } : r
    },
    load: async () => ({ habits: await db.habits.toArray(), versions: await db.habitVersions.toArray() }),
    plan: (rows, stored) => planHistoryImport(rows, stored.habits, stored.versions, 0),
    // Only new and changed rows; 0 = already imported.
    writes: (plan) => historyWrites(plan).length,
    Preview: HabitHistoryImportPreview,
    apply: applyHabitHistoryImport,
  }),
  sites: kind({
    title: 'Siti',
    to: '/siti',
    decode: decodeSitesParam,
    load: () => db.sites.toArray(),
    plan: (p, stored) => planSitesImport(p, stored, 0),
    writes: (plan) => plan.upserts.length,
    Preview: SitesImportPreview,
    apply: applySitesImport,
  }),
  money: kind({
    title: 'Soldi',
    to: '/soldi',
    decode: decodeMoneyParam,
    load: () => db.moneyTotals.toArray(),
    plan: (p, stored) => planMoneyImport(p, stored, 0),
    writes: (plan) => plan.upserts.length + plan.deletes.length,
    Preview: MoneyImportPreview,
    apply: applyMoneyImport,
  }),
  balances: kind({
    title: 'Patrimonio',
    to: '/soldi/patrimonio',
    decode: decodeBalancesParam,
    load: () => db.moneyBalances.toArray(),
    plan: (p, stored) => planBalancesImport(p, stored, 0),
    writes: (plan) => plan.upserts.length + plan.deletes.length,
    Preview: BalancesImportPreview,
    apply: applyBalancesImport,
  }),
  transactions: kind({
    title: 'Transazioni',
    to: '/soldi',
    decode: decodeTxParam,
    load: () => db.moneyTransactions.toArray(),
    plan: (p, stored) => planTxImport(p, stored, 0),
    writes: (plan) => plan.upserts.length + plan.deletes.length,
    Preview: TxImportPreview,
    apply: applyTxImport,
  }),
  screen: kind({
    title: 'Tempo schermo',
    to: '/life?vista=settimana',
    decode: async (d) => {
      const r = await decodeScreenParam(d)
      return r.ok ? { ok: true as const, payload: r.days } : r
    },
    load: () => db.lifeScreenDays.toArray(),
    plan: (days: ScreenFileDay[], stored) => planScreenImport(days, stored, 0),
    // Upsert by day: only the new and changed days; 0 = already up to date.
    writes: (plan) => plan.upserts.length,
    Preview: ScreenImportPreview,
    apply: applyScreenImport,
  }),
  'auto-days': kind({
    title: 'Abitudini automatiche',
    to: '/habits',
    decode: async (d) => {
      const r = await decodeAutoParam(d)
      return r.ok ? { ok: true as const, payload: r.days } : r
    },
    load: () => db.lifeAutoDays.toArray(),
    plan: (days: AutoFileDay[], stored) => planAutoImport(days, stored, 0),
    // Upsert by day, merged per key: only the new and changed days; 0 = already up to date.
    writes: (plan) => plan.upserts.length,
    Preview: AutoDaysImportPreview,
    apply: applyAutoDaysImport,
  }),
  ticks: kind({
    title: 'Spunte da Things',
    to: '/life',
    decode: async (d) => {
      const r = await decodeTicksParam(d)
      return r.ok ? { ok: true as const, payload: r.ticks } : r
    },
    load: () => db.lifeDayFocus.toArray(),
    plan: (ticks, stored) => planTicks(ticks, stored, 0),
    // Only lines still open here; 0 = already ticked.
    writes: (plan) => plan.upserts.length,
    Preview: TicksImportPreview,
    apply: applyTicksImport,
  }),
}
