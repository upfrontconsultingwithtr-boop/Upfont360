import {auditionSignal} from '../lib/voice-audition'
test('known speech and pauses are driven by the correct cue clock',()=>{
 expect(auditionSignal(5,.08,3.45).viseme).toBe('rest')
 expect(auditionSignal(5,.29,3.45).viseme).toBe('ee')
 expect(auditionSignal(5,.95,3.45).weight).toBe(0)
 expect(auditionSignal(2,.7,2.86).weight).toBe(0)
 expect(auditionSignal(2,1.18,2.86).weight).toBeGreaterThan(0)
 expect(auditionSignal(2,2.86,2.86).weight).toBe(0)
})
test('all ten durations animate, while an incompatible duration or malformed clock stays at rest',()=>{
 const durations=[1.2,2.86,1.68,.68,3.45,4.49,1.5,.57,1.68,.70]
 for(const [i,duration] of durations.entries())
  expect(Array.from({length:Math.ceil(duration*100)},(_,sample)=>auditionSignal(i+1,sample*.01,duration)).some(r=>r.weight>.2)).toBe(true)
 expect(auditionSignal(5,.29,4.65).weight).toBe(0)
 expect(auditionSignal(2,NaN,2.86).weight).toBe(0)
 expect(auditionSignal(2,-1,2.86).weight).toBe(0)
 expect(auditionSignal(11,.4,2.86).weight).toBe(0)
})
