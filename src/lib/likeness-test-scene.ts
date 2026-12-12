import { EpisodeManifest, PerformanceTurn } from './types'
import { generateVisemeTimings, generateWordTimings } from './lip-sync'

/**
 * Stable 25-second review scene from the private likeness guide. Keep this
 * deterministic so performer, camera, and recording changes are comparable.
 */
export function createLikenessTestScene(): EpisodeManifest {
  const lines = [
    { speaker: 'reco' as const, startTime: 500, duration: 6000, camera: 'wide' as const, text: 'Welcome to Upfront 360. We are testing the studio picture and performance.' },
    { speaker: 'tiff' as const, startTime: 6500, duration: 6000, camera: 'closeup-tiff' as const, text: 'And we are checking that the likeness holds while we talk, listen, and react.' },
    { speaker: 'reco' as const, startTime: 12500, duration: 5000, camera: 'over-shoulder-tiff' as const, text: 'The face, smile, beard, cap, and lighting should stay consistent in motion.' },
    { speaker: 'tiff' as const, startTime: 17500, duration: 7500, camera: 'wide' as const, text: 'That is the standard: recognizable hosts, natural timing, and a clean recorded take.' },
  ]

  const turns: PerformanceTurn[] = lines.map((line, index) => {
    const transcript = generateWordTimings(line.text, 0, 150)
    return {
      id: `likeness-test-${index + 1}`,
      speaker: line.speaker,
      text: line.text,
      audio: { duration: line.duration, state: 'kept' },
      transcript,
      visemes: generateVisemeTimings(transcript),
      emotion: [{ time: 0, state: 'warm', intensity: 0.65 }],
      intent: index === 0 ? 'open' : index === 3 ? 'close' : 'reflect',
      camera: [{ time: 0, shot: line.camera, transitionMs: 450 }],
      listenerBehavior: [{ time: 0, behavior: index === 2 ? 'thinking' : 'nodding', intensity: 0.55 }],
      gestures: index === 1
        ? [{ time: 2200, type: 'lean-in', duration: 700 }]
        : [{ time: 1500, type: 'nod', duration: 500 }],
      startTime: line.startTime,
      duration: line.duration,
    }
  })

  return {
    id: 'likeness-review-25s',
    title: 'Upfront 360° Likeness Review',
    subtitle: 'Stable 25-second comparison scene',
    turns,
    totalDuration: 25000,
    createdAt: '2026-12-12T00:00:00.000Z',
  }
}
