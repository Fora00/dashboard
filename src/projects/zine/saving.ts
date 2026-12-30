import type { KV } from './store'

/** What the user must know about saving: the saved zine did not open (nothing is written), or a save failed. */
export type SaveWarning = 'load' | 'save' | null

/** An open that gives no answer (iOS can leave IndexedDB hanging) counts as failed after this long. */
const LOAD_TIMEOUT = 10_000

/** When the zine may be written. Two rules protect the saved copy: nothing is written before it was read
 *  successfully, and only unsaved edits are written (an old tab going to the background must not put its copy
 *  over newer work). A failed save leaves its edits unsaved, so the next flush tries again. */
export class Saver {
  load: 'pending' | 'ok' | 'failed' = 'pending'
  onWarning: (w: SaveWarning) => void = () => {}
  private store: KV
  private edits = 0
  private savedEdits = 0

  constructor(store: KV) {
    this.store = store
  }

  /** Reads the saved zine; undefined = none yet, or it could not be read (then `load` is 'failed'). */
  async open<T>(parse: (raw: unknown) => T, timeout = LOAD_TIMEOUT): Promise<T | undefined> {
    let timer: ReturnType<typeof setTimeout> | undefined
    const read = async () => {
      await this.store.open()
      return this.store.get<unknown>('zine')
    }
    try {
      const raw = await Promise.race([
        read(),
        new Promise<never>((_, rej) => {
          timer = setTimeout(() => rej(new Error('IndexedDB non risponde')), timeout)
        }),
      ])
      const doc = raw === undefined ? undefined : parse(raw)
      this.load = 'ok'
      return doc
    } catch (e) {
      console.warn('zine not loaded', e)
      this.load = 'failed'
      this.onWarning('load')
      return undefined
    } finally {
      clearTimeout(timer)
    }
  }

  /** The zine changed: there is something to write. */
  edited() {
    this.edits++
  }

  get canWrite() {
    return this.load === 'ok' && this.edits !== this.savedEdits
  }

  /** Writes the unsaved edits, if any. The write starts before this returns (the page may be closing). */
  async flush(doc: unknown) {
    if (!this.canWrite) return
    const n = this.edits
    try {
      await this.store.set('zine', doc)
      this.savedEdits = n
      this.onWarning(null)
    } catch (e) {
      console.warn('save failed', e)
      this.onWarning('save')
    }
  }

  close() {
    this.store.close()
  }
}
