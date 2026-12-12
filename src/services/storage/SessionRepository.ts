import type { MeetingSession } from '../../types'

const DB_NAME = 'flow'
const DB_VERSION = 1
const STORE_NAME = 'sessions'

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'))
  })
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not available'))
      return
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION)

    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' })
        store.createIndex('startedAt', 'startedAt')
      }
    }

    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Could not open IndexedDB'))
  })
}

/**
 * Sessions never leave the device. IndexedDB is used instead of localStorage
 * so that the history can grow without competing with the 5 MB string quota.
 */
export class SessionRepository {
  private dbPromise: Promise<IDBDatabase> | null = null

  private getDb(): Promise<IDBDatabase> {
    if (!this.dbPromise) {
      this.dbPromise = openDatabase().catch((error) => {
        this.dbPromise = null
        throw error
      })
    }
    return this.dbPromise
  }

  async save(session: MeetingSession): Promise<void> {
    const db = await this.getDb()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      tx.objectStore(STORE_NAME).put(session)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error ?? new Error('Could not save session'))
      tx.onabort = () => reject(tx.error ?? new Error('Session save aborted'))
    })
  }

  async getAll(): Promise<MeetingSession[]> {
    const db = await this.getDb()
    const tx = db.transaction(STORE_NAME, 'readonly')
    const result = await requestToPromise(tx.objectStore(STORE_NAME).getAll())
    return (result as MeetingSession[]).sort((a, b) => b.startedAt - a.startedAt)
  }

  async get(id: string): Promise<MeetingSession | undefined> {
    const db = await this.getDb()
    const tx = db.transaction(STORE_NAME, 'readonly')
    return (await requestToPromise(tx.objectStore(STORE_NAME).get(id))) as
      | MeetingSession
      | undefined
  }

  async remove(id: string): Promise<void> {
    const db = await this.getDb()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      tx.objectStore(STORE_NAME).delete(id)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error ?? new Error('Could not delete session'))
    })
  }

  async clear(): Promise<void> {
    const db = await this.getDb()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      tx.objectStore(STORE_NAME).clear()
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error ?? new Error('Could not clear session history'))
    })
  }
}

export const sessionRepository = new SessionRepository()
