import {auditionSignal} from '../lib/voice-audition'
test('the same public clips produce rest in pauses and mouth shapes during the speaker excerpt',()=>{
 expect(auditionSignal('tiff',.08,3.45).viseme).toBe('rest')
 expect(auditionSignal('tiff',.29,3.45).viseme).toBe('ee')
 expect(auditionSignal('tiff',.95,3.45).weight).toBe(0)
 expect(auditionSignal('reco',1.5,4.65).weight).toBe(0)
 expect(auditionSignal('reco',2.02,4.65).weight).toBeGreaterThan(0)
 expect(auditionSignal('reco',4.65,4.65).weight).toBe(0)
})
test('an incompatible duration or malformed playback clock does not animate',()=>{
 expect(auditionSignal('tiff',.29,4.65).viseme).toBe('rest')
 expect(auditionSignal('reco',NaN,4.65).weight).toBe(0)
 expect(auditionSignal('reco',-1,4.65).weight).toBe(0)
})
