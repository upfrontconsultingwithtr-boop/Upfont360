'use client'
import {useEffect,useState} from 'react'
import {CINEMATIC_DEFAULT,CINEMATIC_KEY,CINEMATIC_PRESETS,readCinematicPackage,type CinematicPackage} from '@/lib/cinematic-package'
const field='rounded-lg border border-studio-border bg-[#101920] px-3 py-2 text-sm text-studio-text'
export default function CinematicDirector(){
 const [look,setLook]=useState(CINEMATIC_DEFAULT)
 const [ready,setReady]=useState(false)
 const [notice,setNotice]=useState('')
 useEffect(()=>{
  try{setLook(readCinematicPackage(JSON.parse(localStorage.getItem(CINEMATIC_KEY)||'null')))}catch{setNotice('The saved graphics could not be opened.')}
  setReady(true)
 },[])
 function update(patch:Partial<CinematicPackage>){
  const next={...look,...patch}
  setLook(next)
  try{localStorage.setItem(CINEMATIC_KEY,JSON.stringify(next));setNotice('Saved in this browser. The stage uses the package on the next take.')}
  catch{setNotice('Browser storage is unavailable. This package could not be saved.')}
 }
 const selected=CINEMATIC_PRESETS.find(preset=>preset.id===look.preset)!
 const drama=look.preset==='drama-cut'||look.dramaBeats
 return <section className="space-y-4 rounded-2xl border border-studio-border bg-[#101c23] p-4" aria-labelledby="cinematic-package-title">
  <div className="flex flex-wrap justify-between gap-2">
   <div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#eac789]">Director / show graphics</p>
   <h2 id="cinematic-package-title" className="mt-1 text-xl font-semibold">Cinematic package</h2>
   <p className="mt-1 max-w-2xl text-sm text-studio-muted">Free short-drama presentation tools for the same Tiff &amp; Reco stage: faster emotional beats, polished overlays, and safe framing for mobile clips.</p></div>
   <label className="self-center rounded-md border border-studio-border p-2 text-sm"><input type="checkbox" className="mr-2" checked={look.enabled} disabled={!ready} onChange={e=>update({enabled:e.target.checked})}/>Use cinematic package</label>
  </div>
  <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(15rem,1fr)]">
   <div className="grid gap-2">
    <div className="grid gap-2 sm:grid-cols-2">{CINEMATIC_PRESETS.map(preset=><button key={preset.id} type="button" className={field+' text-left '+(look.preset===preset.id?'border-studio-accent':'')} aria-pressed={look.preset===preset.id} disabled={!ready} onClick={()=>update({preset:preset.id,dramaBeats:preset.id==='drama-cut'||look.dramaBeats})}><strong>{preset.label}</strong><span className="block text-xs text-studio-muted">{preset.line}</span>{preset.id==='drama-cut'&&<span className="mt-1 block text-[10px] font-bold uppercase tracking-widest text-[#ffb6c7]">BlinkDrama-inspired pacing</span>}</button>)}</div>
    <label className="text-xs">Title-card subtitle<input className={field+' mt-1 block w-full'} value={look.strap} maxLength={44} disabled={!ready} onChange={e=>update({strap:e.target.value})}/></label>
    <label className="text-xs">Camera movement<select className={field+' mt-1 block w-full'} value={look.camera} disabled={!ready} onChange={e=>update({camera:e.target.value==='cut'?'cut':'dolly'})}><option value="dolly">Smooth camera moves</option><option value="cut">Clean emotional cuts</option></select></label>
    <label className="text-xs">Delivery format<select className={field+' mt-1 block w-full'} value={look.format} disabled={!ready} onChange={e=>update({format:e.target.value==='vertical'?'vertical':'broadcast'})}><option value="broadcast">TV / widescreen master</option><option value="vertical">Mobile / vertical-safe cut</option></select></label>
    <div className="flex flex-wrap gap-3">{(['opening','closing','hostIds','naturalMotion'] as const).map((k,i)=><label className="text-sm" key={k}><input className="mr-1" type="checkbox" checked={look[k]} disabled={!ready} onChange={e=>update({[k]:e.target.checked})}/>{['Opening','End card','Host name cards','Natural host motion'][i]}</label>)}</div>
    <label className="text-sm"><input className="mr-1" type="checkbox" checked={look.dramaBeats} disabled={!ready} onChange={e=>update({dramaBeats:e.target.checked})}/>Drama beat overlays and reaction labels</label>
   </div>
   <div className="grid min-h-36 place-content-center rounded-xl border p-4 text-center" style={{background:selected.ink,borderColor:selected.accent}}>
    <p className="font-mono text-xs tracking-wider" style={{color:selected.accent}}>UPFRONT 360° / STYLE PREVIEW</p><p className="py-4 text-2xl font-extrabold">{selected.label}</p>
    <p className="text-xs" style={{color:selected.gold}}>{look.strap}</p>
    <p className="mt-3 text-[10px] uppercase tracking-[.18em]" style={{color:selected.accent}}>{drama?'STORY BEATS · REACTION CUTS · MOBILE SAFE':'BROADCAST PACKAGE · HOST IDENTIFICATION'}</p>
   </div>
  </div>
  {notice&&<p role="status" className="text-xs text-studio-muted">{notice}</p>}
 </section>
}
