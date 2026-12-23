import {DIALOGUE_RATE,MAX_EPISODE_MS,prepareLongDialogue,validateEpisodeDuration,validateDialogueSchedule} from '../lib/long-episode-audio'
const buffer=(n:number,lanes=1)=>{
 const data=Array.from({length:lanes},()=>new Float32Array(n).fill(.25))
 return {sampleRate:DIALOGUE_RATE,length:n,numberOfChannels:lanes,getChannelData:(i:number)=>data[i]} as AudioBuffer
}
test('the 15–20 minute silent or voiced clock is accepted but an unbounded episode is not',()=>{
 for(const ms of [301_000,911_000,1_200_000,MAX_EPISODE_MS])expect(()=>validateEpisodeDuration(ms)).not.toThrow()
 for(const ms of [0,NaN,Infinity,MAX_EPISODE_MS+1])expect(()=>validateEpisodeDuration(ms)).toThrow()
})
test('20 minute dialogue is scheduled in chronological order with no full-duration mix or gaps stored',async()=>{
 const files=Array.from({length:60},(_,i)=>({url:String(i),startTime:i*20000,endTime:i*20000+15000})).reverse()
 let concurrency=0,peak=0
 const clips=await prepareLongDialogue(files,1_200_000,async()=>{peak=Math.max(peak,++concurrency);await Promise.resolve();concurrency--;return buffer(3200,2)},n=>{const mono=buffer(n);mono.getChannelData(0).fill(0);return mono})
 expect(peak).toBe(1);expect(clips).toHaveLength(60);expect(clips[59].startTime).toBe(1_180_000)
 expect(clips.reduce((n,c)=>n+c.buffer.length*4,0)).toBe(768_000)
 expect(clips[0].buffer.getChannelData(0)[0]).toBe(.25)
})
test('out of range, overlapping and overlong tracks cannot silently enter the export',async()=>{
 expect(()=>validateDialogueSchedule([{url:'x',startTime:1,endTime:62_000}],1_200_000)).toThrow()
 const f={url:'x',startTime:0,endTime:1000}
 expect(()=>validateDialogueSchedule([f,f],1_200_000)).toThrow()
 await expect(prepareLongDialogue([f],1_200_000,async()=>buffer(32001),n=>buffer(n))).rejects.toThrow()
})
import {makeSeasonDraft} from '../lib/season-episodes'
import {readDirectorDraft} from '../lib/episode-pilot-scene'
test('full season drafts are editable and round-trip without discarding half the turns',()=>{
 for(const id of ['season-01','season-02','season-03'] as const){
  const d=makeSeasonDraft(id)
  expect(readDirectorDraft(JSON.parse(JSON.stringify(d)))).toEqual(d)
  expect(new Set(d.lines.filter(x=>x.speaker==='tiff').map(x=>x.shot))).toEqual(new Set(['wide','closeup-tiff']))
  expect(new Set(d.lines.filter(x=>x.speaker==='reco').map(x=>x.shot))).toEqual(new Set(['wide','closeup-reco']))
 }
})
