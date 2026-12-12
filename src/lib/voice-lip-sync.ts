import { Viseme } from './types'

export interface VoiceLipSyncState {
  viseme: Viseme
  weight: number
  energy: number
}

const FREQUENCY_BANDS = {
  low:    { min: 0, max: 4 },
  lowMid: { min: 4, max: 8 },
  mid:    { min: 8, max: 14 },
  highMid:{ min: 14, max: 20 },
  high:   { min: 20, max: 28 },
} as const

function bandEnergy(data: Uint8Array, min: number, max: number): number {
  let sum = 0
  const end = Math.min(max, data.length)
  for (let i = min; i < end; i++) sum += data[i]
  return sum / ((end - min) * 255)
}

export function analyzeFrameToViseme(frequencyData: Uint8Array): VoiceLipSyncState {
  const low    = bandEnergy(frequencyData, FREQUENCY_BANDS.low.min, FREQUENCY_BANDS.low.max)
  const lowMid = bandEnergy(frequencyData, FREQUENCY_BANDS.lowMid.min, FREQUENCY_BANDS.lowMid.max)
  const mid    = bandEnergy(frequencyData, FREQUENCY_BANDS.mid.min, FREQUENCY_BANDS.mid.max)
  const highMid= bandEnergy(frequencyData, FREQUENCY_BANDS.highMid.min, FREQUENCY_BANDS.highMid.max)
  const high   = bandEnergy(frequencyData, FREQUENCY_BANDS.high.min, FREQUENCY_BANDS.high.max)

  const totalEnergy = (low + lowMid + mid + highMid + high) / 5

  if (totalEnergy < 0.05) {
    return { viseme: 'rest', weight: 0, energy: totalEnergy }
  }

  let viseme: Viseme = 'aa'
  let confidence = 0

  if (low > 0.4 && mid < 0.2) {
    viseme = 'mbp'
    confidence = low
  } else if (low > 0.3 && lowMid > 0.25 && mid < lowMid) {
    viseme = 'oh'
    confidence = (low + lowMid) / 2
  } else if (lowMid > 0.3 && low < lowMid) {
    viseme = 'oo'
    confidence = lowMid
  } else if (mid > 0.3 && highMid > 0.2) {
    viseme = 'ee'
    confidence = (mid + highMid) / 2
  } else if (high > 0.25 && highMid > 0.2) {
    viseme = 'stk'
    confidence = (high + highMid) / 2
  } else if (highMid > 0.3 && high > 0.15 && mid < 0.2) {
    viseme = 'fv'
    confidence = highMid
  } else if (mid > 0.2 && high > 0.2 && low < 0.15) {
    viseme = 'ch'
    confidence = (mid + high) / 2
  } else if (low > 0.2 && lowMid > 0.15 && mid > 0.15) {
    viseme = 'aa'
    confidence = (low + lowMid + mid) / 3
  } else if (lowMid > 0.2 && mid > 0.2) {
    viseme = 'ih'
    confidence = (lowMid + mid) / 2
  } else if (mid > 0.15 && low > 0.15) {
    viseme = 'lr'
    confidence = (mid + low) / 2
  } else {
    viseme = 'aa'
    confidence = totalEnergy
  }

  const weight = Math.min(1, confidence * 1.8)

  return { viseme, weight, energy: totalEnergy }
}

export class VoiceLipSyncEngine {
  private analyser: AnalyserNode | null = null
  private audioCtx: AudioContext | null = null
  private source: MediaStreamAudioSourceNode | null = null
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private frequencyData: any = new Uint8Array(0)
  private _currentState: VoiceLipSyncState = { viseme: 'rest', weight: 0, energy: 0 }
  private smoothedState: VoiceLipSyncState = { viseme: 'rest', weight: 0, energy: 0 }

  get currentState(): VoiceLipSyncState {
    return this.smoothedState
  }

  async connect(stream: MediaStream): Promise<void> {
    this.audioCtx = new AudioContext()
    this.source = this.audioCtx.createMediaStreamSource(stream)
    this.analyser = this.audioCtx.createAnalyser()
    this.analyser.fftSize = 64
    this.analyser.smoothingTimeConstant = 0.6
    this.source.connect(this.analyser)
    this.frequencyData = new Uint8Array(this.analyser.frequencyBinCount)
  }

  update(): VoiceLipSyncState {
    if (!this.analyser) return this.smoothedState

    this.analyser.getByteFrequencyData(this.frequencyData)
    this._currentState = analyzeFrameToViseme(this.frequencyData)

    const smoothing = 0.35
    this.smoothedState = {
      viseme: this._currentState.weight > this.smoothedState.weight * 0.5
        ? this._currentState.viseme
        : this.smoothedState.viseme,
      weight: this.smoothedState.weight + (this._currentState.weight - this.smoothedState.weight) * (1 - smoothing),
      energy: this.smoothedState.energy + (this._currentState.energy - this.smoothedState.energy) * (1 - smoothing),
    }

    if (this.smoothedState.weight < 0.05) {
      this.smoothedState.viseme = 'rest'
    }

    return this.smoothedState
  }

  disconnect(): void {
    this.source?.disconnect()
    this.audioCtx?.close()
    this.analyser = null
    this.source = null
    this.audioCtx = null
    this.frequencyData = new Uint8Array(0)
    this.smoothedState = { viseme: 'rest', weight: 0, energy: 0 }
  }
}
