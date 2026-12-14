'use client'
import {useEffect,useRef,useState} from 'react'
import dynamic from 'next/dynamic'
import {auditionSignal,type AuditionHost} from '@/lib/voice-audition'
import type {VoiceLipSyncState} from '@/lib/voice-lip-sync'

const Stage=dynamic(()=>import('./Stage'),{ssr:false})
type Cue={id:number;host:AuditionHost;speaker:string;file:string;text:string;note:string}
const cueLabel=(cue:Cue)=>(cue.host==='tiff'?'Tiff':'Reco')+' · Cue '+String(cue.id).padStart(2,'0')

export default function VoiceAuditionStage({cues}:{cues:readonly Cue[]}){
 const players=useRef<Record<number,HTMLAudioElement>>({})
 const requested=useRef<number>()
 const [selected,setSelected]=useState(cues[0]?.id??1)
 const [playing,setPlaying]=useState<number>()
 const [focus,setFocus]=useState(false)
 const [notice,setNotice]=useState('')
 const [speech,setSpeech]=useState<{host:AuditionHost;signal:VoiceLipSyncState}>()
 const chosen=cues.find(cue=>cue.id===selected)
 useEffect(()=>{
  const cue=cues.find(cue=>cue.id===playing)
  const audio=cue&&players.current[cue.id]
  if(!cue||!audio)return
  let frame=0
  let last=-Infinity
  const run=(time:number)=>{
   if(audio.paused||audio.ended)return
   if(time-last>=29){
    last=time
    setSpeech(audio.seeking||audio.readyState<2?undefined:{host:cue.host,signal:auditionSignal(cue.id,audio.currentTime,audio.duration)})
   }
   frame=requestAnimationFrame(run)
  }
  frame=requestAnimationFrame(run)
  return ()=>cancelAnimationFrame(frame)
 },[playing,cues])
 function choose(id:number){
  requested.current=id
  setSelected(id);setPlaying(undefined);setSpeech(undefined);setNotice('')
  for(const [key,audio] of Object.entries(players.current))if(Number(key)!==id)audio.pause()
 }
 function stop(id:number){
  if(requested.current!==id)return
  setPlaying(undefined);setSpeech(undefined)
 }
 async function toggle(){
  const audio=players.current[selected]
  if(!audio)return
  if(!audio.paused){audio.pause();return}
  setNotice('')
  try{await audio.play()}catch(error){
   if((error as DOMException)?.name!=='AbortError')setNotice('Playback did not start. Use the cue’s audio controls to try again.')
  }
 }
 return <>
  <div className="mt-3 overflow-hidden rounded-xl border border-teal-200/25 bg-black/40">
   <div className="flex flex-wrap items-center justify-between gap-2 border-b border-teal-200/15 px-3 py-2 sm:px-4">
    <p className="text-xs font-semibold tracking-wide text-[#ead092]" role="status">{playing===selected&&chosen?'Playing '+cueLabel(chosen):'Illustrated screen test · ready'}</p>
    <button type="button" onClick={()=>setFocus(v=>!v)} aria-pressed={focus} className="rounded-md border border-teal-200/30 px-3 py-1.5 text-xs font-semibold text-[#aef5ed]">Speaker close-up</button>
   </div>
   <div className="relative aspect-video" aria-label="Illustrated cast preview" data-playing={playing??'none'}>
    <Stage frame={null} camera={focus?(chosen?.host==='reco'?'closeup-reco':'closeup-tiff'):'wide'} width={960} height={540} broadcast naturalPerformance avatarSpeech={speech}/>
   </div>
   <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2 border-t border-teal-200/15 p-3" aria-label="Stage playback">
    <label className="min-w-0 text-xs text-[#e3f5f2]">Voice cue
     <select aria-label="Voice cue" value={selected} onChange={e=>{const id=Number(e.target.value); if(id!==selected){players.current[selected]?.pause();choose(id)}}} className="mt-1 block min-h-10 w-full rounded-md border border-teal-200/30 bg-[#122b31] px-2 text-xs text-white sm:text-sm">
      {cues.map(cue=><option key={cue.id} value={cue.id}>{cueLabel(cue)}</option>)}
     </select>
    </label>
    <button type="button" aria-pressed={playing===selected} onClick={()=>void toggle()} className="min-h-10 rounded-md border border-teal-200/30 bg-teal-200/10 px-3 py-1.5 text-xs font-semibold text-[#aef5ed] sm:text-sm">{playing===selected?'Pause stage':'Play on stage'}</button>
    {chosen&&<p className="col-span-2 text-sm leading-snug text-[#e2eeec]">{chosen.text}</p>}
   </div>
  </div>
  {notice&&<p className="mt-2 text-sm text-red-200" role="alert">{notice}</p>}
  <details className="mt-3 rounded-lg border border-teal-200/20 p-3">
   <summary className="cursor-pointer text-sm font-semibold text-[#b0e6e0]">All ten clips and transcripts</summary>
   <div className="voice-check-grid">
    {cues.map(cue=><article className="voice-check-card" key={cue.id}>
     <div className="voice-check-card-head"><span className="voice-check-speaker">{cue.speaker}</span><small>{cue.note}</small></div>
     <p className="voice-check-transcript">“{cue.text}”</p>
     <audio ref={el=>{if(el)players.current[cue.id]=el;else delete players.current[cue.id]}} controls preload="none" src={cue.file} aria-label={cueLabel(cue)+' original voice audition'}
      onPlay={()=>choose(cue.id)}
      onPlaying={()=>{if(requested.current===cue.id)setPlaying(cue.id)}}
      onPause={()=>stop(cue.id)} onEnded={()=>stop(cue.id)} onWaiting={()=>stop(cue.id)}
      onError={()=>stop(cue.id)} onSeeking={()=>{if(requested.current===cue.id)setSpeech(undefined)}}
      onSeeked={e=>{if(requested.current===cue.id&&!e.currentTarget.paused)setPlaying(cue.id)}}/>
    </article>)}
   </div>
  </details>
 </>
}
