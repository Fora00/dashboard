export class KV {
  db: IDBDatabase | null = null
  open() {
    return new Promise<void>((res, rej) => {
      const r = indexedDB.open('zine-sporca', 1)
      r.onupgradeneeded = () => r.result.createObjectStore('kv')
      r.onsuccess = () => {
        this.db = r.result
        res()
      }
      r.onerror = () => rej(r.error)
    })
  }
  get<T>(k: string) {
    return new Promise<T | undefined>((res, rej) => {
      if (!this.db) return rej(new Error('database not open'))
      const q = this.db.transaction('kv').objectStore('kv').get(k)
      q.onsuccess = () => res(q.result as T | undefined)
      q.onerror = () => rej(q.error)
    })
  }
  /** Resolves once the data is really stored: a full disk aborts the transaction after the put succeeded. */
  set(k: string, v: unknown) {
    return new Promise<void>((res, rej) => {
      if (!this.db) return rej(new Error('database not open'))
      const t = this.db.transaction('kv', 'readwrite')
      t.oncomplete = () => res()
      t.onabort = t.onerror = () => rej(t.error ?? new Error('save aborted'))
      t.objectStore('kv').put(v, k)
    })
  }
  close() {
    this.db?.close()
    this.db = null
  }
}
