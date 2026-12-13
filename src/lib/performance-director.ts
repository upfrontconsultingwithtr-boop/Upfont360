import {
  CharacterState, PerformanceTurn, Speaker, CameraShot,
  EmotionState, ListenerBehavior, GazeTarget
} from './types'
import { getVisemeAtTime } from './lip-sync'
import { createDefaultCharacterState } from './character-rig'
import { PERFORMER_PROFILES } from './performer-profiles'

export interface DirectorFrame {
  tiff: CharacterState
  reco: CharacterState
  camera: CameraShot
  captionText: string
  captionSpeaker: Speaker | null
}

export function getDirectorFrame(
  turns: PerformanceTurn[],
  timeMs: number,
  frameCount: number
): DirectorFrame {
  const activeTurn = turns.find(
    t => timeMs >= t.startTime && timeMs < t.startTime + t.duration
  )

  const tiff = createDefaultCharacterState('tiff')
  const reco = createDefaultCharacterState('reco')
  let camera: CameraShot = 'wide'
  let captionText = ''
  let captionSpeaker: Speaker | null = null

  const globalBreathPhase = frameCount * 0.02

  tiff.breathPhase = globalBreathPhase * PERFORMER_PROFILES.tiff.motion.breathRate
  reco.breathPhase = globalBreathPhase * PERFORMER_PROFILES.reco.motion.breathRate + 1.5

  if (!activeTurn) {
    const prior = turns.findLast?.(turn=>timeMs>=turn.startTime+turn.duration)
      ?? [...turns].reverse().find(turn=>timeMs>=turn.startTime+turn.duration)
    camera = prior?.camera.at(-1)?.shot ?? 'wide'
    updateIdleState(tiff, frameCount)
    updateIdleState(reco, frameCount)
    return { tiff, reco, camera, captionText, captionSpeaker }
  }

  const turnTime = timeMs - activeTurn.startTime
  const turnProgress = turnTime / activeTurn.duration

  // Camera
  camera = getCameraAtTime(activeTurn, timeMs)

  // Caption
  captionText = getWordAtTime(activeTurn, timeMs)
  captionSpeaker = activeTurn.speaker

  // Speaker state
  const speakerState = activeTurn.speaker === 'tiff' ? tiff : reco
  const listenerState = activeTurn.speaker === 'tiff' ? reco : tiff

  // Lip sync
  const visemeData = getVisemeAtTime(activeTurn.visemes, turnTime)
  speakerState.isSpeaking = true
  speakerState.viseme = visemeData.viseme
  speakerState.visemeWeight = visemeData.weight

  // Speaker emotion
  const emotion = getEmotionAtTime(activeTurn, timeMs)
  speakerState.emotion = emotion.state
  speakerState.emotionIntensity = emotion.intensity

  // Speaker gaze
  speakerState.gaze = getSpeakerGaze(activeTurn.intent, turnProgress)
  updateGazePosition(speakerState, frameCount)

  // Speaker gestures
  updateSpeakerGestures(speakerState, activeTurn, turnProgress, frameCount)

  // Speaker head movement (subtle emphasis)
  speakerState.headNod = Math.sin(frameCount * 0.08) * 0.3 * (speakerState.isSpeaking ? 1 : 0.2)
  speakerState.headTilt = Math.sin(frameCount * 0.03) * 0.15

  // Listener state
  listenerState.isSpeaking = false
  listenerState.viseme = 'rest'
  listenerState.visemeWeight = 0

  const listenerBehavior = getListenerBehaviorAtTime(activeTurn, timeMs)
  listenerState.listenerBehavior = listenerBehavior.behavior
  listenerState.listenerIntensity = listenerBehavior.intensity

  updateListenerAnimation(listenerState, frameCount)

  // Map listener behavior to emotion
  listenerState.emotion = listenerBehaviorToEmotion(listenerBehavior.behavior)
  listenerState.emotionIntensity = listenerBehavior.intensity * 0.6

  // Listener gaze toward speaker
  listenerState.gaze = 'cohost'
  updateGazePosition(listenerState, frameCount)

  // Blinks
  updateBlink(tiff, frameCount, 0)
  updateBlink(reco, frameCount, 37)

  return { tiff, reco, camera, captionText, captionSpeaker }
}

function getCameraAtTime(turn: PerformanceTurn, timeMs: number): CameraShot {
  let currentShot: CameraShot = 'wide'
  for (const beat of turn.camera) {
    if (timeMs >= turn.startTime + beat.time) {
      currentShot = beat.shot
    }
  }
  return currentShot
}

function getWordAtTime(turn: PerformanceTurn, timeMs: number): string {
  const turnTime = timeMs - turn.startTime
  const words = turn.transcript
  const contextWords: string[] = []

  for (let i = 0; i < words.length; i++) {
    if (words[i].start <= turnTime && words[i].end >= turnTime - 2000) {
      contextWords.push(words[i].word)
    }
  }

  // Show last ~8 words for caption
  const recentWords: string[] = []
  for (let i = words.length - 1; i >= 0; i--) {
    if (words[i].start <= turnTime) {
      recentWords.unshift(words[i].word)
      if (recentWords.length >= 10) break
    }
  }

  return recentWords.join(' ')
}

function getEmotionAtTime(turn: PerformanceTurn, timeMs: number): { state: EmotionState; intensity: number } {
  const turnTime = timeMs - turn.startTime
  let current: { state: EmotionState; intensity: number } = { state: 'neutral', intensity: 0.5 }

  for (const kf of turn.emotion) {
    if (turnTime >= kf.time) {
      current = { state: kf.state, intensity: kf.intensity }
    }
  }

  return current
}

function getSpeakerGaze(intent: string, progress: number): GazeTarget {
  if (intent === 'open' || intent === 'close') {
    return progress < 0.3 ? 'camera' : 'cohost'
  }
  if (intent === 'question') {
    return 'cohost'
  }
  // Keep the scene deterministic so visual comparisons and exported takes are
  // repeatable. Reflective turns briefly return to camera on a fixed beat.
  if (intent === 'reflect' && progress > 0.55 && progress < 0.68) return 'camera'
  return 'cohost'
}

function updateGazePosition(state: CharacterState, frame: number) {
  const baseX = state.speaker === 'tiff' ? 0.3 : -0.3
  const jitter = Math.sin(frame * 0.05) * 0.05

  switch (state.gaze) {
    case 'cohost':
      state.gazeX = baseX + jitter
      state.gazeY = jitter * 0.5
      break
    case 'camera':
      state.gazeX = jitter * 0.3
      state.gazeY = jitter * 0.3
      break
    case 'notes':
      state.gazeX = baseX * 0.5
      state.gazeY = 0.4 + jitter * 0.2
      break
  }
}

function updateSpeakerGestures(state: CharacterState, turn: PerformanceTurn, progress: number, frame: number) {
  state.headNod = Math.sin(frame * 0.06 + progress * 10) * 0.4
  state.headTilt = Math.sin(frame * 0.025) * 0.2

  if (turn.intent === 'question') {
    state.headTilt += 0.3 * (1 - progress)
  }
}

function getListenerBehaviorAtTime(turn: PerformanceTurn, timeMs: number): { behavior: ListenerBehavior; intensity: number } {
  const turnTime = timeMs - turn.startTime
  let current: { behavior: ListenerBehavior; intensity: number } = { behavior: 'neutral', intensity: 0.3 }

  for (const kf of turn.listenerBehavior) {
    if (turnTime >= kf.time) {
      current = { behavior: kf.behavior, intensity: kf.intensity }
    }
  }

  return current
}

function updateListenerAnimation(state: CharacterState, frame: number) {
  switch (state.listenerBehavior) {
    case 'nodding':
      state.headNod = Math.sin(frame * 0.12) * 0.6 * state.listenerIntensity
      break
    case 'agreeing':
      state.headNod = Math.sin(frame * 0.1) * 0.4 * state.listenerIntensity
      break
    case 'thinking':
      state.headTilt = 0.3 * state.listenerIntensity
      state.gazeY = 0.2
      break
    case 'laughing':
      state.headNod = Math.sin(frame * 0.15) * 0.3 * state.listenerIntensity
      state.emotion = 'amused'
      state.emotionIntensity = state.listenerIntensity
      break
    case 'surprised':
      state.emotion = 'surprised'
      state.emotionIntensity = state.listenerIntensity
      break
    case 'disagreeing':
      state.headNod = Math.sin(frame * 0.08) * -0.2 * state.listenerIntensity
      state.headTilt = Math.sin(frame * 0.06) * 0.3
      break
    default:
      state.headNod = Math.sin(frame * 0.03) * 0.1
      break
  }
}

function listenerBehaviorToEmotion(behavior: ListenerBehavior): EmotionState {
  switch (behavior) {
    case 'nodding': return 'warm'
    case 'agreeing': return 'warm'
    case 'thinking': return 'thoughtful'
    case 'laughing': return 'amused'
    case 'surprised': return 'surprised'
    case 'disagreeing': return 'skeptical'
    default: return 'neutral'
  }
}

function updateBlink(state: CharacterState, frame: number, offset: number) {
  const blinkCycle = (frame + offset) % 180
  if (blinkCycle < 6) {
    state.blinkPhase = blinkCycle < 3 ? blinkCycle / 3 : (6 - blinkCycle) / 3
  } else {
    state.blinkPhase = 0
  }
}

function updateIdleState(state: CharacterState, frame: number) {
  state.headNod = Math.sin(frame * 0.02) * 0.1
  state.headTilt = Math.sin(frame * 0.015) * 0.1
  state.emotion = 'warm'
  state.emotionIntensity = 0.3
  updateBlink(state, frame, state.speaker === 'tiff' ? 0 : 50)
}
