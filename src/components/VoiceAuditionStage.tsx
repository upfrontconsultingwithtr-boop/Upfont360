'use client'
import {useEffect,useRef,useState} from 'react'
import dynamic from 'next/dynamic'
import {auditionSignal,type AuditionHost} from '@/lib/voice-audition'
import type {VoiceLipSyncState} from '@/lib/voice-lip-sync'
const Stage=dynamic(()=>import('./Stage'),{ssr:false})
type Cue={host:AuditionHost;speaker:string;file:string;text:string;note:string}
export default function VoiceAuditionStage({cues}:{cues:readonly Cue[]}){
 const player=useRef<Partial<Record<AuditionHost,HTMLAudioElement>>>({})
 const requested=useRef<AuditionHost>()
 const [selected,setSelected]=useState<AuditionHost>('tiff')
 const [playing,setPlaying]=useState<AuditionHost>()
 const [focus,setFocus]=useState(false)
 const [notice,setNotice]=useState('')
 const [speech,setSpeech]=useState<{host:AuditionHost;signal:VoiceLipSyncState}>()
 useEffect(()=>{
  if(!playing)return
  const audio=player.current[playing]
  if(!audio)return
  let frame=0
  let last=-1
  const run=(time:number)=>{
   if(audio.paused||audio.ended)return
   if(time-last>=29){
    last=time
    setSpeech(audio.seeking||audio.readyState<2?undefined:{host:playing,signal:auditionSignal(playing,audio.currentTime,audio.duration)})
   }
   frame=requestAnimationFrame(run)
  }
  frame=requestAnimationFrame(run)
  return ()=>cancelAnimationFrame(frame)
 },[playing])
 function choose(host:AuditionHost){
  requested.current=host
  setNotice('')
  setSelected(host);setPlaying(undefined);setSpeech(undefined)
  for(const cue of cues)if(cue.host!==host)player.current[cue.host]?.pause()
 }
 function stop(host:AuditionHost){
  if(requested.current!==host)return
  setPlaying(undefined);setSpeech(undefined)
 }
 async function toggle(host:AuditionHost){
  const audio=player.current[host]
  if(!audio)return
  if(!audio.paused){audio.pause();return}
  setNotice('')
  try{await audio.play()}catch(error){
   if((error as DOMException)?.name!=='AbortError')setNotice('Playback did not start. Use the clip’s audio controls to try again.')
  }
 }
 return <>
  <div className="mt-3 overflow-hidden rounded-xl border border-teal-200/25 bg-black/40">
   <div className="flex flex-wrap items-center justify-between gap-2 border-b border-teal-200/15 px-3 py-2 sm:px-4">
    <p className="text-xs font-semibold tracking-wide text-[#ead092]" role="status">{playing?'Playing '+(playing==='tiff'?'Tiff':'Reco')+'’s original excerpt':'Cast screen test · ready'}</p>
    <button type="button" onClick={()=>setFocus(v=>!v)} aria-pressed={focus} className="rounded-md border border-teal-200/30 px-3 py-1.5 text-xs font-semibold text-[#aef5ed]">Speaker close-up</button>
   </div>
   <div className="relative aspect-video" aria-label="Illustrated cast preview" data-playing={playing??'none'}>
    <Stage frame={null} camera={focus?(selected==='tiff'?'closeup-tiff':'closeup-reco'):'wide'} width={960} height={540} broadcast naturalPerformance avatarSpeech={speech}/>
   </div>
   <div className="grid grid-cols-2 gap-2 border-t border-teal-200/15 p-3" aria-label="Stage playback">
    {cues.map(cue=><button key={cue.host} type="button" aria-pressed={playing===cue.host} onClick={()=>void toggle(cue.host)}
     className="min-h-10 rounded-md border border-teal-200/30 bg-teal-200/10 px-2 py-1.5 text-xs font-semibold text-[#aef5ed] sm:text-sm">{playing===cue.host?'Pause ':'Play '}{cue.host==='tiff'?'Tiff':'Reco'}{playing===cue.host?'':' on stage'}</button>)}
   </div>
  </div>
  <div className="voice-check-grid">
   {cues.map(cue=><article className="voice-check-card" key={cue.host}>
    <div className="voice-check-card-head"><span className="voice-check-speaker">{cue.speaker}</span><small>{cue.note}</small></div>
    <p className="voice-check-transcript">“{cue.text}”</p>
    <audio ref={el=>{if(el)player.current[cue.host]=el;else delete player.current[cue.host]}} controls preload="metadata" src={cue.file} aria-label={cue.speaker+' original voice audition'}
     onPlay={()=>choose(cue.host)}
     onPlaying={()=>{if(requested.current===cue.host)setPlaying(cue.host)}}
     onPause={()=>stop(cue.host)} onEnded={()=>stop(cue.host)} onWaiting={()=>stop(cue.host)}
     onError={()=>stop(cue.host)} onSeeking={()=>{if(requested.current===cue.host)setSpeech(undefined)}}
     onSeeked={e=>{if(requested.current===cue.host&&!e.currentTarget.paused)setPlaying(cue.host)}}/>
   </article>)}
  </div>
  {notice&&<p className="mt-2 text-sm text-red-200" role="alert">{notice}</p>}
 </>
}
