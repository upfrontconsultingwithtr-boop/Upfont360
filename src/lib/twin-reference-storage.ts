export interface StoredTwinReference {
  id: string
  name: string
  mime: string
  kind: 'audio' | 'video' | 'image'
  sizeBytes: number
  addedAt: number
}
interface StoredTwinReferenceRecord extends StoredTwinReference { blob: Blob }
const DB_NAME = 'upfront360-private-reference-vault'
const STORE_NAME = 'references'
function openVault(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('This browser does not support private local storage.'))
    const request = indexedDB.open(DB_NAME, 1)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME, { keyPath: 'id' })
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Could not open the local reference vault.'))
  })
}
function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openVault().then(db => new Promise<T>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, mode)
    const request = action(tx.objectStore(STORE_NAME))
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('The local vault operation failed.'))
    tx.oncomplete = () => db.close()
    tx.onerror = () => { db.close(); reject(tx.error ?? new Error('The local vault transaction failed.')) }
  }))
}
export async function saveTwinReference(file: File): Promise<StoredTwinReference> {
  const kind = file.type.startsWith('audio/') ? 'audio' : file.type.startsWith('video/') ? 'video' : file.type.startsWith('image/') ? 'image' : null
  if (!kind) throw new Error('Choose an audio, video, or image reference.')
  const record: StoredTwinReferenceRecord = {
    id: typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${file.size}-${file.name}`,
    name: file.name, mime: file.type || 'application/octet-stream', kind, sizeBytes: file.size,
    addedAt: Date.now(), blob: file,
  }
  await run('readwrite', store => store.put(record))
  const { blob: _privateBlob, ...metadata } = record
  return metadata
}
export async function listTwinReferences(): Promise<StoredTwinReference[]> {
  const records = await run<StoredTwinReferenceRecord[]>('readonly', store => store.getAll())
  return records.map(({ blob: _privateBlob, ...metadata }) => metadata).sort((a,b) => b.addedAt-a.addedAt)
}
export async function readTwinReference(id: string): Promise<Blob | null> {
  const record = await run<StoredTwinReferenceRecord | undefined>('readonly', store => store.get(id))
  return record?.blob ?? null
}
export async function deleteTwinReference(id: string): Promise<void> {
  await run('readwrite', store => store.delete(id))
}
