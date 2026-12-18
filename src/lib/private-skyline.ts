import type { CameraShot } from './types'
import type { PerformanceHost } from './host-performance'
import type { Viseme } from './types'

export const SKYLINE_FRAME='/__upfront_private_skyline/bridge.html?v=final-78'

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
