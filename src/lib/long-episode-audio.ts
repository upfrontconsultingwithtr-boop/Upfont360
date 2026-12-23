/** Long spoken programmes use individual scheduled, mono dialogue buffers.
 * A complete stereo 48kHz timeline would allocate 460MB for a 20min episode
 * even when silent. Keep gaps off the heap and cap retained PCM explicitly.
 */
export const MAX_EPISODE_MS=25*60_000
export const LONG_MIX_THRESHOLD_MS=300_000
export const DIALOGUE_RATE=32_000
export const MAX_DIALOGUE_BYTES=192*1024*1024
export type ScheduledAudio={url:string;startTime:number;endTime:number}
export function validateEpisodeDuration(totalMs:number){
 if(!Number.isFinite(totalMs)||totalMs<=0||totalMs>MAX_EPISODE_MS)throw new Error('Local recording supports episodes up to 25 minutes.')
}
export function validateDialogueSchedule(files:ScheduledAudio[],totalMs:number){
 validateEpisodeDuration(totalMs)
 const sorted=[...files].sort((a,b)=>a.startTime-b.startTime)
 let last=0
 for(const f of sorted){
  if(!Number.isFinite(f.startTime)||!Number.isFinite(f.endTime)||f.startTime<last||f.endTime<=f.startTime||f.endTime>totalMs||f.endTime-f.startTime>60_000)throw new Error('A dialogue turn is overlapping, outside the programme, or longer than 60 seconds.')
  last=f.endTime
 }
 return sorted
}
export async function prepareLongDialogue(files:ScheduledAudio[],totalMs:number,decode:(url:string)=>Promise<AudioBuffer>,makeMono:(length:number)=>AudioBuffer){
 const sorted=validateDialogueSchedule(files,totalMs)
 const clips:Array<ScheduledAudio&{buffer:AudioBuffer}>=[]
 let retained=0
 for(const file of sorted){
  const decoded=await decode(file.url)
  if(decoded.sampleRate!==DIALOGUE_RATE||!decoded.length||decoded.length>Math.round((file.endTime-file.startTime)*DIALOGUE_RATE/1000))throw new Error('Audio is longer than its scheduled turn or cannot be decoded at the dialogue rate.')
  retained+=decoded.length*4
  if(retained>MAX_DIALOGUE_BYTES)throw new Error('The dialogue exceeds the local audio memory budget.')
  const mono=decoded.numberOfChannels===1?decoded:makeMono(decoded.length)
  if(mono!==decoded){
   const dest=mono.getChannelData(0)
   for(let c=0;c<decoded.numberOfChannels;c++){
    const src=decoded.getChannelData(c)
    for(let i=0;i<src.length;i++)dest[i]+=src[i]/decoded.numberOfChannels
   }
  }
  clips.push({...file,buffer:mono})
 }
 return clips
}
