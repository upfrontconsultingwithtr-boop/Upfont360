import {performanceTarget,REST_POSE,smoothPerformance} from '../lib/host-performance'

test('host blinks are short, bounded, and offset from each other',()=>{
 const tiff=performanceTarget('tiff',1660,undefined,undefined,false)
 const reco=performanceTarget('reco',1660,undefined,undefined,false)
 expect(tiff.blink).toBe(1)
 expect(reco.blink).toBe(0)
 expect(performanceTarget('tiff',1751,undefined,undefined,false).blink).toBe(0)
 expect(Math.abs(tiff.roll)).toBeLessThan(.02)
})
test('an on-air audio signal raises jaw weight without moving the silent host',()=>{
 const speaking=performanceTarget('tiff',1000,undefined,{viseme:'oh',energy:.7,weight:.8},false)
 const silent=performanceTarget('reco',1000,undefined,undefined,true)
 expect(speaking.mouth).toBeGreaterThan(.5)
 expect(silent.mouth).toBe(0)
 const attack=smoothPerformance(REST_POSE,speaking,33)
 expect(attack.mouth).toBeGreaterThan(0)
 expect(attack.mouth).toBeLessThan(speaking.mouth)
 const release=smoothPerformance(attack,silent,33)
 expect(release.mouth).toBeGreaterThan(0)
 expect(release.mouth).toBeLessThan(attack.mouth)
 expect(release.viseme).toBe('oh')
})
