'use client'
import {useEffect,useState} from 'react'
import { PRODUCTION_ROOMS, type ProductionRoomId } from '@/lib/production-rooms'
import { HUB_PAGES, productionHref } from '@/lib/production-hub'
import { createSegmentRundown, SEGMENT_CATALOG, getSegment, type SegmentId } from '@/lib/segment-catalog'
import { makePilotDraft, readDirectorDraft, DIRECTOR_STORAGE_KEY, type DirectorDraft } from '@/lib/episode-pilot-scene'
import {EDITORIAL_PILOTS} from '@/lib/editorial-pilots'
import dynamic from 'next/dynamic'
import GuestRoster from './GuestRoster'
import NewsSourceDesk from './NewsSourceDesk'
function LoadingTools(){return <p role="status" className="rounded-xl border border-studio-border p-4 text-sm text-studio-muted">Loading room controls…</p>}
const CinematicDirector=dynamic(()=>import('./CinematicDirector'),{loading:LoadingTools})
const EpisodeDirector=dynamic(()=>import('./EpisodeDirector'),{loading:LoadingTools})
const EpisodeShelf=dynamic(()=>import('./EpisodeShelf'),{loading:LoadingTools})
const Studio=dynamic(()=>import('./Studio'),{loading:LoadingTools})
const LiveAvatarBooth=dynamic(()=>import('./LiveAvatarBooth'),{loading:LoadingTools})

const field='w-full rounded-lg border border-studio-border bg-[#111920] p-2 text-sm'
const btn='rounded-lg border border-studio-border px-4 py-2 text-sm font-semibold text-studio-accent hover:bg-white/10 disabled:opacity-45'

function DirectorRoom(){
 const [draft,setDraft]=useState(makePilotDraft)
 const [editor,setEditor]=useState(true)
 const [revision,setRevision]=useState(0)
 const [ready,setReady]=useState(false)
 const [note,setNote]=useState('')
 const [segment,setSegment]=useState<SegmentId>('keeping-it-real')
 const [angle,setAngle]=useState('')
 const [research,setResearch]=useState<{links:string[];note:string}|null>(null)
 const [pending,setPending]=useState<DirectorDraft|null>(null)
 const selected=getSegment(segment)!
 useEffect(()=>{
  try{
   const raw=localStorage.getItem(DIRECTOR_STORAGE_KEY)
   if(raw){setDraft(readDirectorDraft(JSON.parse(raw)));setRevision(1)}
  }catch{setNote('Could not open the saved draft. The pilot is loaded.')}
  const topic=new URLSearchParams(window.location.search).get('topic')
  const lane=topic&&getSegment(topic)
  if(lane)setSegment(lane.id)
  setReady(true)
 },[])
 useEffect(()=>{
  setResearch(null)
  try{
   const raw=JSON.parse(localStorage.getItem('upfront360.topic-brief.'+segment)||'null')
   if(raw&&Array.isArray(raw.links)&&raw.links.length===2&&raw.links.every((link:unknown)=>typeof link==='string')&&typeof raw.note==='string'){
    setResearch({links:raw.links,note:raw.note})
   }
  }catch{}
 },[segment])
 function saveDraft(next:DirectorDraft){
  try{localStorage.setItem(DIRECTOR_STORAGE_KEY,JSON.stringify(next));setDraft(next);setNote('Saved in this browser. Open the Co-Host Studio to record live or the AI Episodes page for all-AI production.')}
  catch{setNote('Could not save here. Use Save draft file to download a copy.')}
 }
 function prepSegment(){
  const outline=createSegmentRundown(segment,{angle})
  if(outline.state==='editorial-hold'){setNote('News stays in editorial prep: verify the event and write the attributed script before recording. Source notes are never spoken.');return}
  setPending({version:1,title:outline.segment.title+' · Rundown',lines:outline.lines.map(({speaker,text},i)=>({
   speaker,text,shot:i===0?'wide':speaker==='tiff'?'closeup-tiff':'closeup-reco',emotion:i===0?'warm':'thoughtful',intent:i===0?'open':i===3?'close':'question',pauseAfterMs:450,
  }))})
 }
 function useTemplate(){
  if(!pending)return
  setDraft(pending);setRevision(n=>n+1);setEditor(true);setPending(null)
  setNote('Template loaded in the editor. It won’t replace your saved draft until you press Apply to studio.')
 }
 return <div className="space-y-4">
  <section className="rounded-2xl border border-studio-border bg-[#0d171e] p-4">
   <h2 className="text-lg font-semibold">Segment desk</h2>
   <p className="mb-3 mt-1 text-sm text-studio-muted">Build for healthy debate: start with a clear question, give the other view its best argument, and say what would change your mind.</p>
   <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-4">
    {SEGMENT_CATALOG.map(item=><button className={btn+' text-left '+(segment===item.id?'border-studio-accent bg-studio-accent/15':'')} key={item.id} aria-pressed={segment===item.id} onClick={()=>{setSegment(item.id);setAngle('');setPending(null)}}>{item.title}</button>)}
   </div>
   <div className="mt-4 grid gap-3 rounded-xl border border-studio-border p-3 sm:grid-cols-2">
    <div><h3 className="font-semibold">{selected.title}</h3><p className="text-sm text-studio-muted">{selected.deck}</p><p className="mt-3 text-sm">Guest cue: {selected.guestQuestion}</p><p className="mt-2 text-xs leading-relaxed text-studio-muted">{selected.prep}</p></div>
    <div className="space-y-2">
     {selected.evidenceRequired?<NewsSourceDesk onDraft={setPending}/>:<>
      <label className="block text-xs">Episode angle<input value={angle} maxLength={400} className={field} placeholder={selected.exampleAngle} onChange={e=>setAngle(e.target.value)}/></label>
      <button type="button" className={btn} onClick={prepSegment}>Build segment rundown</button>
     </>}
    </div>
   </div>
   {research&&<details className="mt-3 rounded-xl border border-studio-border p-3 text-sm">
    <summary className="cursor-pointer font-semibold">Staged research notes · not verified</summary>
    <p className="my-2 text-studio-muted">{research.note}</p>
    <ul className="grid gap-1 text-xs text-studio-muted">{research.links.map((link,i)=><li key={i} className="break-all">{link}</li>)}</ul>
   </details>}
   <div className="mt-3 flex flex-wrap gap-2">
    <button className={btn} onClick={()=>setPending(EDITORIAL_PILOTS.repair)}>Read Love pilot</button>
    <button className={btn} onClick={()=>setPending(EDITORIAL_PILOTS.fairness)}>Read Money pilot</button>
    <button className={btn} onClick={()=>setPending(EDITORIAL_PILOTS.hush)}>Read Hush Hush pilot</button>
    <button className={btn} onClick={()=>setPending(EDITORIAL_PILOTS.strings)}>Read Keeping It Real pilot</button>
    <button className={btn} onClick={()=>setPending(EDITORIAL_PILOTS.handoff)}>Read the customer handoff pilot</button>
   </div>
   {pending&&<div className="mt-3 space-y-2 rounded-xl border border-studio-accent/40 p-3">
    <h3 className="font-semibold">{pending.title}</h3>
    <p className="text-xs text-studio-muted">Written for Tiff and Reco to review. These are scripts, not statements either host has made.</p>
    <ol className="max-h-52 list-decimal space-y-2 overflow-y-auto pl-6 text-sm">{pending.lines.map((line,i)=><li key={i}><strong>{line.speaker==='tiff'?'Tiff':'Reco'}: </strong>{line.text}</li>)}</ol>
    <button className={btn} onClick={useTemplate}>Load in editor</button>
    <button className={btn+' ml-2'} onClick={()=>setPending(null)}>Dismiss preview</button>
   </div>}
  </section>
  <CinematicDirector/>
  <div className="flex flex-wrap gap-2"><a href="/production/cohost" className={btn}>Open stage and Take Library</a>{!editor&&<button className={btn} onClick={()=>setEditor(true)}>Open editor</button>}</div>
  {note&&<p role="status" className="text-sm text-studio-accent">{note}</p>}
  {ready&&editor&&<EpisodeDirector key={revision} initial={draft} onApply={saveDraft} onClose={()=>setEditor(false)}/>}
 </div>
}

function RoomSignal({code}:{code:string}){
 return <div aria-hidden="true" className="production-signal">
  <svg viewBox="0 0 300 146" fill="none">
   <path d="M17 76h49l15-25 17 52 11-28h30l13-31 16 65 10-33h27l10-15 13 24 9-10h46" stroke="#9df2de" strokeWidth="2"/>
   <path d="M17 76h266M150 12v122M46 34h208M46 118h208" stroke="#8cb4aa" strokeOpacity=".24" strokeDasharray="3 5"/>
   <circle cx="150" cy="76" r="49" stroke="#e1bd7b" strokeOpacity=".45"/>
   <circle cx="150" cy="76" r="61" stroke="#94d6c7" strokeOpacity=".32" strokeDasharray="2 6"/>
   <circle cx="19" cy="76" r="4" fill="#eac789"/><circle cx="282" cy="75" r="4" fill="#eac789"/>
  </svg>
  <div className="production-signal-caption"><span>CHANNEL {code}</span><span>STUDIO MONITOR</span></div>
 </div>
}

export default function ProductionRoom({room}:{room:ProductionRoomId}){
 const current=PRODUCTION_ROOMS.find(entry=>entry.id===room)!
 return <main className="production-shell h-[100dvh] overflow-y-auto text-studio-text" id="production-room">
  <header className="production-nav sticky top-0 z-40 border-b border-studio-border px-4 py-2 sm:px-6">
   <div className="mx-auto max-w-6xl">
    <div className="flex items-center justify-between gap-3"><a className="production-wordmark text-sm font-black tracking-[.24em] text-studio-accent" href="/">UPFRONT 360°</a><a className="text-xs text-studio-muted hover:text-studio-accent" href="/">Command Hub</a></div>
    <nav aria-label="Production rooms" className="mt-2 flex flex-wrap gap-1.5">
     {HUB_PAGES.slice(1).map(entry=>{
      const href=productionHref(entry.id)
      const active=href==='/production/'+room
      return <a key={entry.id} href={href} aria-current={active?'page':undefined} className={btn+' !px-2.5 !py-1.5 '+(active?'border-studio-accent bg-studio-accent/15':'text-studio-muted')}>{entry.label}</a>
     })}
     <a className={btn+' !px-2.5 !py-1.5'} href="/production/reference-lab">Reference Lab</a>
    </nav>
   </div>
  </header>
  <div className="mx-auto max-w-6xl space-y-4 px-3 py-4 sm:space-y-6 sm:px-6 sm:py-6">
   <section className="production-hero overflow-hidden rounded-2xl border border-studio-border p-5 sm:p-8">
    <div className="production-hero-copy">
    <p className="production-eyebrow text-[11px] font-bold uppercase tracking-[.3em] text-[#ead092]">Production rooms / {current.code}</p>
    <h1 className="mt-3 text-3xl font-extrabold leading-tight sm:text-5xl">{current.heading}</h1>
    <p className="mt-2 max-w-xl text-sm text-[#c8dce0] sm:text-base">{current.detail}</p>
    <div className="mt-4 flex flex-wrap gap-2"><span className="production-chip">STUDIO PREVIEW</span><span className="production-chip">BROWSER-LOCAL</span></div>
    </div><RoomSignal code={current.code}/>
   </section>
   {room==='episodes'&&<EpisodeShelf/>}
   {room==='live-avatar'&&<LiveAvatarBooth/>}
   {room==='cohost'&&<div className="space-y-3">
    <p className="text-sm text-studio-muted">Choose <strong>Live Tiff + AI Reco</strong> or <strong>AI Tiff + Live Reco</strong>. Import the audio files for the AI lines, then read the live lines when cued. The counterpart does not improvise in this build.</p>
    <div className="overflow-hidden rounded-xl border border-studio-border"><Studio workspace="cohost"/></div>
   </div>}
   {room==='director'&&<DirectorRoom/>}
   <div id="production-guests" className="scroll-mt-36"><GuestRoster/></div>
  </div>
 </main>
}
