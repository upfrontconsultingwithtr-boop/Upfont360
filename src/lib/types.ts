export type Speaker = 'tiff' | 'reco' | 'guest'

export type Intent =
  | 'open' | 'question' | 'react' | 'debate'
  | 'laugh' | 'reflect' | 'close' | 'custom'

export type CameraShot =
  | 'wide' | 'closeup-tiff' | 'closeup-reco'
  | 'over-shoulder-tiff' | 'over-shoulder-reco'
  | 'guest' | 'custom'

export type EmotionState =
  | 'neutral' | 'amused' | 'concerned' | 'thoughtful'
  | 'excited' | 'skeptical' | 'warm' | 'surprised'

export type ListenerBehavior =
  | 'nodding' | 'thinking' | 'agreeing' | 'disagreeing'
  | 'laughing' | 'neutral' | 'surprised'

export type GazeTarget = 'cohost' | 'camera' | 'notes' | 'guest'

export type Viseme =
  | 'rest' | 'aa' | 'ee' | 'ih' | 'oh' | 'oo'
  | 'ch' | 'fv' | 'th' | 'lr' | 'mbp' | 'wq' | 'stk'

export type TakeState = 'empty' | 'recording' | 'recorded' | 'kept'

export interface WordTiming {
  word: string
  start: number
  end: number
}

export interface VisemeTiming {
  viseme: Viseme
  start: number
  end: number
  weight: number
}

export interface EmotionKeyframe {
  time: number
  state: EmotionState
  intensity: number
}

export type EmotionCurve = EmotionKeyframe[]

export interface CameraBeat {
  time: number
  shot: CameraShot
  transitionMs: number
}

export type CameraPlan = CameraBeat[]

export interface ListenerKeyframe {
  time: number
  behavior: ListenerBehavior
  intensity: number
}

export type ListenerPlan = ListenerKeyframe[]

export interface GestureCue {
  time: number
  type: 'nod' | 'shake' | 'point' | 'wave' | 'shrug' | 'lean-in' | 'lean-back' | 'hands-open'
  duration: number
}

export interface AudioTake {
  blob?: Blob
  url?: string
  duration: number
  state: TakeState
}

export interface PerformanceTurn {
  id: string
  speaker: Speaker
  text: string
  audio: AudioTake
  transcript: WordTiming[]
  visemes: VisemeTiming[]
  emotion: EmotionCurve
  intent: Intent
  camera: CameraPlan
  listenerBehavior: ListenerPlan
  gestures: GestureCue[]
  startTime: number
  duration: number
}

export interface EpisodeManifest {
  id: string
  title: string
  subtitle: string
  turns: PerformanceTurn[]
  totalDuration: number
  createdAt: string
}

export interface CharacterState {
  speaker: Speaker
  viseme: Viseme
  visemeWeight: number
  emotion: EmotionState
  emotionIntensity: number
  gaze: GazeTarget
  gazeX: number
  gazeY: number
  blinkPhase: number
  headTilt: number
  headNod: number
  breathPhase: number
  isSpeaking: boolean
  listenerBehavior: ListenerBehavior
  listenerIntensity: number
  gestureType: GestureCue['type'] | null
  gestureProgress: number
}

export interface StudioState {
  manifest: EpisodeManifest
  currentTurnIndex: number
  currentTime: number
  isPlaying: boolean
  isRecording: boolean
  currentCamera: CameraShot
  tiffState: CharacterState
  recoState: CharacterState
  audioLevels: number[]
}
