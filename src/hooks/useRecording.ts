'use client'
import { useState, useRef, useCallback, useEffect, type RefObject } from 'react'
import { TakeState } from '@/lib/types'
import { VoiceLipSyncEngine, VoiceLipSyncState } from '@/lib/voice-lip-sync'

interface RecordingState {
  takeState: TakeState
  audioBlob: Blob | null
  audioUrl: string | null
  audioLevels: number[]
  duration: number
  lipSync: VoiceLipSyncState
}

export function useRecording(canvasRef?: RefObject<HTMLCanvasElement>) {
  const [state, setState] = useState<RecordingState>({
    takeState: 'empty',
    audioBlob: null,
    audioUrl: null,
    audioLevels: new Array(32).fill(0),
    duration: 0,
    lipSync: { viseme: 'rest', weight: 0, energy: 0 },
  })

  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const recordStreamRef = useRef<MediaStream | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const rafRef = useRef<number>(0)
  const startTimeRef = useRef<number>(0)
  const lipSyncEngineRef = useRef<VoiceLipSyncEngine>(new VoiceLipSyncEngine())

  const updateLevels = useCallback(() => {
    if (!analyserRef.current) return
    const data = new Uint8Array(analyserRef.current.frequencyBinCount)
    analyserRef.current.getByteFrequencyData(data)
    const levels = Array.from(data.slice(0, 32)).map(v => v / 255)

    const lipSync = lipSyncEngineRef.current.update()

    setState(s => ({
      ...s,
      audioLevels: levels,
      duration: Date.now() - startTimeRef.current,
      lipSync,
    }))
    rafRef.current = requestAnimationFrame(updateLevels)
  }, [])

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream

      const audioCtx = new AudioContext()
      audioContextRef.current = audioCtx
      const source = audioCtx.createMediaStreamSource(stream)
      const analyser = audioCtx.createAnalyser()
      analyser.fftSize = 64
      source.connect(analyser)
      analyserRef.current = analyser

      // Capture the rendered studio canvas and live microphone together so
      // recording happens directly inside the production hub.
      const mixedAudio = audioCtx.createMediaStreamDestination()
      source.connect(mixedAudio)
      const canvasStream = canvasRef?.current?.captureStream(30)
      const recordStream = new MediaStream([
        ...(canvasStream?.getVideoTracks() ?? []),
        ...mixedAudio.stream.getAudioTracks(),
      ])
      recordStreamRef.current = recordStream

      await lipSyncEngineRef.current.connect(stream)

      const mimeType = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
        .find(type => MediaRecorder.isTypeSupported(type))
      const recorder = new MediaRecorder(recordStream, mimeType ? { mimeType } : undefined)
      chunksRef.current = []
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data)
      }
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'video/webm' })
        const url = URL.createObjectURL(blob)
        setState(s => ({
          ...s,
          takeState: 'recorded',
          audioBlob: blob,
          audioUrl: url,
          audioLevels: new Array(32).fill(0),
          lipSync: { viseme: 'rest', weight: 0, energy: 0 },
        }))
        recordStream.getTracks().forEach(track => track.stop())
        if (audioCtx.state !== 'closed') void audioCtx.close()
        recordStreamRef.current = null
        audioContextRef.current = null
      }

      mediaRecorderRef.current = recorder
      startTimeRef.current = Date.now()
      recorder.start(100)
      setState(s => ({ ...s, takeState: 'recording', duration: 0 }))
      rafRef.current = requestAnimationFrame(updateLevels)
    } catch {
      console.error('Microphone access denied')
      streamRef.current?.getTracks().forEach(t => t.stop())
      streamRef.current = null
      recordStreamRef.current?.getTracks().forEach(t => t.stop())
      recordStreamRef.current = null
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        void audioContextRef.current.close()
      }
      audioContextRef.current = null
    }
  }, [updateLevels])

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.stop()
    }
    streamRef.current?.getTracks().forEach(t => t.stop())
    streamRef.current = null
    cancelAnimationFrame(rafRef.current)
    lipSyncEngineRef.current.disconnect()
  }, [])

  const keepTake = useCallback(() => {
    setState(s => ({ ...s, takeState: 'kept' }))
  }, [])

  const retake = useCallback(() => {
    if (state.audioUrl) URL.revokeObjectURL(state.audioUrl)
    setState({
      takeState: 'empty',
      audioBlob: null,
      audioUrl: null,
      audioLevels: new Array(32).fill(0),
      duration: 0,
      lipSync: { viseme: 'rest', weight: 0, energy: 0 },
    })
  }, [state.audioUrl])

  const deleteTake = useCallback(() => {
    if (state.audioUrl) URL.revokeObjectURL(state.audioUrl)
    setState({
      takeState: 'empty',
      audioBlob: null,
      audioUrl: null,
      audioLevels: new Array(32).fill(0),
      duration: 0,
      lipSync: { viseme: 'rest', weight: 0, energy: 0 },
    })
  }, [state.audioUrl])

  useEffect(() => {
    return () => {
      cancelAnimationFrame(rafRef.current)
      streamRef.current?.getTracks().forEach(t => t.stop())
      recordStreamRef.current?.getTracks().forEach(t => t.stop())
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        void audioContextRef.current.close()
      }
      lipSyncEngineRef.current.disconnect()
    }
  }, [])

  return {
    ...state,
    startRecording,
    stopRecording,
    keepTake,
    retake,
    deleteTake,
  }
}
