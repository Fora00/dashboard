import 'fake-indexeddb/auto'
import { IDBFactory, IDBObjectStore } from 'fake-indexeddb'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { Saver, type SaveWarning } from './saving'
import { KV } from './store'

const parse = (raw: unknown) => raw as string

async function stored() {
  const kv = new KV()
  await kv.open()
  const v = await kv.get<string>('zine')
  kv.close()
  return v
}

/** An editor tab: its saver and the warning it shows now. */
function tab() {
  const saver = new Saver(new KV())
  const t = { saver, warning: null as SaveWarning }
  saver.onWarning = (w) => (t.warning = w)
  return t
}

async function savedByATab(doc: string) {
  const { saver } = tab()
  await saver.open(parse)
  saver.edited()
  await saver.flush(doc)
  saver.close()
}

beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory())
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('a new user, with nothing saved yet, saves', async () => {
  await savedByATab('first')
  expect(await stored()).toBe('first')
})

it('a stale tab going to the background does not overwrite newer work', async () => {
  await savedByATab('old')
  const stale = tab()
  expect(await stale.saver.open(parse)).toBe('old')
  await savedByATab('new')
  await stale.saver.flush('old')
  expect(await stored()).toBe('new')
})

const refuse = () => Promise.reject(new Error('refused'))
it.each<[string, () => void, (raw: unknown) => string]>([
  ['the database does not open', () => vi.spyOn(KV.prototype, 'open').mockImplementationOnce(refuse), parse],
  ['the zine cannot be read', () => vi.spyOn(KV.prototype, 'get').mockImplementationOnce(refuse), parse],
  ['the read never answers', () => vi.spyOn(KV.prototype, 'get').mockReturnValueOnce(new Promise(() => {})), parse],
  [
    'the saved zine is broken',
    () => {},
    () => {
      throw new Error('broken')
    },
  ],
])('%s: later edits never replace the saved zine, and it says so', async (_, breakIt, read) => {
  await savedByATab('mine')
  breakIt()
  const t = tab()
  await t.saver.open(read, 20)
  t.saver.edited()
  await t.saver.flush('blank')
  expect(await stored()).toBe('mine')
  expect(t.warning).toBe('load')
})

it('storage full (the write succeeds, then the transaction aborts): warns, and the next flush retries', async () => {
  const t = tab()
  await t.saver.open(parse)
  // oxlint-disable-next-line typescript/unbound-method -- called with its own `this` below
  const put = IDBObjectStore.prototype.put
  vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementationOnce(function (this: IDBObjectStore, ...args) {
    const r = put.apply(this, args)
    r.addEventListener('success', () => this.transaction.abort())
    return r
  })
  t.saver.edited()
  await t.saver.flush('work')
  expect(t.warning).toBe('save')
  expect(await stored()).toBeUndefined()
  await t.saver.flush('work')
  expect(t.warning).toBeNull()
  expect(await stored()).toBe('work')
})
