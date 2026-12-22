import type {EpisodeManifest, Speaker} from './types'
import type {EpisodeCast} from './episode-cast'

export const CINEMATIC_KEY='upfront360.cinematic-package.v1'
export const CINEMATIC_PRESETS=[
 {id:'signature',label:'Signature',line:'The Tiff & Reco original',ink:'#07151c',accent:'#85e2cb',gold:'#ecc88a'},
 {id:'after-hours',label:'After Hours',line:'Quiet, warm, and close',ink:'#1b0e1d',accent:'#d0a4e1',gold:'#f0bc85'},
 {id:'news-desk',label:'News Desk',line:'Clear, cool, and composed',ink:'#0b182e',accent:'#9ed5fa',gold:'#eff2fc'},
 {id:'overtime',label:'Overtime',line:'A louder sports treatment',ink:'#102218',accent:'#c2ee8c',gold:'#ffda8a'},
 {id:'drama-cut',label:'Drama Cut',line:'Short-form AI drama pacing',ink:'#180b16',accent:'#ffb6c7',gold:'#ffe0aa'},
] as const
export type CinematicPresetId=typeof CINEMATIC_PRESETS[number]['id']
export type CinematicPackage={
 enabled:boolean; preset:CinematicPresetId; strap:string;
 opening:boolean; closing:boolean; hostIds:boolean; naturalMotion:boolean; camera:'dolly'|'cut';
 format:'broadcast'|'vertical'; dramaBeats:boolean;
}
export const CINEMATIC_DEFAULT:CinematicPackage={
 enabled:true,preset:'drama-cut',strap:'WITH TIFF & RECO',opening:true,closing:true,hostIds:true,naturalMotion:true,camera:'dolly',format:'broadcast',dramaBeats:true,
}
export const OPEN_MS=2200, CLOSE_MS=2350

export function readCinematicPackage(raw:unknown):CinematicPackage {
 const item=raw&&typeof raw==='object'?raw as Partial<CinematicPackage>:{}
 const preset=CINEMATIC_PRESETS.find(p=>p.id===item.preset)?.id??CINEMATIC_DEFAULT.preset
 return {
  enabled:typeof item.enabled==='boolean'?item.enabled:CINEMATIC_DEFAULT.enabled,
  preset,
  strap:typeof item.strap==='string'?item.strap.replace(/\s+/g,' ').trim().slice(0,44):CINEMATIC_DEFAULT.strap,
  opening:item.opening!==false,closing:item.closing!==false,hostIds:item.hostIds!==false,
  naturalMotion:item.naturalMotion!==false,
  camera:item.camera==='cut'?'cut':'dolly',
  format:item.format==='vertical'?'vertical':'broadcast',
  dramaBeats:typeof item.dramaBeats==='boolean'?item.dramaBeats:preset==='drama-cut',
 }
}

export function withCinematicHandles(manifest:EpisodeManifest,look:CinematicPackage):EpisodeManifest {
 if(!look.enabled||!manifest.turns.length)return manifest
 const lead=look.opening?Math.max(0,OPEN_MS+250-manifest.turns[0].startTime):0
 return {...manifest,
  totalDuration:manifest.totalDuration+lead+(look.closing?CLOSE_MS:0),
  turns:lead?manifest.turns.map(turn=>({...turn,startTime:turn.startTime+lead})):manifest.turns,
 }
}

export type CinematicFrame = {
 look:CinematicPackage; phase:'standby'|'opening'|'program'|'closing'; elapsed:number;
 programTitle:string; cast:EpisodeCast; host:Exclude<Speaker,'guest'>|null;
}

export function getCinematicFrame(manifest:EpisodeManifest,look:CinematicPackage,cast:EpisodeCast, ms:number,engaged:boolean):CinematicFrame|undefined{
 if(!look.enabled||!manifest.turns.length)return undefined
 const closingAt=manifest.totalDuration-CLOSE_MS
 const phase=!engaged?'standby':look.opening&&ms<OPEN_MS?'opening':look.closing&&ms>=closingAt?'closing':'program'
 const host=look.hostIds&&phase==='program'
   ?(['tiff','reco'] as const).find(candidate=>{
     const turn=manifest.turns.find(item=>item.speaker===candidate)
     return !!turn&&ms>=turn.startTime&&ms<turn.startTime+Math.min(2200,turn.duration+550)
   })??null:null
 return {look,phase,elapsed:phase==='closing'?ms-closingAt:ms,programTitle:manifest.title,cast,host}
}

export function castDisclosure(cast:EpisodeCast):string{
 return cast==='ai-duo'?'AI PERFORMANCES':cast==='tiff-live'?'LIVE TIFF / AI RECO':
   cast==='reco-live'?'AI TIFF / LIVE RECO':'LIVE HOSTS'
}
