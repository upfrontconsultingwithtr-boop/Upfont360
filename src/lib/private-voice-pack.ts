/**
 * A private, browser-local voice pack. The pack is deliberately represented by
 * object URLs rather than remote URLs so reference recordings never need to be
 * uploaded to Firebase or checked into GitHub.
 */
export interface PrivateVoicePack {
  provider: 'local-clone' | 'local-fallback'
  files: Record<string, string>
  count: number
}

type StoredVoiceEntry = {
  id: string
  type: string
  data: ArrayBuffer
}

type StoredVoicePack = {
  id: 'episode-pilot'
  provider: PrivateVoicePack['provider']
  entries: StoredVoiceEntry[]
  savedAt: number
}

const VOICE_DB_NAME = 'upfront360-private-voice-v1'
const VOICE_DB_VERSION = 1
const VOICE_STORE_NAME = 'packs'
const VOICE_PACK_ID = 'episode-pilot'

function openVoicePackDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null)
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(VOICE_DB_NAME, VOICE_DB_VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(VOICE_STORE_NAME)) {
        db.createObjectStore(VOICE_STORE_NAME, { keyPath: 'id' })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Voice storage unavailable'))
  })
}

function stem(name: string): string {
  return name
    .toLowerCase()
    .replace(/\.[a-z0-9]+$/i, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/**
 * Match the naming produced by tools/render-private-voice-pack.py, while also
 * accepting simple tiff-01 / reco-01 filenames for hand-built packs.
 */
export function mapPrivateVoiceFiles(
  files: File[],
  turns: Array<{ id: string; speaker: string }>,
): PrivateVoicePack {
  const urls: Record<string, string> = {}
  const stems = files.map(file => ({ file, stem: stem(file.name) }))

  turns.forEach((turn, index) => {
    const turnNumber = String(index + 1).padStart(2, '0')
    // The renderer names files episode-pilot-01.wav while the manifest uses
    // episode-pilot-1. Accept both forms so a generated pack imports directly.
    const paddedTurnId = turn.id.replace(/\d+$/, turnNumber)
    const candidates = [
      stem(turn.id),
      stem(paddedTurnId),
      `${turn.speaker}-${turnNumber}`,
      `${turn.speaker}-${index + 1}`,
      `${turn.speaker}-turn-${turnNumber}`,
    ]
    const match = stems.find(item => candidates.includes(item.stem))
    if (match) urls[turn.id] = URL.createObjectURL(match.file)
  })

  return {
    provider: Object.keys(urls).length ? 'local-clone' : 'local-fallback',
    files: urls,
    count: Object.keys(urls).length,
  }
}

export function revokePrivateVoicePack(pack: PrivateVoicePack | null): void {
  if (!pack) return
  Object.values(pack.files).forEach(url => URL.revokeObjectURL(url))
}

/**
 * Keep the imported pack in this browser only. No source path, reference clip,
 * or remote URL is stored; only the selected audio bytes needed for the pilot.
 */
export async function persistPrivateVoicePack(pack: PrivateVoicePack): Promise<void> {
  const db = await openVoicePackDb()
  if (!db) throw new Error('Browser storage unavailable')
  try {
    const entries = await Promise.all(Object.entries(pack.files).map(async ([id, url]) => {
      const response = await fetch(url)
      if (!response.ok) throw new Error(`Could not save ${id}`)
      return {
        id,
        type: response.headers.get('content-type') || 'audio/wav',
        data: await response.arrayBuffer(),
      }
    }))
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(VOICE_STORE_NAME, 'readwrite')
      transaction.objectStore(VOICE_STORE_NAME).put({
        id: VOICE_PACK_ID,
        provider: pack.provider,
        entries,
        savedAt: Date.now(),
      } satisfies StoredVoicePack)
      transaction.oncomplete = () => resolve()
      transaction.onerror = () => reject(transaction.error ?? new Error('Could not save voice pack'))
      transaction.onabort = () => reject(transaction.error ?? new Error('Could not save voice pack'))
    })
  } finally {
    db.close()
  }
}

/** Restore the one-time import for this browser/device, if one exists. */
export async function restorePrivateVoicePack(
  turns: Array<{ id: string; speaker: string }>,
): Promise<PrivateVoicePack | null> {
  const db = await openVoicePackDb()
  if (!db) return null
  try {
    const stored = await new Promise<StoredVoicePack | undefined>((resolve, reject) => {
      const transaction = db.transaction(VOICE_STORE_NAME, 'readonly')
      const request = transaction.objectStore(VOICE_STORE_NAME).get(VOICE_PACK_ID)
      request.onsuccess = () => resolve(request.result as StoredVoicePack | undefined)
      request.onerror = () => reject(request.error ?? new Error('Could not read voice pack'))
    })
    if (!stored?.entries?.length) return null
    const byId = new Map(stored.entries.map(entry => [entry.id, entry]))
    const files: Record<string, string> = {}
    turns.forEach(turn => {
      const entry = byId.get(turn.id)
      if (entry) files[turn.id] = URL.createObjectURL(new Blob([entry.data], { type: entry.type }))
    })
    if (!Object.keys(files).length) return null
    return {
      provider: stored.provider,
      files,
      count: Object.keys(files).length,
    }
  } finally {
    db.close()
  }
}

/** Remove the browser-local pack without touching any source files or uploads. */
export async function clearStoredPrivateVoicePack(): Promise<void> {
  const db = await openVoicePackDb()
  if (!db) return
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(VOICE_STORE_NAME, 'readwrite')
      transaction.objectStore(VOICE_STORE_NAME).delete(VOICE_PACK_ID)
      transaction.oncomplete = () => resolve()
      transaction.onerror = () => reject(transaction.error ?? new Error('Could not clear voice pack'))
      transaction.onabort = () => reject(transaction.error ?? new Error('Could not clear voice pack'))
    })
  } finally {
    db.close()
  }
}

/** Object URLs only. Reading metadata doesn't require a mic or an upload. */
export async function measurePrivateVoicePack(pack: PrivateVoicePack): Promise<Record<string, number>> {
  const measured = await Promise.all(Object.entries(pack.files).map(([id, url]) =>
    new Promise<[string, number]>((resolve, reject) => {
      const audio = document.createElement('audio')
      const cleanup = () => {
        clearTimeout(timer)
        audio.onloadedmetadata = null
        audio.onerror = null
        audio.removeAttribute('src')
        audio.load()
      }
      const failure = () => { cleanup(); reject(new Error(id)) }
      const timer = window.setTimeout(failure, 8000)
      audio.preload = 'metadata'
      audio.onloadedmetadata = () => {
        const durationMs = audio.duration * 1000
        if (!Number.isFinite(durationMs) || durationMs <= 0) { failure(); return }
        cleanup()
        resolve([id, durationMs])
      }
      audio.onerror = failure
      audio.src = url
    }),
  ))
  return Object.fromEntries(measured)
}
