import {episodePreflight} from '../lib/episode-preflight'

const ready={stage:'ready' as const,capture:true,pendingCamera:false,preparing:false,recording:false,
  takeReady:false,needed:2,loaded:2,live:0,voiceOn:true,microphone:true}

test('shows missing local cues, then offers the voice enable action',()=>{
  expect(episodePreflight(ready).label).toBe('Ready to record')
  expect(episodePreflight({...ready,loaded:1})).toMatchObject({label:'Add local voices',detail:expect.stringContaining('complete local audio pack'),action:'import',audio:'1/2 local voice cues'})
  expect(episodePreflight({...ready,voiceOn:false})).toMatchObject({label:'Local voices are off',action:'enable'})
})

test('reports stage, capture, permission, and recording states without requesting a device',()=>{
  expect(episodePreflight({...ready,stage:'loading',capture:null}).label).toBe('Checking the stage')
  expect(episodePreflight({...ready,stage:'failed'}).label).toBe('Stage unavailable')
  expect(episodePreflight({...ready,capture:false}).label).toBe('Rehearsal only')
  expect(episodePreflight({...ready,pendingCamera:true}).label).toBe('Camera request open')
  expect(episodePreflight({...ready,recording:true}).label).toBe('Recording now')
  expect(episodePreflight({...ready,takeReady:true}).label).toBe('Take ready')
  expect(episodePreflight({...ready,live:2,needed:0,microphone:false}).label).toBe('Microphone unavailable')
  expect(episodePreflight({...ready,live:2,needed:0,microphone:true}).label).toBe('Ready for mic check')
})
