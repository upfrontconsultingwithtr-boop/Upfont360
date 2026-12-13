export type ReferenceKind = 'audio' | 'video' | 'image' | 'other'
export type ReferenceState = 'ready' | 'unsupported'

export interface TwinReferenceMeta {
  name: string
  kind: ReferenceKind
  mime: string
  sizeBytes: number
  state: ReferenceState
  localOnly: true
}

export function referenceKind(mime: string): ReferenceKind {
  if (mime.startsWith('audio/')) return 'audio'
  if (mime.startsWith('video/')) return 'video'
  if (mime.startsWith('image/')) return 'image'
  return 'other'
}

export function inspectTwinReference(file: Pick<File, 'name' | 'type' | 'size'>): TwinReferenceMeta {
  const kind = referenceKind(file.type)
  return { name: file.name, kind, mime: file.type || 'application/octet-stream', sizeBytes: file.size, state: kind === 'other' ? 'unsupported' : 'ready', localOnly: true }
}

export function formatReferenceSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return 'Unknown size'
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
