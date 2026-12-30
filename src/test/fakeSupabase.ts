// A scriptable stand-in for the slice of the Supabase client that
// src/lib/cloudSync.ts uses (auth.getSession, from().upsert (one row or an
// array)/insert/update().eq().select/delete().eq|in/select,
// channel()/removeChannel). Not a general mock: extend it when the engine
// starts using more of the client.
//
//   const fake = createFakeSupabase()
//   vi.mock('../lib/sync', () => ({ get supabase() { return fake.client } }))
//   fake.failNext('upsert', { code: '42501', message: 'rls' })   // one failure
//   fake.remote.links = [{ id: 'a', ... }]                        // pull() data
//   expect(fake.calls).toEqual([...])
//
// Transport/engine scenarios (cloudSync.test.ts):
//   fake.setNetwork('down')              // every request fails like a fetch failure (status 0, no code)
//   fake.rejectWith((t, op, id) => ...)  // persistent per-call rejection (returns a FakeError or null)
//   const release = fake.holdSelects()   // selects snapshot NOW, deliver on release() (pull race)
//   fake.selectOverride.test_items = [...]    // raw rows select() returns, malformed ones included
//   select(cols).gt('id', x).order('id').limit(n) // keyset paging, honoured (as is .range(a, b) and .eq(col, v));
//                                        // any response is capped at fake.limits.maxRows (1000)
//   fake.signIn('other-user', 'a@b.c')   // switch the session's user (optionally with an email)
//   fake.emit('test_items', { eventType: 'UPDATE', new: row, old: null })  // a realtime event
// Responses carry `status` like supabase-js (201/204/200; errors default to 400).
export interface FakeError {
  code?: string
  message: string
  /** HTTP status the server answered with (default 400). */
  status?: number
}

const NETWORK_ERROR: FakeError = { message: 'TypeError: Failed to fetch', code: '', status: 0 }

export type FakeOp = 'upsert' | 'insert' | 'update' | 'delete' | 'select'

export interface FakeCall {
  table: string
  op: FakeOp
  /** insert / update: the row; upsert: the row (an array when batched); delete: the id (an array when
   *  batched with .in()); select: the column list. */
  arg: unknown
}

export function createFakeSupabase() {
  const calls: FakeCall[] = []
  /** What select() returns, per remote table. Upserts/deletes also apply to it. */
  const remote: Record<string, { id: string }[]> = {}
  const failures: { op: FakeOp; error: FakeError; table?: string }[] = []
  /** Ops whose next call reaches the server but whose answer is lost. */
  const lostAnswers: FakeOp[] = []
  function takeLostAnswer(op: FakeOp): boolean {
    const i = lostAnswers.indexOf(op)
    if (i >= 0) lostAnswers.splice(i, 1)
    return i >= 0
  }
  let session: { user: { id: string; email?: string } } | null = { user: { id: 'test-user' } }
  let sessionThrows = false
  const channels: string[] = []
  let network: 'up' | 'down' = 'up'
  let rejecter: ((table: string, op: FakeOp, id: string) => FakeError | null) | null = null
  let selectGate: Promise<void> | null = null
  const selectOverride: Record<string, unknown[]> = {}
  const handlers: Record<string, ((payload: unknown) => void)[]> = {}
  /** PostgREST max_rows: the most rows one select response can carry. */
  const limits = { maxRows: 1000 }

  function failure(op: FakeOp, table: string, id: string): FakeError | null {
    if (network === 'down') return NETWORK_ERROR
    return takeFailure(op, table) ?? rejecter?.(table, op, id) ?? null
  }
  /** One request touching `ids`: a network failure, a queued failNext, or the
   *  first row the rejecter refuses (one bad row fails the whole statement). */
  function failureOf(op: FakeOp, table: string, ids: string[]): FakeError | null {
    if (network === 'down') return NETWORK_ERROR
    const queued = takeFailure(op, table)
    if (queued) return queued
    for (const id of ids) {
      const e = rejecter?.(table, op, id)
      if (e) return e
    }
    return null
  }
  const fail = (e: FakeError) => ({ error: { message: e.message, code: e.code ?? '' }, status: e.status ?? 400 })

  function takeFailure(op: FakeOp, table: string): FakeError | null {
    const i = failures.findIndex((f) => f.op === op && (!f.table || f.table === table))
    if (i < 0) return null
    return failures.splice(i, 1)[0]!.error
  }

  const client = {
    auth: {
      getSession: async () => {
        if (sessionThrows) throw new Error('getSession failed')
        return { data: { session } }
      },
    },
    from(table: string) {
      return {
        // One call per request: a batched upsert(rows[]) / delete().in('id', ids)
        // is ONE call whose arg is the array. All or nothing like one SQL
        // statement: any rejected row fails the whole request.
        upsert: async (rowOrRows: { id: string } | { id: string }[]) => {
          calls.push({ table, op: 'upsert', arg: rowOrRows })
          const rows = Array.isArray(rowOrRows) ? rowOrRows : [rowOrRows]
          const error = failureOf(
            'upsert',
            table,
            rows.map((r) => r.id),
          )
          if (error) return fail(error)
          const stored = (remote[table] ??= [])
          for (const row of rows) {
            const i = stored.findIndex((r) => r.id === row.id)
            if (i >= 0) stored[i] = row
            else stored.push(row)
          }
          return { error: null, status: 201 }
        },
        // insert(row).select(): refused as 23505 when the id is taken.
        insert: (row: { id: string }) => ({
          select: async () => {
            calls.push({ table, op: 'insert', arg: row })
            const error = failureOf('insert', table, [row.id])
            if (error) return { data: null, ...fail(error) }
            const stored = (remote[table] ??= [])
            if (stored.some((r) => r.id === row.id))
              return { data: null, ...fail({ code: '23505', message: 'duplicate key', status: 409 }) }
            stored.push(row)
            if (takeLostAnswer('insert')) return { data: null, ...fail(NETWORK_ERROR) }
            return { data: [{ id: row.id }], error: null, status: 201 }
          },
        }),
        // update(row).eq(col, v)….select(): every row that matches all the filters; data = the rows changed.
        update: (row: { id: string }) => {
          const equal: [string, unknown][] = []
          const query = {
            eq(col: string, v: unknown) {
              equal.push([col, v])
              return query
            },
            select: async () => {
              calls.push({ table, op: 'update', arg: row })
              const error = failureOf('update', table, [row.id])
              if (error) return { data: null, ...fail(error) }
              const hit = (r: { id: string }) =>
                equal.every(([col, v]) => (r as unknown as Record<string, unknown>)[col] === v)
              const stored = (remote[table] ??= [])
              const changed = stored.filter(hit).map((r) => ({ id: r.id }))
              remote[table] = stored.map((r) => (hit(r) ? { ...r, ...row } : r))
              if (takeLostAnswer('update')) return { data: null, ...fail(NETWORK_ERROR) }
              return { data: changed, error: null, status: 200 }
            },
          }
          return query
        },
        delete: () => {
          const del = async (arg: string | string[]) => {
            calls.push({ table, op: 'delete', arg })
            const ids = Array.isArray(arg) ? arg : [arg]
            const error = failureOf('delete', table, ids)
            if (error) return fail(error)
            remote[table] = (remote[table] ?? []).filter((r) => !ids.includes(r.id))
            return { error: null, status: 204 }
          }
          return {
            eq: (_col: string, id: string) => del(id),
            in: (_col: string, ids: string[]) => del([...ids]),
          }
        },
        // A PostgREST-like query builder: chain .gt(col, v) / .order(col) /
        // .range(from, to) / .limit(n), then await it. Like the real server, a response never carries more
        // than `limits.maxRows` rows (PostgREST max_rows), so an unpaged select
        // of a big table is silently truncated.
        select: (columns: string) => {
          calls.push({ table, op: 'select', arg: columns })
          let orderBy: string | null = null
          let win: [number, number] | null = null
          let max: number | null = null
          const above: [string, string][] = []
          const equal: [string, string][] = []
          const cell = (r: unknown, col: string) => {
            const v = (r as Record<string, unknown> | null)?.[col]
            return typeof v === 'string' || typeof v === 'number' ? String(v) : ''
          }
          const run = async () => {
            const error = failure('select', table, '')
            if (error) return { data: null, ...fail(error) }
            // Snapshot at request time, deliver after the gate (like a real round trip).
            let snapshot: unknown[] = selectOverride[table] ?? (remote[table] ?? []).map((r) => ({ ...r }))
            for (const [col, v] of above) snapshot = snapshot.filter((r) => cell(r, col) > v)
            for (const [col, v] of equal) snapshot = snapshot.filter((r) => cell(r, col) === v)
            if (orderBy) {
              const col = orderBy
              const key = (r: unknown) => cell(r, col)
              snapshot = [...snapshot].sort((a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0))
            }
            if (win) snapshot = snapshot.slice(win[0], win[1] + 1)
            if (max !== null) snapshot = snapshot.slice(0, max)
            snapshot = snapshot.slice(0, limits.maxRows)
            if (selectGate) await selectGate
            return { data: [...snapshot], error: null, status: 200 }
          }
          const query = {
            gt(col: string, value: string) {
              above.push([col, value])
              return query
            },
            eq(col: string, value: string) {
              equal.push([col, value])
              return query
            },
            limit(n: number) {
              max = n
              return query
            },
            order(col: string) {
              orderBy = col
              return query
            },
            range(from: number, to: number) {
              win = [from, to]
              return query
            },
            then<T1, T2 = never>(
              ok?: ((v: Awaited<ReturnType<typeof run>>) => T1 | PromiseLike<T1>) | null,
              ko?: ((e: unknown) => T2 | PromiseLike<T2>) | null,
            ) {
              return run().then(ok, ko)
            },
          }
          return query
        },
      }
    },
    channel(name: string) {
      channels.push(name)
      const ch = {
        on: (_type: string, filter: { table: string }, cb: (payload: unknown) => void) => {
          ;(handlers[filter.table] ??= []).push(cb)
          return ch
        },
        subscribe: () => ch,
      }
      return ch
    },
    removeChannel: async () => 'ok',
  }

  return {
    client,
    calls,
    remote,
    channels,
    selectOverride,
    /** Mutable server limits (maxRows = PostgREST max_rows, default 1000). */
    limits,
    /** `calls` with every batched request expanded into one call per row
     *  (upsert: each row; delete: each id), in order: the per-row view for
     *  tests that check what reached the server, not how many requests. */
    rowCalls(): FakeCall[] {
      return calls.flatMap((c) =>
        c.op !== 'select' && Array.isArray(c.arg) ? c.arg.map((arg: unknown) => ({ ...c, arg })) : [c],
      )
    },
    /** Deliver a realtime postgres_changes payload to the engine's handler(s) for `table`. */
    emit(table: string, payload: { eventType: string; new: unknown; old: unknown }) {
      for (const cb of handlers[table] ?? []) cb(payload)
    },
    setNetwork(n: 'up' | 'down') {
      network = n
    },
    /** Persistent rejection rule, evaluated for every call (after failNext entries). */
    rejectWith(fn: ((table: string, op: FakeOp, id: string) => FakeError | null) | null) {
      rejecter = fn
    },
    /** Hold every select's delivery until the returned release() is called. */
    holdSelects(): () => void {
      let open!: () => void
      selectGate = new Promise<void>((r) => (open = r))
      return () => {
        selectGate = null
        open()
      }
    },
    /** The next matching call fails once with `error` (optionally only for `table`). */
    failNext(op: FakeOp, error: FakeError, table?: string) {
      failures.push(table ? { op, error, table } : { op, error })
    },
    /** The next insert / update is applied on the server, but its answer never arrives. */
    loseNextAnswer(op: 'insert' | 'update') {
      lostAnswers.push(op)
    },
    signOut() {
      session = null
    },
    /** Sign in (optionally as another user, to simulate a user switch). */
    signIn(userId = 'test-user', email?: string) {
      session = email ? { user: { id: userId, email } } : { user: { id: userId } }
    },
    /** getSession() throws (the engine must still release its lock). */
    setSessionThrows(v: boolean) {
      sessionThrows = v
    },
    reset() {
      calls.length = 0
      failures.length = 0
      lostAnswers.length = 0
      for (const k of Object.keys(remote)) delete remote[k]
      for (const k of Object.keys(selectOverride)) delete selectOverride[k]
      for (const k of Object.keys(handlers)) delete handlers[k]
      channels.length = 0
      network = 'up'
      rejecter = null
      selectGate = null
      session = { user: { id: 'test-user' } }
      sessionThrows = false
      limits.maxRows = 1000
    },
  }
}

export type FakeSupabase = ReturnType<typeof createFakeSupabase>
