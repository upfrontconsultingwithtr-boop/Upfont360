'use client'
import {useEffect,useState,type FormEvent} from 'react'
import type {DirectorDraft} from '@/lib/episode-pilot-scene'

type Packet={ headline:string; date:string; primary:string; independent:string; unknown:string; reviewed:boolean }
const KEY='upfront360.news-source-packet.v1'
const EMPTY:Packet={headline:'',date:'',primary:'',independent:'',unknown:'',reviewed:false}
const field='block w-full rounded-md border border-studio-border bg-[#111920] p-2 text-sm'
function source(raw:string){
 const url=new URL(raw)
 if(!['https:','http:'].includes(url.protocol)||url.username||url.password)throw new Error('Enter regular HTTP or HTTPS source links.')
 return url
}
export default function NewsSourceDesk({onDraft}:{onDraft:(draft:DirectorDraft)=>void}){
 const [packet,setPacket]=useState(EMPTY)
 const [ready,setReady]=useState(false)
 const [notice,setNotice]=useState('')
 useEffect(()=>{
  try {
   const raw=JSON.parse(localStorage.getItem(KEY)||'null')
   if(raw){
    const stored={...EMPTY}
    for(const key of ['headline','date','primary','independent','unknown'] as const){if(typeof raw[key]==='string')stored[key]=raw[key].slice(0,1200)}
    setPacket(stored) // re-confirm review on a reopened packet
   }
  }catch{}
  setReady(true)
 },[])
 useEffect(()=>{
  if(!ready)return
  try{localStorage.setItem(KEY,JSON.stringify({...packet,reviewed:false}))}catch{}
 },[packet,ready])
 function patch(key:Exclude<keyof Packet,'reviewed'>,value:string){
  setPacket(prev=>({...prev,[key]:value,reviewed:false}));setNotice('')
 }
 function build(event:FormEvent<HTMLFormElement>){
  event.preventDefault()
  const headline=packet.headline.trim().slice(0,240)
  if(!packet.reviewed||!headline||!packet.date||!packet.unknown.trim()){setNotice('Complete the source packet and confirm your verification first.');return}
  try {
   const primary=source(packet.primary), corroboration=source(packet.independent)
   if(primary.hostname.replace(/^www\./,'')===corroboration.hostname.replace(/^www\./,''))throw new Error('Add corroboration from a different publisher. Different domains are not proof of independent reporting; check whether they rely on the same source.')
   const unknown=packet.unknown.trim().slice(0,240)
   const speech=[headline,'What did the original source actually confirm, and what changed on '+packet.date+'?','What we still need to pin down: '+unknown,'What would justify an update or correction, and where should people check for it?']
   onDraft({version:1,title:'Real Top News · '+headline.slice(0,76),lines:speech.map((text,index)=>({
    speaker:index%2?'reco':'tiff', shot:index===0?'wide':index%2?'closeup-reco':'closeup-tiff',
    text,emotion:'thoughtful',intent:index===0?'open':index===3?'close':'question',
   }))})
   setNotice('Review draft staged. Add on-air attribution before you record. The source links stayed in your notes.')
  }catch(e){setNotice(e instanceof Error ? e.message : 'Check both source links.')}
 }
 return <form className="mt-3 space-y-3" onSubmit={build}>
  <p className="text-sm font-semibold text-amber-300">{packet.reviewed?'Producer review marked · attribution still required':'Editorial hold · verified story needed'}</p>
  <label className="block text-xs">Verified headline or claim<input required className={field} value={packet.headline} maxLength={240} onChange={e=>patch('headline',e.target.value)}/></label>
  <label className="block text-xs">Date of development<input required type="date" className={field} value={packet.date} onChange={e=>patch('date',e.target.value)}/></label>
  <label className="block text-xs">Primary source link<input required type="url" className={field} value={packet.primary} maxLength={1200} onChange={e=>patch('primary',e.target.value)}/></label>
  <label className="block text-xs">Independent corroboration link<input required type="url" className={field} value={packet.independent} maxLength={1200} onChange={e=>patch('independent',e.target.value)}/></label>
  <label className="block text-xs">What remains unknown or disputed?<textarea required className={field} value={packet.unknown} maxLength={240} onChange={e=>patch('unknown',e.target.value)}/></label>
  <label className="flex items-start gap-2 text-xs"><input type="checkbox" checked={packet.reviewed} className="mt-0.5" onChange={e=>setPacket(prev=>({...prev,reviewed:e.target.checked}))}/>I read both sources and checked that the claim is accurate and the corroboration is independent.</label>
  <button type="submit" disabled={!packet.reviewed} className="rounded-lg border border-studio-border px-4 py-2 text-sm font-semibold text-studio-accent disabled:opacity-40">Stage news review draft</button>
  <p className="text-xs text-studio-muted">This desk does not fetch or independently verify news. Links stay as producer notes in this browser.</p>
  {notice&&<p role="status" className="text-xs">{notice}</p>}
 </form>
}
