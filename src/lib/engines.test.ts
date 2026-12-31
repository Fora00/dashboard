// C4: the engine registry is the one list of sync engines. These checks keep
// it in step with the project registry, the *Sync.ts wrappers, the
// delete_my_cloud_copy RPC (and its client mirror cloudDeleteAllowed) and the
// private-data removal, so a new engine can't be half-wired (siti was once
// missing from the health list).
import '../test/fakeDb'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { CloudSync } from './cloudSync'
import { engines, enginesFor, switchableProjectIds, type PrivateScope } from './engines'
import { privateRemotes, privateTableNames } from './privateData'
import { projects } from './projects'
import { cloudDeleteAllowed } from './syncSwitch'

const LIB = join(process.cwd(), 'src/lib')
const MIGRATIONS = join(process.cwd(), 'supabase/migrations')
const RPC_DEFINITION = /create (or replace )?function public\.delete_my_cloud_copy\(/

/** The newest migration that (re)defines delete_my_cloud_copy: the definition the server runs. */
function latestRpcMigration(): string {
  const files = readdirSync(MIGRATIONS)
    .filter((f) => f.endsWith('.sql'))
    .sort()
    .reverse()
  for (const f of files) {
    const sql = readFileSync(join(MIGRATIONS, f), 'utf8')
    if (RPC_DEFINITION.test(sql)) return sql
  }
  throw new Error('no migration defines delete_my_cloud_copy')
}

const wrapperModules = import.meta.glob('./*Sync.ts')

const remotesOf = (projectId: string): string[] =>
  engines
    .filter((e) => e.sync.projectId === projectId)
    .flatMap((e) => e.sync.localTables().map((t) => t.remote))
    .sort()

/** The projectId -> scope map, checking every engine of a project agrees. */
function scopes(): Map<string, PrivateScope | undefined> {
  const out = new Map<string, PrivateScope | undefined>()
  for (const e of engines) {
    const id = e.sync.projectId
    if (out.has(id)) expect(e.privateScope, `${id}: one scope per project`).toBe(out.get(id))
    else out.set(id, e.privateScope)
  }
  return out
}

/** delete_my_cloud_copy's table arrays, by project id ('learning' = per-user rows). */
function migrationTables(): Map<string, string[]> {
  const sql = latestRpcMigration()
  const fn = sql.slice(sql.search(RPC_DEFINITION))
  const list = (body: string) => [...body.matchAll(/'([a-z_]+)'/g)].map((m) => m[1]!).sort()
  const out = new Map<string, string[]>()
  const learning = /if project = 'learning' then\s+foreach t in array array\[([^\]]*)\]/.exec(fn)
  expect(learning, 'learning array in the migration').not.toBeNull()
  out.set('learning', list(learning![1]!))
  for (const m of fn.matchAll(/when '([a-z-]+)' then array\[([^\]]*)\]/g)) out.set(m[1]!, list(m[2]!))
  expect(out.size, 'owner-only arrays in the migration').toBeGreaterThan(1)
  return out
}

describe('engine registry', () => {
  it('lists each engine once, every projectId in the project registry', () => {
    expect(new Set(engines.map((e) => e.sync)).size).toBe(engines.length)
    const ids = new Set(projects.map((p) => p.id))
    for (const e of engines) {
      if (e.sync.projectId === 'project-prefs') continue
      expect(ids.has(e.sync.projectId), e.sync.projectId).toBe(true)
    }
  })

  it('includes every engine a *Sync.ts wrapper creates', async () => {
    const listed = new Set<CloudSync>(engines.map((e) => e.sync))
    const files = readdirSync(LIB).filter((f) => /Sync\.ts$/.test(f) && f !== 'cloudSync.ts')
    let wrappers = 0
    for (const f of files) {
      if (!readFileSync(join(LIB, f), 'utf8').includes('createCloudSync(')) continue
      wrappers++
      const mod = (await wrapperModules[`./${f}`]!()) as { sync?: CloudSync }
      expect(mod.sync, `${f} exports its engine as \`sync\``).toBeDefined()
      expect(listed.has(mod.sync!), `${f} is in engines.ts`).toBe(true)
    }
    expect(wrappers).toBe(listed.size)
  })

  it('marks every ownerOnly project with an engine as owner-scoped', () => {
    const byId = scopes()
    for (const p of projects) {
      if (p.ownerOnly && byId.has(p.id)) expect(byId.get(p.id), p.id).toBe('owner')
    }
    // Shared projects are never private.
    for (const id of ['links', 'local-transfer', 'project-prefs']) {
      expect(byId.get(id), id).toBeUndefined()
    }
  })

  it('private scopes match delete_my_cloud_copy and cloudDeleteAllowed', () => {
    const byId = scopes()
    const sql = migrationTables()
    const privateIds = [...byId].filter(([, s]) => s).map(([id]) => id)
    expect(privateIds.sort()).toEqual([...sql.keys()].sort())
    for (const id of privateIds) expect(remotesOf(id), id).toEqual(sql.get(id))
    expect(byId.get('learning')).toBe('user')
    for (const [id, scope] of byId) {
      if (id === 'project-prefs') continue
      expect(cloudDeleteAllowed(id, true), `${id} as owner`).toBe(scope !== undefined)
      expect(cloudDeleteAllowed(id, false), `${id} as guest`).toBe(scope === 'user')
    }
  })

  it('privateData covers every private engine table, and nothing shared', () => {
    const remotes = privateRemotes()
    for (const e of engines) {
      for (const t of e.sync.localTables()) expect(remotes.has(t.remote), t.remote).toBe(e.privateScope !== undefined)
    }
    // The pre-C4 hand-kept list, so the derivation can't silently change what a sign-out removes.
    expect(privateTableNames().sort()).toEqual(
      [
        'habits',
        'habitChecks',
        'habitVersions',
        'lifeWeeks',
        'lifeEntries',
        'lifeDayFocus',
        'lifeEngines',
        'lifeEngineWeeks',
        'lifeScreenDays',
        'lifeAutoDays',
        'learningQuiz',
        'learningCards',
        'learningPractice',
        'learningChecks',
        'learningPosition',
        'learningReviews',
        'learningAccess',
        'meals',
        'moneyTotals',
        'moneyBudgets',
        'moneyBudgetChoices',
        'moneyGoals',
        'moneyBalances',
        'moneyTransactions',
        'moneyRecurringChoices',
        'moneyUnusualDismissals',
        'sites',
        'siteNotes',
        'customEvents',
        'eventMarks',
        'eventPrefs',
        'eventInterest',
        'eventInterestProfile',
        'tarotReadings',
        'cucinaFoodNotes',
        'cucinaRecipes',
        'cucinaPantry',
        'cucinaManual',
        'eserciziPlan',
        'eserciziSessions',
        'eserciziRun',
      ].sort(),
    )
  })

  it('maps projects to switchable engines', () => {
    expect(enginesFor('events')).toHaveLength(4)
    expect(enginesFor('siti')).toHaveLength(1)
    expect(enginesFor('project-prefs')).toEqual([])
    const ids = switchableProjectIds()
    expect(ids).not.toContain('project-prefs')
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids).toContain('siti')
  })

  it('gives a guest no switch for projects whose engines are all owner-only (CU7b)', () => {
    const guest = switchableProjectIds({ owner: false })
    for (const id of ['cucina', 'events', 'habits', 'siti', 'money', 'life']) expect(guest).not.toContain(id)
    expect(guest).toContain('learning')
    expect(guest).toContain('links')
    expect(switchableProjectIds({ owner: undefined })).toEqual(guest)
    expect(switchableProjectIds({ owner: true })).toEqual(switchableProjectIds())
  })
})
