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
