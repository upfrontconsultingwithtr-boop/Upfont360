'use client'
import {useEffect,useRef,useState} from 'react'
import Stage from './Stage'
import {useRecording} from '@/hooks/useRecording'
import {downloadTake,takeFileName,videoExtension,addTake} from '@/lib/take-library'
import {DIRECTOR_STORAGE_KEY,readDirectorDraft} from '@/lib/episode-pilot-scene'

const button='rounded-lg border border-studio-border px-4 py-2 text-sm font-semibold text-studio-text hover:bg-white/10 disabled:opacity-40'
export default function LiveAvatarBooth(){
 const canvas=useRef<HTMLCanvasElement>(null)
 const recording=useRecording(canvas)
 const [host,setHost]=useState<'tiff'|'reco'>('tiff')
 const [natural,setNatural]=useState(true)
 const [script,setScript]=useState('Welcome to Upfront 360. Here’s the question we’re bringing to the table today.')
 const [scriptReady,setScriptReady]=useState(false)
 const [title,setTitle]=useState('Live Avatar Rehearsal')
 const [notice,setNotice]=useState('')
 const [starting,setStarting]=useState(false)
 const [saving,setSaving]=useState(false)
 const startLock=useRef(false)
 const live=recording.takeState==='recording'
 const locked=!scriptReady||starting||live
 useEffect(()=>{
  try{const saved=localStorage.getItem('upfront360.avatar-prompter.v1');if(saved!==null)setScript(saved.slice(0,5000))}catch{}
  setScriptReady(true)
 },[])
 useEffect(()=>{
  if(!scriptReady)return
  try{localStorage.setItem('upfront360.avatar-prompter.v1',script)}catch{}
 },[script,scriptReady])
 function loadDirectorLines(){
  try {
   const draft=readDirectorDraft(JSON.parse(localStorage.getItem(DIRECTOR_STORAGE_KEY)||'null'))
   const hostLines=draft.lines.filter(line=>line.speaker===host).map(line=>line.text)
   if(!hostLines.length){setNotice('The saved rundown has no lines for this avatar.');return}
   const full=hostLines.join('\n\n')
   setScript(full.slice(0,5000))
   setNotice(full.length>5000?'Loaded the first 5,000 characters of your part.':'Loaded your lines from the saved Director draft.')
  }catch{setNotice('Apply a draft in the Director’s Room before loading your lines.')}
 }
 useEffect(()=>{
  if(!live)return
  const hidden=()=>{if(document.hidden){recording.stopRecording();setNotice('Stopped when the tab left view. Review your partial take below.')}}
  hidden()
  document.addEventListener('visibilitychange',hidden)
  return ()=>document.removeEventListener('visibilitychange',hidden)
 },[live,recording.stopRecording])
 async function start(){
  if(startLock.current||live)return
  if(canvas.current?.dataset.ready!=='true'){setNotice('Wait for the set to load, then record.');return}
  startLock.current=true;setStarting(true);setNotice('')
  try{await recording.startRecording()}finally{startLock.current=false;setStarting(false)}
 }
 async function keep(){
  if(saving||!recording.audioBlob)return
  setSaving(true);setNotice('')
  try{
   await addTake({id:crypto.randomUUID(),title:title.trim()||'Live Avatar Rehearsal',createdAt:Date.now(),duration:Math.max(.1,recording.duration/1000),size:recording.audioBlob.size,type:recording.audioBlob.type,source:'studio'},recording.audioBlob)
   recording.keepTake();setNotice('Saved to your local Take Library. You can edit it in the Co-Host Studio.')
  }catch{setNotice('Could not save in this browser. Download your recording to keep it.')}finally{setSaving(false)}
 }
 return <section className="space-y-4" aria-label="Live avatar controls">
   <div className="grid gap-3 lg:grid-cols-[minmax(0,2.35fr)_minmax(17rem,1fr)]">
    <div className="relative aspect-video self-start overflow-hidden rounded-2xl border border-studio-border">
     <Stage frame={null} camera={host==='tiff'?'closeup-tiff':'closeup-reco'} width={960} height={540} broadcast naturalPerformance={natural} soloHost={host} isRecording={live} avatarSpeech={{host,signal:recording.lipSync}} canvasRef={canvas} onCapturedFrame={recording.requestVideoFrame}/>
    </div>
    <section aria-label="Presenter console" className="min-w-0 rounded-2xl border border-studio-border bg-[#101c24] p-4">
     <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="text-[10px] font-bold tracking-[.22em] text-[#ead092]">PRESENTER CONSOLE</p>
      <output className={'rounded px-2 py-1 font-mono text-xs '+(live?'bg-red-950 text-red-200':'bg-black/30 text-studio-muted')} aria-label="Recording timer" aria-live="off">
       {recording.isFinalizing?'FINISH · ':live?'REC · ':'STBY · '}{String(Math.floor(recording.duration/60000)).padStart(2,'0')}:{String(Math.floor(recording.duration/1000)%60).padStart(2,'0')}
      </output>
     </div>
     <div className="mt-3 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-end gap-2">
      <label className="min-w-0 text-sm">Avatar<select aria-label="Avatar" className={button+' mt-1 w-full bg-[#101823]'} disabled={locked||!!recording.audioBlob} value={host} onChange={e=>setHost(e.target.value as 'tiff'|'reco')}><option value="tiff">Tiff</option><option value="reco">Reco</option></select></label>
      <button type="button" className={button+' h-full max-h-14 min-w-0 px-2 '+(live?'bg-red-950 text-red-200':'bg-studio-accent/15 text-studio-accent')} disabled={!scriptReady||starting||recording.isFinalizing||(!live&&!!recording.audioBlob)} onClick={()=>live?recording.stopRecording():void start()}>{recording.isFinalizing?'Finishing avatar take…':live?'Stop avatar recording':starting?'Starting microphone…':'Record avatar take'}</button>
     </div>
     <label className="mt-3 grid gap-1 text-[11px] text-studio-muted">Microphone level<meter aria-label="Microphone level" min={0} max={1} value={live?Math.min(1,recording.lipSync.energy*3):0} className="production-meter w-full"/></label>
     <label className="mt-3 block text-sm">Read from your script<textarea value={script} maxLength={5000} disabled={!scriptReady} onChange={e=>setScript(e.target.value)} className="mt-1 block min-h-28 w-full rounded-lg border border-studio-border bg-black/30 p-3 text-base leading-relaxed"/></label>
     <button type="button" disabled={locked} onClick={loadDirectorLines} className="mt-2 rounded-lg border border-studio-border px-2 py-1.5 text-xs text-studio-accent disabled:opacity-40">Load my Director lines</button>
     <label className="mt-3 flex items-center text-xs"><input className="mr-2" type="checkbox" checked={natural} disabled={locked} onChange={e=>setNatural(e.target.checked)}/>Natural host motion</label>
     <p className="mt-3 text-xs text-studio-muted">{recording.isFinalizing?'The browser is assembling your local video.':live?'Mic is recording locally. Keep the tab visible.':'Mic stays off until Record. Mouth movement follows your real voice; it is not word-accurate yet.'}</p>
    </section>
   </div>
   {recording.recordingError&&<p role="alert" className="text-sm text-red-300">{recording.recordingError}</p>}
   {recording.audioUrl&&!live&&<div className="space-y-3 rounded-xl border border-studio-border p-3">
    <video aria-label="Avatar take preview" src={recording.audioUrl} className="max-h-[48dvh] w-full rounded bg-black" playsInline controls/>
    <label className="block text-sm">Take name<input className={button+' ml-2'} maxLength={100} value={title} onChange={e=>setTitle(e.target.value)}/></label>
    <div className="flex flex-wrap gap-2">
     <button className={button} onClick={()=>recording.audioBlob&&downloadTake(recording.audioBlob,takeFileName(title,videoExtension(recording.audioBlob.type)))}>Download avatar take</button>
     <button className={button} disabled={saving||recording.takeState==='kept'} onClick={()=>void keep()}>Keep avatar take</button>
     <button className={button} disabled={saving} onClick={()=>{setNotice('');recording.retake()}}>Retake</button>
    </div>
   </div>}
   <p role="status" className="text-sm text-studio-muted">{notice}</p>
 </section>
}
