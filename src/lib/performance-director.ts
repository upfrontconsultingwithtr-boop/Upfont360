import {
  CharacterState, PerformanceTurn, Speaker, CameraShot,
  EmotionState, ListenerBehavior, GazeTarget
} from './types'
import { getVisemeAtTime } from './lip-sync'
import { createDefaultCharacterState } from './character-rig'
import { PERFORMER_PROFILES } from './performer-profiles'

// ─── Types ──────────────────────────────────────────────────────────

export interface DirectorFrame {
  tiff: CharacterState
  reco: CharacterState
  camera: CameraShot
  captionText: string
  captionSpeaker: Speaker | null
}

/** Phase within a turn's lifecycle */
type TurnPhase = 'anticipation' | 'speaking' | 'reaction' | 'settle'

interface TurnPhaseInfo {
  phase: TurnPhase
  phaseProgress: number       // 0-1 within the phase
  turnProgress: number        // 0-1 within the whole turn
  turnTimeMs: number          // ms since turn start
}

// Phase timing constants (ms)
const ANTICIPATION_MS = 350   // inhale / posture shift before speaking
const REACTION_MS = 400       // listener reacts to what was said
const SETTLE_MS = 500         // both hosts settle back toward neutral

// ─── Main Entry ─────────────────────────────────────────────────────

export function getDirectorFrame(
  turns: PerformanceTurn[],
  timeMs: number,
  frameCount: number
): DirectorFrame {
  const activeTurn = findActiveTurn(turns, timeMs)
  const prevTurn = findPreviousTurn(turns, timeMs)

  const tiff = createDefaultCharacterState('tiff')
  const reco = createDefaultCharacterState('reco')
  let camera: CameraShot = 'wide'
  let captionText = ''
  let captionSpeaker: Speaker | null = null

  // Personality-driven breath offset
  const tiffMotion = PERFORMER_PROFILES.tiff.motion
  const recoMotion = PERFORMER_PROFILES.reco.motion
  tiff.breathPhase = frameCount * 0.02 * tiffMotion.breathRate
  reco.breathPhase = (frameCount * 0.02 * recoMotion.breathRate) + 1.5

  // Blinks driven by personality rate
  updateBlink(tiff, frameCount, 0, tiffMotion.blinkRate)
  updateBlink(reco, frameCount, 37, recoMotion.blinkRate)

  if (!activeTurn) {
    // ── Between turns: settle or idle ──
    if (prevTurn) {
      const gapTime = timeMs - (prevTurn.startTime + prevTurn.duration)
      if (gapTime < SETTLE_MS) {
        const settleT = gapTime / SETTLE_MS
        applySettlePhase(tiff, reco, prevTurn, settleT, frameCount)
        captionText = ''
        captionSpeaker = null
        camera = 'wide'
        return { tiff, reco, camera, captionText, captionSpeaker }
      }
    }
    updateIdleState(tiff, frameCount, 'tiff')
    updateIdleState(reco, frameCount, 'reco')
    return { tiff, reco, camera, captionText, captionSpeaker }
  }

  // ── Active turn ──
  const phaseInfo = getTurnPhase(activeTurn, timeMs)
  const speakerState = activeTurn.speaker === 'tiff' ? tiff : reco
  const listenerState = activeTurn.speaker === 'tiff' ? reco : tiff
  const speakerKey = activeTurn.speaker === 'tiff' ? 'tiff' : 'reco'
  const listenerKey = activeTurn.speaker === 'tiff' ? 'reco' : 'tiff'

  // Camera
  camera = getCameraAtTime(activeTurn, timeMs)

  // Caption
  captionText = getWordAtTime(activeTurn, timeMs)
  captionSpeaker = activeTurn.speaker

  switch (phaseInfo.phase) {
    case 'anticipation':
      applyAnticipationPhase(speakerState, listenerState, activeTurn, phaseInfo, frameCount, speakerKey)
      break

    case 'speaking':
      applySpeakingPhase(speakerState, listenerState, activeTurn, phaseInfo, timeMs, frameCount, speakerKey, listenerKey)
      break

    case 'reaction':
      applyReactionPhase(speakerState, listenerState, activeTurn, phaseInfo, frameCount, listenerKey)
      break
  }

  return { tiff, reco, camera, captionText, captionSpeaker }
}

// ─── Turn Phase Detection ───────────────────────────────────────────

function findActiveTurn(turns: PerformanceTurn[], timeMs: number): PerformanceTurn | undefined {
  return turns.find(t => timeMs >= t.startTime && timeMs < t.startTime + t.duration)
}

function findPreviousTurn(turns: PerformanceTurn[], timeMs: number): PerformanceTurn | undefined {
  let prev: PerformanceTurn | undefined
  for (const t of turns) {
    if (t.startTime + t.duration <= timeMs) {
      if (!prev || t.startTime > prev.startTime) prev = t
    }
  }
  return prev
}

function getTurnPhase(turn: PerformanceTurn, timeMs: number): TurnPhaseInfo {
  const turnTimeMs = timeMs - turn.startTime
  const turnProgress = turnTimeMs / turn.duration

  // Anticipation at the start of a turn
  if (turnTimeMs < ANTICIPATION_MS) {
    return {
      phase: 'anticipation',
      phaseProgress: turnTimeMs / ANTICIPATION_MS,
      turnProgress,
      turnTimeMs,
    }
  }

  // Reaction at the end of a turn (last REACTION_MS)
  const reactionStart = turn.duration - REACTION_MS
  if (turnTimeMs >= reactionStart) {
    return {
      phase: 'reaction',
      phaseProgress: (turnTimeMs - reactionStart) / REACTION_MS,
      turnProgress,
      turnTimeMs,
    }
  }

  // Speaking in between
  const speakStart = ANTICIPATION_MS
  const speakDuration = reactionStart - speakStart
  return {
    phase: 'speaking',
    phaseProgress: (turnTimeMs - speakStart) / speakDuration,
    turnProgress,
    turnTimeMs,
  }
}

// ─── Phase Implementations ──────────────────────────────────────────

/** Anticipation: about-to-speak posture shift — inhale, lean in, eyes up */
function applyAnticipationPhase(
  speaker: CharacterState,
  listener: CharacterState,
  turn: PerformanceTurn,
  phase: TurnPhaseInfo,
  frame: number,
  speakerKey: 'tiff' | 'reco'
) {
  const t = easeInOutCubic(phase.phaseProgress)
  const motion = PERFORMER_PROFILES[speakerKey].motion

  // Inhale — deeper breath drawing in
  speaker.breathPhase = -Math.PI * 0.4 * (1 - t)

  // Head lifts slightly, leans toward camera or co-host
  speaker.headNod = t * 0.25
  speaker.headTilt = t * motion.headTiltRange * 0.5

  // Eyes open slightly wider, gaze settles
  speaker.gaze = turn.intent === 'question' ? 'cohost' : 'camera'
  updateGazePosition(speaker, frame)

  // Emotion starts neutral, warming
  speaker.emotion = 'neutral'
  speaker.emotionIntensity = 0.3 + t * 0.2

  // Mouth closed, slight pre-speech tension
  speaker.isSpeaking = false
  speaker.viseme = 'rest'
  speaker.visemeWeight = 0

  // Listener is still settling from previous or in idle
  listener.isSpeaking = false
  listener.gaze = 'cohost'
  updateGazePosition(listener, frame)
  listener.headNod = Math.sin(frame * 0.03) * 0.1
  listener.emotion = 'warm'
  listener.emotionIntensity = 0.3
}

/** Speaking: full lip sync, gestures, emotion, energy */
function applySpeakingPhase(
  speaker: CharacterState,
  listener: CharacterState,
  turn: PerformanceTurn,
  phase: TurnPhaseInfo,
  timeMs: number,
  frame: number,
  speakerKey: 'tiff' | 'reco',
  listenerKey: 'tiff' | 'reco'
) {
  const turnTime = timeMs - turn.startTime
  const motion = PERFORMER_PROFILES[speakerKey].motion
  const listenerMotion = PERFORMER_PROFILES[listenerKey].motion

  // ── Speaker ──

  // Lip sync
  const visemeData = getVisemeAtTime(turn.visemes, turnTime)
  speaker.isSpeaking = true
  speaker.viseme = visemeData.viseme
  speaker.visemeWeight = visemeData.weight

  // Emotion
  const emotion = getEmotionAtTime(turn, timeMs)
  speaker.emotion = emotion.state
  speaker.emotionIntensity = emotion.intensity

  // Gaze — varies by intent and progress
  speaker.gaze = getSpeakerGaze(turn.intent, phase.phaseProgress)
  updateGazePosition(speaker, frame)

  // Head movement — driven by personality gestureFrequency
  const gestureEnergy = motion.gestureFrequency
  speaker.headNod = Math.sin(frame * 0.06 * gestureEnergy + phase.phaseProgress * 10) * 0.4 * gestureEnergy
  speaker.headTilt = Math.sin(frame * 0.025) * motion.headTiltRange

  // Question intent — tilt head inquisitively
  if (turn.intent === 'question') {
    speaker.headTilt += 0.3 * (1 - phase.phaseProgress)
  }

  // Emphasis nods — periodic stronger nods for key points
  const emphasisCycle = Math.sin(frame * 0.04 + phase.phaseProgress * 6)
  if (emphasisCycle > 0.85) {
    speaker.headNod += motion.nodIntensity * 0.5
  }

  // ── Listener ──
  listener.isSpeaking = false
  listener.viseme = 'rest'
  listener.visemeWeight = 0

  // Listener behavior from turn data
  const listenerBehavior = getListenerBehaviorAtTime(turn, timeMs)
  listener.listenerBehavior = listenerBehavior.behavior
  listener.listenerIntensity = listenerBehavior.intensity

  // Animate listener based on personality
  updateListenerAnimation(listener, frame, listenerMotion)

  // Map to emotion
  listener.emotion = listenerBehaviorToEmotion(listenerBehavior.behavior)
  listener.emotionIntensity = listenerBehavior.intensity * 0.6

  // Listener gaze — mostly on speaker, occasional camera glance
  if (Math.sin(frame * 0.007) > 0.95) {
    listener.gaze = 'camera'
  } else {
    listener.gaze = 'cohost'
  }
  updateGazePosition(listener, frame)
}

/** Reaction: speaker winds down, listener processes what was said */
function applyReactionPhase(
  speaker: CharacterState,
  listener: CharacterState,
  turn: PerformanceTurn,
  phase: TurnPhaseInfo,
  frame: number,
  listenerKey: 'tiff' | 'reco'
) {
  const t = phase.phaseProgress
  const listenerMotion = PERFORMER_PROFILES[listenerKey].motion

  // Speaker winds down — mouth closes, energy drops
  speaker.isSpeaking = t < 0.5  // lip sync fades
  speaker.visemeWeight = Math.max(0, 1 - t * 2)
  speaker.headNod = Math.sin(frame * 0.04) * 0.15 * (1 - t)

  // Speaker settles to warm/neutral
  speaker.emotion = 'warm'
  speaker.emotionIntensity = 0.4 * (1 - t * 0.5)

  // Listener — reaction builds, then settles
  const reactionPeak = Math.sin(t * Math.PI) // peaks at 0.5, returns to 0
  listener.listenerIntensity = reactionPeak * listenerMotion.nodIntensity

  // Reaction nod or head movement
  const reactBias = listenerMotion.listeningBias
  if (reactBias === 'warm') {
    listener.headNod = reactionPeak * 0.5
    listener.emotion = 'warm'
  } else if (reactBias === 'thoughtful') {
    listener.headTilt = reactionPeak * 0.3
    listener.emotion = 'thoughtful'
  } else {
    listener.headNod = reactionPeak * 0.4
    listener.headTilt = Math.sin(frame * 0.05) * reactionPeak * 0.2
    listener.emotion = 'amused'
  }
  listener.emotionIntensity = reactionPeak * 0.6

  listener.gaze = 'cohost'
  updateGazePosition(listener, frame)
}

/** Settle: both hosts return to relaxed neutral between turns */
function applySettlePhase(
  tiff: CharacterState,
  reco: CharacterState,
  prevTurn: PerformanceTurn,
  settleT: number,
  frame: number
) {
  const ease = easeInOutCubic(settleT)

  for (const state of [tiff, reco]) {
    state.isSpeaking = false
    state.viseme = 'rest'
    state.visemeWeight = 0

    // Ease toward neutral pose
    state.headNod = (1 - ease) * state.headNod + ease * (Math.sin(frame * 0.02) * 0.08)
    state.headTilt = (1 - ease) * state.headTilt + ease * (Math.sin(frame * 0.015) * 0.06)

    state.emotion = 'warm'
    state.emotionIntensity = 0.3 + (1 - ease) * 0.2

    state.gaze = settleT > 0.6 ? 'camera' : 'cohost'
    updateGazePosition(state, frame)
  }
}

// ─── Camera ─────────────────────────────────────────────────────────

function getCameraAtTime(turn: PerformanceTurn, timeMs: number): CameraShot {
  let currentShot: CameraShot = 'wide'
  for (const beat of turn.camera) {
    if (timeMs >= turn.startTime + beat.time) {
      currentShot = beat.shot
    }
  }
  return currentShot
}

// ─── Captions ───────────────────────────────────────────────────────

function getWordAtTime(turn: PerformanceTurn, timeMs: number): string {
  const turnTime = timeMs - turn.startTime
  const words = turn.transcript

  // Show last ~10 words for caption
  const recentWords: string[] = []
  for (let i = words.length - 1; i >= 0; i--) {
    if (words[i].start <= turnTime) {
      recentWords.unshift(words[i].word)
      if (recentWords.length >= 10) break
    }
  }

  return recentWords.join(' ')
}

// ─── Emotion ────────────────────────────────────────────────────────

function getEmotionAtTime(turn: PerformanceTurn, timeMs: number): { state: EmotionState; intensity: number } {
  const turnTime = timeMs - turn.startTime
  let current: { state: EmotionState; intensity: number } = { state: 'neutral', intensity: 0.5 }
  let next: { state: EmotionState; intensity: number; time: number } | null = null

  for (let i = 0; i < turn.emotion.length; i++) {
    if (turnTime >= turn.emotion[i].time) {
      current = { state: turn.emotion[i].state, intensity: turn.emotion[i].intensity }
      if (i + 1 < turn.emotion.length) {
        next = { state: turn.emotion[i + 1].state, intensity: turn.emotion[i + 1].intensity, time: turn.emotion[i + 1].time }
      }
    }
  }

  // Smooth transition between emotion keyframes
  if (next && turnTime < next.time) {
    const prevTime = turn.emotion.find(e => e.state === current.state && e.intensity === current.intensity)?.time ?? 0
    const transitionDuration = next.time - prevTime
    const transitionProgress = (turnTime - prevTime) / transitionDuration
    if (transitionProgress > 0.7) {
      // Blend in the next emotion in the last 30% before the keyframe
      const blendT = (transitionProgress - 0.7) / 0.3
      current.intensity = current.intensity * (1 - blendT) + next.intensity * blendT
    }
  }

  return current
}

// ─── Gaze ───────────────────────────────────────────────────────────

function getSpeakerGaze(intent: string, progress: number): GazeTarget {
  // Open/close: start on camera, drift to co-host
  if (intent === 'open' || intent === 'close') {
    return progress < 0.3 ? 'camera' : 'cohost'
  }
  // Questions directed at co-host
  if (intent === 'question') {
    return 'cohost'
  }
  // Occasional camera checks (engagement)
  if (Math.random() < 0.015) return 'camera'
  return 'cohost'
}

function updateGazePosition(state: CharacterState, frame: number) {
  const baseX = state.speaker === 'tiff' ? 0.3 : -0.3
  // Natural micro-saccades
  const saccadeX = Math.sin(frame * 0.047) * 0.04 + Math.sin(frame * 0.113) * 0.02
  const saccadeY = Math.sin(frame * 0.059) * 0.03

  switch (state.gaze) {
    case 'cohost':
      state.gazeX = baseX + saccadeX
      state.gazeY = saccadeY
      break
    case 'camera':
      state.gazeX = saccadeX * 0.3
      state.gazeY = saccadeY * 0.3
      break
    case 'notes':
      state.gazeX = baseX * 0.5 + saccadeX * 0.4
      state.gazeY = 0.4 + saccadeY * 0.3
      break
  }
}

// ─── Listener ───────────────────────────────────────────────────────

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

function updateListenerAnimation(state: CharacterState, frame: number, motion: { nodIntensity: number; headTiltRange: number; listeningBias: string; gestureFrequency: number }) {
  const energy = motion.gestureFrequency
  const nodStr = motion.nodIntensity

  switch (state.listenerBehavior) {
    case 'nodding':
      state.headNod = Math.sin(frame * 0.12 * energy) * 0.6 * nodStr * state.listenerIntensity
      break
    case 'agreeing':
      state.headNod = Math.sin(frame * 0.1 * energy) * 0.4 * nodStr * state.listenerIntensity
      state.headTilt = Math.sin(frame * 0.04) * 0.1
      break
    case 'thinking':
      state.headTilt = motion.headTiltRange * state.listenerIntensity
      state.gazeY = 0.2
      break
    case 'laughing':
      state.headNod = Math.sin(frame * 0.15 * energy) * 0.35 * state.listenerIntensity
      state.emotion = 'amused'
      state.emotionIntensity = state.listenerIntensity
      break
    case 'surprised':
      state.emotion = 'surprised'
      state.emotionIntensity = state.listenerIntensity
      state.headNod = -0.15 * state.listenerIntensity // slight pull-back
      break
    case 'disagreeing':
      state.headNod = Math.sin(frame * 0.08 * energy) * -0.2 * state.listenerIntensity
      state.headTilt = Math.sin(frame * 0.06) * motion.headTiltRange * 0.8
      break
    default:
      // Subtle idle listening
      state.headNod = Math.sin(frame * 0.03) * 0.08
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

// ─── Blink ──────────────────────────────────────────────────────────

function updateBlink(state: CharacterState, frame: number, offset: number, rate: number = 1) {
  // Personality-driven blink rate: lower rate = less frequent blinks
  const cycleLength = Math.round(180 / rate)
  const blinkCycle = (frame + offset) % cycleLength
  if (blinkCycle < 6) {
    state.blinkPhase = blinkCycle < 3 ? blinkCycle / 3 : (6 - blinkCycle) / 3
  } else {
    state.blinkPhase = 0
  }
}

// ─── Idle ───────────────────────────────────────────────────────────

function updateIdleState(state: CharacterState, frame: number, who: 'tiff' | 'reco') {
  const motion = PERFORMER_PROFILES[who].motion
  const expr = PERFORMER_PROFILES[who].expressions

  state.headNod = Math.sin(frame * 0.02 * motion.idleSwayAmount) * 0.1
  state.headTilt = Math.sin(frame * 0.015 * motion.idleSwayAmount) * 0.08
  state.emotion = 'warm'
  state.emotionIntensity = 0.3 + expr.neutralMouthCurve * 0.3
  state.gaze = 'camera'
  updateGazePosition(state, frame)
}

// ─── Utility ────────────────────────────────────────────────────────

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}
