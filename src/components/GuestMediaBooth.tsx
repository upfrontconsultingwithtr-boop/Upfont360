'use client'
import {useEffect,useRef,useState,type ChangeEvent} from 'react'
import {addTake, type TakeMeta} from '@/lib/take-library'
import {inspectTakeVideo} from '@/lib/take-edit'
import {findLocalGuest,GUEST_STORAGE_KEY,type Guest} from '@/lib/guest-roster'
const MAX_RECORD_SECONDS=120
const MAX_BYTES=200*1048576
const action='rounded-lg border border-studio-border px-4 py-2 text-sm font-semibold text-studio-accent hover:bg-white/10 disabled:opacity-40'
type Capture={file:Blob;type:string;duration:number}
type CaptureState='idle'|'requesting'|'recording'|'finishing'
export default function GuestMediaBooth(){
 const [guest,setGuest]=useState<Guest|null>(null)
 const [ready,setReady]=useState(false)
 const [mode,setMode]=useState<CaptureState>('idle')
 const [capture,setCapture]=useState<Capture|null>(null)
 const [recordView,setRecordView]=useState<MediaStream|null>(null)
 const [url,setUrl]=useState('')
 const [seconds,setSeconds]=useState(0)
 const [title,setTitle]=useState('')
 const [approved,setApproved]=useState(false)
 const [busy,setBusy]=useState(false)
 const [saved,setSaved]=useState('')
 const [notice,setNotice]=useState('')
 const [error,setError]=useState('')
 const video=useRef<HTMLVideoElement>(null)
 const fileInput=useRef<HTMLInputElement>(null)
 const guestId=useRef('')
 const stream=useRef<MediaStream|null>(null)
 const recorder=useRef<MediaRecorder|null>(null)
 const mounted=useRef(false)
 const token=useRef(0)
 const timer=useRef<number>(0)
 const begunAt=useRef(0)
 const saving=useRef(false)
 const checkGuest=()=>findLocalGuest(guestId.current)?.consent==='granted'
 function release(){
  window.clearInterval(timer.current)
  stream.current?.getTracks().forEach(track=>track.stop())
  stream.current=null
 }
 function cancelCapture(){
  token.current++
  const active=recorder.current
  recorder.current=null
  if(active){
   active.onstop=null;active.onerror=null;active.ondataavailable=null
   if(active.state!=='inactive')active.stop()
  }
  release()
 }
 function stopCapture(){
  if(recorder.current?.state==='recording'){
   setMode('finishing')
   recorder.current.stop()
  }
 }
 useEffect(()=>{
  mounted.current=true
  guestId.current=new URLSearchParams(location.search).get('guest')||''
  function refresh(){
   const latest=findLocalGuest(guestId.current)
   setGuest(latest||null);setReady(true)
   if(!latest||latest.consent!=='granted'){
    cancelCapture()
    setMode('idle');setRecordView(null);setCapture(null);setApproved(false)
   }
  }
  const onStorage=(e:StorageEvent)=>{if(e.key===GUEST_STORAGE_KEY||e.key===null)refresh()}
  const onVisibility=()=>{
   if(document.hidden){
    if(recorder.current?.state==='recording'){
     stopCapture();setNotice('Recording stopped when the booth left view. Check your partial clip.')
    }else if(!recorder.current){
     token.current++;setMode('idle')
    }
   }else refresh()
  }
  refresh()
  window.addEventListener('storage',onStorage);document.addEventListener('visibilitychange',onVisibility)
  return ()=>{
   mounted.current=false;cancelCapture()
   window.removeEventListener('storage',onStorage);document.removeEventListener('visibilitychange',onVisibility)
  }
 },[])
 useEffect(()=>{
  if(video.current)video.current.srcObject=recordView
  return ()=>{if(video.current)video.current.srcObject=null}
 },[recordView])
 useEffect(()=>{
  if(!capture){setUrl('');return}
  const next=URL.createObjectURL(capture.file)
  setUrl(next)
  return ()=>URL.revokeObjectURL(next)
 },[capture])
 async function record(){
  if(mode!=='idle'||busy||!checkGuest())return
  setNotice('');setError('');setSaved('');setSeconds(0);setCapture(null);setApproved(false)
  if(typeof MediaRecorder!=='function'||!navigator.mediaDevices?.getUserMedia){
   setError('This browser cannot record camera and microphone here. You can import a finished guest clip instead.')
   return
  }
  const run=++token.current
  setMode('requesting')
  try{
   const media=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:1280},height:{ideal:720},facingMode:'user'},audio:{echoCancellation:true,noiseSuppression:true}})
   if(!mounted.current||token.current!==run||!checkGuest()||document.hidden){
    media.getTracks().forEach(track=>track.stop())
    if(mounted.current&&token.current===run)setMode('idle')
    return
   }
   stream.current=media
   const preferred=['video/webm;codecs=vp8,opus','video/mp4','video/webm'].find(type=>MediaRecorder.isTypeSupported?.(type))
   const current=new MediaRecorder(media,{...(preferred?{mimeType:preferred}:{}),videoBitsPerSecond:2500000})
   recorder.current=current
   const chunks:Blob[]=[]
   current.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
   current.onerror=()=>{
    cancelCapture()
    if(mounted.current){setMode('idle');setRecordView(null);setError('Camera recording stopped unexpectedly. Nothing was saved.')}
   }
   current.onstop=()=>{
    release();recorder.current=null
    if(!mounted.current||token.current!==run)return
    setMode('idle');setRecordView(null)
    if(!checkGuest())return
    if(!chunks.length){setError('Nothing was captured. Let the recording run for a few seconds.');return}
    const type=current.mimeType||chunks[0].type||'video/webm'
    setCapture({file:new Blob(chunks,{type}),type,duration:Math.min(MAX_RECORD_SECONDS,Math.max(.1,(performance.now()-begunAt.current)/1000))})
    setTitle((findLocalGuest(guestId.current)?.name||'Guest')+' · guest spotlight')
   }
   current.start(200);begunAt.current=performance.now()
   setRecordView(media);setMode('recording')
   timer.current=window.setInterval(()=>{
    const elapsed=Math.floor((performance.now()-begunAt.current)/1000)
    setSeconds(Math.min(elapsed,MAX_RECORD_SECONDS))
    if(elapsed>=MAX_RECORD_SECONDS)stopCapture()
   },250)
  }catch(e){
   if(token.current===run){
    cancelCapture();setMode('idle');setRecordView(null)
    setError(e instanceof DOMException&&e.name==='NotAllowedError'
     ?'Camera or microphone permission was blocked. Allow both in browser settings or import a finished clip.'
     :'Could not start camera and microphone. Close other recording apps or import a finished clip.')
   }
  }
 }
 async function importClip(event:ChangeEvent<HTMLInputElement>){
  const file=event.target.files?.[0];event.target.value=''
  if(!file||!checkGuest()||busy||mode!=='idle')return
  setError('');setNotice('');setSaved('')
  if(!/\.(mp4|webm|mov)$/i.test(file.name)||file.size>MAX_BYTES){setError('Choose a browser-playable MP4, WebM, or MOV under 200 MB.');return}
  setBusy(true)
  try{
   const duration=await inspectTakeVideo(file)
   if(!mounted.current||!checkGuest())return
   const type=file.type||(/\.webm$/i.test(file.name)?'video/webm':/\.mov$/i.test(file.name)?'video/quicktime':'video/mp4')
   setCapture({file,type,duration})
   setTitle(file.name.replace(/\.[^.]+$/,'').slice(0,100));setApproved(false)
  }catch{if(mounted.current)setError('That clip could not be played in this browser. Try MP4 or WebM.')}
  finally{if(mounted.current)setBusy(false)}
 }
 async function keep(){
  if(saving.current||!capture||!approved||!checkGuest())return
  saving.current=true;setBusy(true);setError('')
  try {
   const meta:TakeMeta={id:crypto.randomUUID(),title:title.trim()||'Guest spotlight',createdAt:Date.now(),duration:capture.duration,size:capture.file.size,type:capture.type,source:'import',guest:{id:guestId.current,episodePermission:true}}
   await addTake(meta,capture.file)
   if(mounted.current){setSaved(meta.id);setNotice('Guest clip saved in this browser. It is ready for the Edit Bay.');setCapture(null);setApproved(false)}
  }catch{if(mounted.current)setError('Could not save the video. Check space available in this browser.')}
  finally{saving.current=false;if(mounted.current)setBusy(false)}
 }
 const valid=guest?.consent==='granted'
 return <main className="production-shell h-[100dvh] overflow-y-auto px-4 py-6 text-studio-text">
  <div className="mx-auto max-w-5xl space-y-4">
   <nav aria-label="Guest booth navigation" className="flex flex-wrap gap-2"><a href="/?page=guests" className={action}>Guest Green Room</a><a href="/production/director" className={action}>Director & Edit</a></nav>
   <header className="production-hero rounded-2xl border border-studio-border px-5 py-6"><div>
    <p className="production-eyebrow text-xs font-bold uppercase tracking-widest text-[#ead092]">Production rooms / Guest spotlight</p>
    <h1 className="mt-2 text-4xl font-extrabold">The Guest Booth</h1>
    <p className="mt-2 text-sm text-studio-muted">Record a guest on this device or import a clip they sent. In either case, only you can add it to the Edit Bay. Nothing is uploaded or sent.</p>
   </div></header>
   {!ready&&<p role="status">Opening the guest record…</p>}
   {ready&&!valid&&<p role="alert" className="rounded-lg border border-amber-400/40 p-4 text-amber-200">This guest is not cleared for recording. Check their permission in the Guest Green Room before continuing.</p>}
   {valid&&<section className="space-y-4 rounded-xl border border-studio-border bg-[#0d1921] p-4" aria-label="Guest recording controls">
    <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold">{guest?.name} <span className="text-sm font-normal text-studio-muted">· {guest?.role}</span></h2><span className="production-chip">{mode==='recording'?'REC · '+seconds+'s':'LOCAL REVIEW'}</span></div>
    {recordView&&<video ref={video} aria-label="Guest camera preview" autoPlay muted playsInline className="max-h-[48dvh] w-full rounded-lg bg-black"/>}
    {url&&capture&&<video aria-label="Guest clip preview" src={url} controls playsInline className="max-h-[48dvh] w-full rounded-lg bg-black"/>}
    <div className="flex flex-wrap gap-2">
     {mode==='recording'?<button className={action+' bg-red-950 text-red-100'} onClick={stopCapture}>Stop guest recording</button>:
     <button className={action} disabled={mode!=='idle'||busy||!!capture} onClick={()=>void record()}>{mode==='requesting'?'Requesting camera and mic…':mode==='finishing'?'Finishing clip…':'Record guest here'}</button>}
     <button className={action} disabled={mode!=='idle'||busy||!!capture} onClick={()=>fileInput.current?.click()}>Import guest clip</button>
     {mode==='requesting'&&<button className={action} onClick={()=>{cancelCapture();setMode('idle')}}>Cancel camera request</button>}
     <input className="hidden" type="file" ref={fileInput} accept=".mp4,.webm,.mov" aria-label="Guest clip file" onChange={e=>void importClip(e)}/>
    </div>
    <p className="text-xs text-studio-muted">On-device recordings stop after two minutes. Imported clips are limited to 200 MB. This is not a live remote call.</p>
    {capture&&<div className="space-y-2 border-t border-studio-border pt-2">
     <label className="block text-sm">Clip title<input value={title} maxLength={100} onChange={e=>setTitle(e.target.value)} className="mt-1 block w-full rounded-md border border-studio-border bg-black/30 p-2"/></label>
     <label className="flex gap-2 text-sm"><input type="checkbox" checked={approved} onChange={e=>setApproved(e.target.checked)}/>The guest approved use of this specific clip in an episode.</label>
     <div className="flex flex-wrap gap-2"><button className={action} disabled={!approved||busy} onClick={()=>void keep()}>Keep guest clip in Edit Bay</button><button className={action} disabled={busy} onClick={()=>{setCapture(null);setApproved(false);setNotice('Unsaved clip discarded.')}}>Discard unsaved clip</button></div>
    </div>}
    {saved&&<a className={action+' inline-block'} href={'/production/cohost?take='+encodeURIComponent(saved)}>Open saved clip in Edit Bay</a>}
   </section>}
   {notice&&<p role="status" className="text-sm text-studio-accent">{notice}</p>}
   {error&&<p role="alert" className="text-sm text-red-300">{error}</p>}
  </div>
 </main>
}
