'use client'
import {useEffect,useRef,useState,type ChangeEvent} from 'react'
import {addTake,readTake,listTakes,downloadTake,takeFileName,videoExtension,type TakeMeta} from '@/lib/take-library'
import {inspectTakeVideo} from '@/lib/take-edit'
import {SEASON_EPISODES} from '@/lib/season-episodes'
const button='rounded-lg border border-studio-border px-4 py-2 text-sm font-semibold text-studio-accent hover:bg-white/10 disabled:opacity-40'

export default function EpisodeShelf(){
 const [rows,setRows]=useState<TakeMeta[]>([])
 const [active,setActive]=useState('')
 const [url,setUrl]=useState('')
 const [video,setVideo]=useState<Blob|null>(null)
 const [note,setNote]=useState('')
 const [error,setError]=useState('')
 const [busy,setBusy]=useState(false)
 const [confirmed,setConfirmed]=useState(false)
 const fileRef=useRef<HTMLInputElement>(null)
 useEffect(()=>{
  let live=true
  listTakes().then(takes=>{if(live)setRows(takes.filter(take=>take.edition==='ai-episode'))}).catch(()=>{if(live)setError('The episode vault could not open in this browser.')})
  return ()=>{live=false}
 },[])
 useEffect(()=>{
  let live=true
  let objectUrl=''
  setUrl('');setVideo(null)
  if(active)readTake(active).then(blob=>{
   if(!live)return
   if(!blob){setError('This episode file is no longer in this browser.');return}
   objectUrl=URL.createObjectURL(blob);setUrl(objectUrl);setVideo(blob)
  }).catch(()=>{if(live)setError('The selected episode could not be opened.')})
  return ()=>{live=false;if(objectUrl)URL.revokeObjectURL(objectUrl)}
 },[active])
 async function importEpisode(event:ChangeEvent<HTMLInputElement>){
  const file=event.target.files?.[0];event.target.value=''
  if(!file||!confirmed||busy)return
  setError('');setNote('')
  if(!/\.(mp4|webm|mov)$/i.test(file.name)||file.size>200*1048576){setError('Choose a playable MP4, WebM, or MOV under 200 MB.');return}
  setBusy(true)
  try {
   const type=file.type||(/\.webm$/i.test(file.name)?'video/webm':/\.mov$/i.test(file.name)?'video/quicktime':'video/mp4')
   const take:TakeMeta={id:crypto.randomUUID(),title:file.name.replace(/\.[^.]+$/,'').slice(0,100)||'AI episode',createdAt:Date.now(),size:file.size,type,source:'import',edition:'ai-episode',duration:await inspectTakeVideo(file)}
   await addTake(take,file)
   setRows(current=>[take,...current]);setActive(take.id);setConfirmed(false)
   setNote('Imported for private review. Nothing was published.')
  }catch(e){setError(e instanceof Error?e.message:'Could not save this episode.')}finally{setBusy(false)}
 }
 const selected=rows.find(row=>row.id===active)
 return <section className="space-y-4" aria-label="AI episode vault">
  <div className="rounded-xl border border-studio-border bg-[#111d24] p-4">
   <p className="text-xs font-semibold uppercase tracking-widest text-studio-accent">Synthetic performances · private review</p>
   <p className="mt-2 text-sm text-studio-muted">Keep a completed all-AI take in the studio or import a finished cut below. This vault does not render a new episode or publish to an audience.</p>
   <div className="mt-4 flex flex-wrap items-center gap-3"><a href="/?scene=episode-pilot" className={button}>Open all-AI recording studio</a><a href="/production/director" className={button}>Write an episode</a></div>
  </div>
  <section className="rounded-xl border border-studio-border bg-[#0d1820] p-4">
   <p className="text-xs font-semibold uppercase tracking-widest text-studio-accent">Season one · AI-only long form</p>
   <h2 className="mt-1 text-lg font-semibold">15–20 minute episode slate</h2>
   <p className="mt-2 max-w-3xl text-sm text-studio-muted">Open a fully timed episode rundown in the new Tiff and Reco AI-only stage. Each episode has a real topic arc, alternating dialogue, camera beats, reactions, captions, and a saved-take workflow.</p>
   <div className="mt-4 grid gap-3 lg:grid-cols-3">{SEASON_EPISODES.map(episode=><a key={episode.id} href={`/production/dual-ai?episode=${episode.id}`} className="group rounded-lg border border-studio-border bg-black/20 p-3 transition hover:border-studio-accent/60 hover:bg-white/5">
    <div className="flex items-start justify-between gap-3"><strong className="text-sm leading-snug text-white">{episode.title}</strong><span className="shrink-0 text-[10px] uppercase tracking-widest text-studio-accent">{episode.minutes}</span></div>
    <p className="mt-2 text-xs leading-relaxed text-studio-muted">{episode.subtitle}</p>
    <span className="mt-3 block text-xs font-semibold text-studio-accent">Open episode →</span>
   </a>)}</div>
  </section>
  <div className="grid gap-4 md:grid-cols-[minmax(14rem,.8fr)_minmax(0,2fr)]">
   <div className="rounded-xl border border-studio-border p-4">
    <h2 className="text-base font-semibold">Finished AI episodes</h2>
    {!rows.length&&<p className="mt-2 text-sm text-studio-muted">No finished AI episodes saved in this browser yet.</p>}
    <ul className="mt-3 grid gap-2">{rows.map(row=><li key={row.id}><button onClick={()=>{setError('');setActive(row.id)}} aria-pressed={active===row.id} className={button+' w-full break-words text-left'}>{row.title} <span className="block text-xs text-studio-muted">{Math.ceil(row.duration)} sec · AI episode</span></button></li>)}</ul>
   </div>
   <div className="min-w-0 rounded-xl border border-studio-border p-4">
    {url&&selected&&video?<><h2 className="mb-2 text-base font-semibold">{selected.title}</h2><video aria-label="AI episode preview" src={url} controls playsInline className="max-h-[55dvh] w-full rounded bg-black"/>
    <button className={button+' mt-3'} onClick={()=>downloadTake(video,takeFileName(selected.title,videoExtension(selected.type)))}>Download episode</button></>:<p className="text-sm text-studio-muted">Select an episode to watch it here.</p>}
    <div className="mt-4 grid gap-2">
     <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)} className="mt-1"/>I have permission to use the voices and likenesses in this file.</label>
     <button className={button+' justify-self-start'} disabled={!confirmed||busy} onClick={()=>fileRef.current?.click()}>{busy?'Checking the video…':'Import finished AI episode'}</button>
     <input ref={fileRef} type="file" className="hidden" aria-label="Import AI episode file" accept=".mp4,.webm,.mov" onChange={e=>void importEpisode(e)}/>
    </div>
   </div>
  </div>
  {note&&<p role="status" className="text-sm text-studio-muted">{note}</p>}
  {error&&<p role="alert" className="text-sm text-red-300">{error}</p>}
 </section>
}
