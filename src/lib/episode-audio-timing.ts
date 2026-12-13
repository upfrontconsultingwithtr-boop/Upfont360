import type { EpisodeManifest } from './types'

/** Fit the scene to measured file lengths, with a short settling beat.
 * Word/viseme timing is proportional, not phoneme alignment. */
export function fitEpisodeToAudio(
  manifest: EpisodeManifest,
  durationsMs: Readonly<Record<string, number>>,
): EpisodeManifest {
  if (!manifest.turns.length || !Object.keys(durationsMs).length) return manifest
  let cursor = manifest.turns[0].startTime
  const turns = manifest.turns.map((turn, index) => {
    const ms = durationsMs[turn.id]
    const next = manifest.turns[index + 1]
    const gap = Math.max(0, (next?.startTime ?? manifest.totalDuration) - turn.startTime - turn.duration)
    const startTime = cursor
    if (!Number.isFinite(ms) || ms <= 0) {
      cursor += turn.duration + gap
      return { ...turn, startTime }
    }
    const spokenMs = turn.transcript.at(-1)?.end || turn.duration || 1
    const scale = ms / spokenMs
    const at = (time: number) => Math.min(ms, Math.round(time * scale))
    // A media element can start fractionally after the visual turn.
    const duration = Math.ceil(ms) + 220
    cursor += duration + gap
    return {
      ...turn,
      startTime,
      duration,
      audio: { ...turn.audio, duration: ms },
      transcript: turn.transcript.map(word => ({ ...word, start: at(word.start), end: at(word.end) })),
      visemes: turn.visemes.map(shape => ({ ...shape, start: at(shape.start), end: at(shape.end) })),
      gestures: turn.gestures.map(cue => ({ ...cue, time: at(cue.time), duration: at(cue.time + cue.duration) - at(cue.time) })),
    }
  })
  return { ...manifest, turns, totalDuration: cursor }
}
