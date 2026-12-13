import type { EpisodeManifest, Speaker } from './types'

export type EpisodeCast = 'ai-duo' | 'tiff-live' | 'reco-live' | 'live-duo'
export const EPISODE_CASTS: { id:EpisodeCast; label:string }[] = [
  { id:'ai-duo', label:'AI Tiff + AI Reco' },
  { id:'tiff-live', label:'Live Tiff + AI Reco' },
  { id:'reco-live', label:'AI Tiff + Live Reco' },
  { id:'live-duo', label:'Both live · shared mic' },
]

export function speakerIsLive(mode:EpisodeCast, speaker:Speaker): boolean {
  return speaker !== 'guest' && (mode === 'live-duo' || mode === `${speaker}-live`)
}

export function splitEpisodeCast(manifest:EpisodeManifest, mode:EpisodeCast) {
  return {
    recorded: manifest.turns.filter(turn => !speakerIsLive(mode,turn.speaker)),
    live: manifest.turns.filter(turn => speakerIsLive(mode,turn.speaker)),
  }
}

export function liveWindows(manifest:EpisodeManifest, mode:EpisodeCast) {
  return splitEpisodeCast(manifest,mode).live.map(turn => ({ start:turn.startTime, end:turn.startTime+turn.duration }))
}

export function withLiveCountIn(manifest:EpisodeManifest,mode:EpisodeCast):EpisodeManifest {
  const lead=manifest.turns[0]?.startTime ?? 0
  const delta=Math.max(0,3000-lead)
  if(!delta || !splitEpisodeCast(manifest,mode).live.length)return manifest
  return {...manifest,totalDuration:manifest.totalDuration+delta,
    turns:manifest.turns.map(turn=>({...turn,startTime:turn.startTime+delta}))}
}
