import type { EpisodeManifest } from './types'

function stamp(value: number): string {
  const ms = Math.max(0, Math.round(value))
  const parts = [Math.floor(ms / 3600000), Math.floor(ms / 60000) % 60, Math.floor(ms / 1000) % 60]
  return parts.map(p => String(p).padStart(2, '0')).join(':') + ',' + String(ms % 1000).padStart(3, '0')
}

/** Line-level cues use the same measured audio window as the studio timeline.
 * No audio data or raw references go into the editable sidecar. */
export function makeEpisodeSrt(manifest: EpisodeManifest): string {
  const safe = (text: string) => text.replace(/[\r\n\t]+/g, ' ').replace(/[<>]/g, '').trim()
  const labels = { tiff: 'Tiff', reco: 'Reco', guest: 'Guest' }
  return manifest.turns.map((turn, i) => {
    const duration = Math.max(1, Math.min(turn.duration, turn.audio.duration))
    return `${i + 1}\n${stamp(turn.startTime)} --> ${stamp(turn.startTime + duration)}\n${labels[turn.speaker]}: ${safe(turn.text)}`
  }).join('\n\n') + '\n'
}
