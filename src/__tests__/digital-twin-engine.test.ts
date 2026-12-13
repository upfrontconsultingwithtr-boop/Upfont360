import { DIGITAL_TWIN_ENGINE, DIGITAL_TWIN_MODES, DIGITAL_TWIN_PIPELINE, isPrivateTwinUrl } from '../lib/digital-twin-engine'
describe('Digital Twin Engine contract', () => {
  it('keeps the two-host engine local-first and connected to production', () => { expect(DIGITAL_TWIN_ENGINE.hosts).toEqual(['tiff', 'reco']); expect(DIGITAL_TWIN_ENGINE.privacy).toBe('browser-local'); expect(DIGITAL_TWIN_ENGINE.capabilities).toContain('Shared chemistry timing'); expect(DIGITAL_TWIN_PIPELINE.at(-1)?.id).toBe('studio') })
  it('exposes both hybrid host directions and guest mode', () => { expect(DIGITAL_TWIN_MODES.map(mode => mode.id)).toEqual(['ai-duo', 'tiff-live-reco-ai', 'reco-live-tiff-ai', 'guest-hybrid']) })
  it('accepts only browser-local reference URLs', () => { expect(isPrivateTwinUrl('blob:https://studio.example/abc')).toBe(true); expect(isPrivateTwinUrl('https://cdn.example/voice.wav')).toBe(false) })
})
