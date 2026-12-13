import { formatReferenceSize, inspectTwinReference, referenceKind } from '../lib/twin-reference-vault'

describe('private twin reference vault', () => {
  it('classifies supported local reference media', () => {
    expect(referenceKind('audio/mp4')).toBe('audio')
    expect(inspectTwinReference({ name: 'New Recording(2).m4a', type: 'audio/mp4', size: 57 * 1024 * 1024 })).toMatchObject({ kind: 'audio', state: 'ready', localOnly: true })
  })
  it('rejects unsupported media without uploading it', () => {
    expect(inspectTwinReference({ name: 'notes.txt', type: 'text/plain', size: 12 }).state).toBe('unsupported')
  })
  it('formats reference sizes for the vault', () => {
    expect(formatReferenceSize(57 * 1024 * 1024)).toBe('57.0 MB')
  })
})
