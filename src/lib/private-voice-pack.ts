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
    const candidates = [
      stem(turn.id),
      `episode-pilot-${turnNumber}`,
      `${turn.speaker}-${turnNumber}`,
      `${turn.speaker}-${index + 1}`,
      `${turn.speaker}-turn-${turnNumber}`,
    ]
    const match = candidates.map(candidate=>stems.find(item=>item.stem===candidate)).find(Boolean)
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

const VOICE_DB = 'upfront360-private-voice-v1'
const VOICE_STORE = 'packs'
const VOICE_KEY = 'episode-pilot'

interface SavedVoicePack {
  id: typeof VOICE_KEY
  signature: string
  entries: Array<{ id:string; audio:Blob; lengthMs:number }>
}

export async function voiceDialogueSignature(turns: Array<{speaker:string;text:string}>): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify(turns.map(turn=>[turn.speaker,turn.text.trim()])))
  const hash = await crypto.subtle.digest('SHA-256',bytes)
  return Array.from(new Uint8Array(hash),byte=>byte.toString(16).padStart(2,'0')).join('')
}

async function openVoiceStorage(): Promise<IDBDatabase> {
  return new Promise((resolve,reject) => {
    if (typeof indexedDB === 'undefined') { reject(new Error('Browser storage is unavailable')); return }
    const request = indexedDB.open(VOICE_DB,1)
    request.onupgradeneeded = () => request.result.createObjectStore(VOICE_STORE,{keyPath:'id'})
    request.onblocked = () => reject(new Error('Voice storage is blocked by another tab'))
    request.onerror = () => reject(request.error)
    request.onsuccess = () => { request.result.onversionchange = () => request.result.close(); resolve(request.result) }
  })
}

async function editStoredAudio(action:(store:IDBObjectStore)=>void): Promise<void> {
  const db = await openVoiceStorage()
  try {
    await new Promise<void>((resolve,reject) => {
      const tx = db.transaction(VOICE_STORE,'readwrite')
      tx.oncomplete = () => resolve()
      tx.onabort = tx.onerror = () => reject(tx.error ?? new Error('Audio could not be saved locally'))
      try { action(tx.objectStore(VOICE_STORE)) } catch(e) { tx.abort(); reject(e) }
    })
  } finally { db.close() }
}

export async function saveVoiceForDialogue(
  signature:string, pack:PrivateVoicePack, durations:Record<string,number>,
): Promise<void> {
  const entries = await Promise.all(Object.entries(pack.files).map(async ([id,url]) => {
    if (!url.startsWith('blob:')) throw new Error('Only local audio can be saved')
    const response = await fetch(url)
    if (!response.ok) throw new Error('Could not read local audio')
    return { id, audio:await response.blob(), lengthMs:durations[id] }
  }))
  await editStoredAudio(store=>store.put({ id:VOICE_KEY,signature,entries } satisfies SavedVoicePack))
}

export async function readVoiceForDialogue(signature:string,turnIds:ReadonlySet<string>): Promise<{
  pack: (PrivateVoicePack & {durations:Record<string,number>}) | null;
  hasSavedAudio: boolean;
}> {
  const db = await openVoiceStorage()
  try {
    const row = await new Promise<SavedVoicePack | undefined>((resolve,reject) => {
      const tx = db.transaction(VOICE_STORE,'readonly')
      const req = tx.objectStore(VOICE_STORE).get(VOICE_KEY)
      req.onerror = () => reject(req.error)
      tx.onabort = () => reject(tx.error)
      req.onsuccess = () => resolve(req.result)
    })
    // An unsigned legacy pack can be cleared, but is never silently assigned
    // to a script. Changing line order, speaker or text also blocks re-use.
    if (!row || row.signature !== signature || !Array.isArray(row.entries)) return {pack:null,hasSavedAudio:!!row}
    const files:Record<string,string> = {}
    const durations:Record<string,number> = {}
    for (const entry of row.entries) {
      if (!entry || !turnIds.has(entry.id) || !(entry.audio instanceof Blob) ||
          !Number.isFinite(entry.lengthMs) || entry.lengthMs <= 0 || files[entry.id]) continue
      files[entry.id] = URL.createObjectURL(entry.audio)
      durations[entry.id] = entry.lengthMs
    }
    const count = Object.keys(files).length
    return {pack:count ? {provider:'local-fallback',files,durations,count} : null,hasSavedAudio:true}
  } finally { db.close() }
}

export function forgetStoredVoice(): Promise<void> {
  return editStoredAudio(store=>store.delete(VOICE_KEY))
}
