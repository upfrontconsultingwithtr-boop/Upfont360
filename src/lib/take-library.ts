export interface TakeRange { start: number; end: number }
export interface TakeMeta {
  id: string
  title: string
  createdAt: number
  duration: number // seconds
  size: number
  type: string
  source: 'studio' | 'import'
  edition?: 'ai-episode'
  guest?: { id:string; episodePermission:true }
  captions?: string
  range?: TakeRange
}

const DATABASE = 'upfront360.edit-bay.v1'

function openLibrary(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') { reject(new Error('Browser storage is unavailable')); return }
    const request = indexedDB.open(DATABASE, 1)
    request.onupgradeneeded = () => {
      request.result.createObjectStore('takes', { keyPath: 'id' })
      request.result.createObjectStore('media')
    }
    request.onerror = () => reject(request.error)
    request.onblocked = () => reject(new Error('Another studio tab is blocking access'))
    request.onsuccess = () => { request.result.onversionchange = () => request.result.close(); resolve(request.result) }
  })
}

async function readStore<T>(store: 'takes' | 'media', requestFor: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openLibrary()
  try {
    return await new Promise((resolve,reject) => {
      const tx = db.transaction(store, 'readonly')
      const request = requestFor(tx.objectStore(store))
      tx.onabort = () => reject(tx.error)
      request.onerror = () => reject(request.error)
      request.onsuccess = () => resolve(request.result)
    })
  } finally { db.close() }
}

async function writeStores(names: Array<'takes' | 'media'>, work: (tx: IDBTransaction) => void) {
  const db = await openLibrary()
  try {
    await new Promise<void>((resolve,reject) => {
      const tx = db.transaction(names, 'readwrite')
      tx.oncomplete = () => resolve()
      tx.onabort = tx.onerror = () => reject(tx.error ?? new Error('Could not save to browser storage'))
      try { work(tx) } catch (error) { tx.abort(); reject(error) }
    })
  } finally { db.close() }
}

export async function listTakes(): Promise<TakeMeta[]> {
  const rows = await readStore<TakeMeta[]>('takes', s => s.getAll())
  return rows.sort((a,b) => b.createdAt - a.createdAt)
}

export function readTake(id: string): Promise<Blob | undefined> {
  return readStore<Blob | undefined>('media', s => s.get(id))
}

export function addTake(meta: TakeMeta, media: Blob) {
  return writeStores(['takes', 'media'], tx => {
    tx.objectStore('takes').add(meta)
    tx.objectStore('media').add(media, meta.id)
  })
}

export function updateTake(meta: TakeMeta) {
  return writeStores(['takes'], tx => {
    const store = tx.objectStore('takes')
    const current = store.getKey(meta.id)
    current.onsuccess = () => { if (current.result !== undefined) store.put(meta); else tx.abort() }
  })
}

export function removeTake(id: string) {
  return writeStores(['takes', 'media'], tx => {
    tx.objectStore('takes').delete(id)
    tx.objectStore('media').delete(id)
  })
}

export function takeFileName(title: string, suffix: string) {
  const clean = title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,65)
  return (clean || 'upfront-360-take') + suffix
}

export function downloadTake(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 3000)
}

export function videoExtension(type: string) {
  return type.includes('mp4') ? '.mp4' : type.includes('webm') ? '.webm' : type.includes('quicktime') ? '.mov' : '.video'
}
