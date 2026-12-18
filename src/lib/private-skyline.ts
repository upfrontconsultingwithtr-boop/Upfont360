import type { CameraShot } from './types'
import type { PerformanceHost } from './host-performance'
import type { Viseme } from './types'

export const SKYLINE_FRAME='/__upfront_private_skyline/bridge.html?v=final-76'

export type SkylineShot='wide'|'tiff-close'|'reco-close'|'reco-listens'
export type SkylinePose={
  shot: SkylineShot
  time: number
  tiff: number
  reco: number
  tiffShape?: Viseme
  recoShape?: Viseme
  tiffDelivery?: { nod:number; tilt:number }
  recoDelivery?: { nod:number; tilt:number }
  tiffPerformance?: { gesture:number; ack:number }
  recoPerformance?: { gesture:number; ack:number }
  recoCap?: boolean
}
export type SkylineRenderer={render(input:SkylinePose):HTMLCanvasElement}

export function skylineShot(shot:CameraShot):SkylineShot {
  if(shot==='closeup-tiff') return 'tiff-close'
  if(shot==='closeup-reco') return 'reco-close'
  return 'wide'
}

export function boundedSkylineDelivery(nod:number|undefined,tilt:number|undefined){
  return {nod:Number.isFinite(nod)?Math.max(-1,Math.min(1,nod!)):0,tilt:Number.isFinite(tilt)?Math.max(-1,Math.min(1,tilt!)):0}
}

export function skylineJaw(viseme:Viseme|undefined,weight:number|undefined,isSpeaking:boolean){
  if(!isSpeaking||!Number.isFinite(weight))return 0
  const vowel=viseme==='aa'||viseme==='oh'||viseme==='oo'||viseme==='ih'
  return Math.max(0,Math.min(1,(weight??0)*(vowel?1.12:.82)))
}
