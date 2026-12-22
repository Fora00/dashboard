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
      if (!this.db) return res(undefined)
      const q = this.db.transaction('kv').objectStore('kv').get(k)
      q.onsuccess = () => res(q.result as T | undefined)
      q.onerror = () => rej(q.error)
    })
  }
  set(k: string, v: unknown) {
    return new Promise<void>((res, rej) => {
      if (!this.db) return res()
      const q = this.db.transaction('kv', 'readwrite').objectStore('kv').put(v, k)
      q.onsuccess = () => res()
      q.onerror = () => rej(q.error)
    })
  }
  close() {
    this.db?.close()
    this.db = null
  }
}
