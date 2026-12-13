'use client'
import { useEffect, useId, useState, type FormEvent } from 'react'
const KEY='upfront360.guest-roster.v1', LIMIT=20
const ROLES=['Guest','Panelist','Expert','Correspondent','Caller'] as const
const STATUS={unconfirmed:'Not confirmed',requested:'Requested outside the studio',granted:'Permission to record confirmed',declined:'Do not record'} as const
type Role=typeof ROLES[number]
type Consent=keyof typeof STATUS
type Guest={id:string;name:string;role:Role;consent:Consent}
function readRoster(raw:string|null):Guest[]{
 if(raw===null)return []
 const data:unknown=JSON.parse(raw)
 if(!Array.isArray(data))return []
 const seen=new Set<string>()
 return data.flatMap((g):Guest[]=>{
  if(!g||typeof g.id!=='string'||seen.has(g.id)||typeof g.name!=='string'||!g.name.trim()||!ROLES.includes(g.role)||!Object.prototype.hasOwnProperty.call(STATUS,g.consent))return []
  seen.add(g.id)
  return [{id:g.id,name:g.name.trim().slice(0,80),role:g.role,consent:g.consent}]
 }).slice(0,LIMIT)
}
export default function GuestRoster(){
 const uid=useId()
 const [guests,setGuests]=useState<Guest[]>([])
 const [name,setName]=useState(''),[role,setRole]=useState<Role>('Guest')
 const [ready,setReady]=useState(false),[warning,setWarning]=useState(''),[note,setNote]=useState('')
 useEffect(()=>{
  function load(){try{setGuests(readRoster(localStorage.getItem(KEY)));setWarning('')}catch{setWarning('Guest details could not be loaded from this browser.')}setReady(true)}
  function sync(event:StorageEvent){if(event.key===KEY||event.key===null)load()}
  load();window.addEventListener('storage',sync)
  return ()=>window.removeEventListener('storage',sync)
 },[])
 function save(next:Guest[],message:string){
  setGuests(next);setNote(message)
  try{localStorage.setItem(KEY,JSON.stringify(next));setWarning('')}catch{setWarning('Changes could not be saved and may be lost when you leave.')}
 }
 function add(event:FormEvent<HTMLFormElement>){
  event.preventDefault()
  const clean=name.trim().slice(0,80)
  if(!ready||!clean||guests.length>=LIMIT)return
  if(guests.some(g=>g.name.toLowerCase()===clean.toLowerCase())){setNote('That name is already on the guest list.');return}
  save([...guests,{id:crypto.randomUUID(),name:clean,role,consent:'unconfirmed'}],clean+' added to the guest list.')
  setName('');setRole('Guest')
 }
 const field='w-full rounded-md border border-studio-border bg-[#13151a] px-3 py-2 text-sm text-studio-text'
 return <section aria-labelledby={uid+'-guest-title'} className="rounded-2xl border border-studio-border bg-black/20 p-4 text-studio-text">
  <h2 id={uid+'-guest-title'} className="text-base font-semibold">Guest list</h2>
  <p className="mt-1 text-xs text-studio-muted">Shared across studio pages in this browser. This list does not send invitations or connect guests. Mark permission only after the guest has directly agreed to be recorded.</p>
  <form onSubmit={add} className="mt-4 grid grid-cols-1 items-end gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(7rem,auto)_auto]">
   <label className="grid gap-1 text-xs">Guest display name<input className={field} required maxLength={80} value={name} onChange={e=>setName(e.target.value)}/></label>
   <label className="grid gap-1 text-xs">Role<select className={field} value={role} onChange={e=>setRole(e.target.value as Role)}>{ROLES.map(option=><option key={option}>{option}</option>)}</select></label>
   <button type="submit" disabled={!ready||!name.trim()||guests.length>=LIMIT} className="rounded-md border border-studio-border bg-studio-accent/15 px-3 py-2 text-sm font-semibold text-studio-accent disabled:opacity-40">Add guest</button>
  </form>
  {ready&&!guests.length&&<p className="mt-3 text-xs text-studio-muted">No guests added yet.</p>}
  <ul aria-label="Saved guests" className="mt-3 grid gap-2">{guests.map(g=><li key={g.id} className="grid items-end gap-2 rounded-md border border-studio-border p-2 sm:grid-cols-[minmax(0,1fr)_minmax(10rem,auto)_auto]">
   <div className="min-w-0 self-center"><strong className="block break-words text-sm">{g.name}</strong><span className="text-xs text-studio-muted">{g.role}</span></div>
   <label className="grid gap-1 text-xs">Recording consent<select aria-label={'Recording consent for '+g.name} className={field} value={g.consent} onChange={e=>{const consent=e.target.value as Consent;save(guests.map(row=>row.id===g.id?{...row,consent}:row),'Recording consent updated for '+g.name+'.')}}>
    {Object.entries(STATUS).map(([key,label])=><option key={key} value={key}>{label}</option>)}
   </select></label>
   <button type="button" aria-label={'Remove guest '+g.name} className="rounded-md border border-studio-border p-2 text-xs" onClick={()=>save(guests.filter(row=>row.id!==g.id),g.name+' removed from the guest list.')}>Remove</button>
  </li>)}</ul>
  <p role="status" className="mt-2 text-xs text-studio-muted">{note}</p>
  {warning&&<p role="alert" className="mt-2 text-xs text-amber-300">{warning}</p>}
 </section>
}
