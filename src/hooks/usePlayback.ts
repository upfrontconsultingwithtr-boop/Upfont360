'use client'
import { useState, useRef, useCallback, useEffect } from 'react'
import { EpisodeManifest } from '@/lib/types'
import { getDirectorFrame, DirectorFrame } from '@/lib/performance-director'

interface PlaybackState {
  isPlaying: boolean
  currentTime: number
  currentTurnIndex: number
  frame: DirectorFrame | null
  seekRevision: number
}

export function usePlayback(manifest: EpisodeManifest, onComplete?: () => void) {
  const [state, setState] = useState<PlaybackState>({
    isPlaying: false,
    currentTime: 0,
    currentTurnIndex: -1,
    frame: null,
    seekRevision: 0,
  })

  const rafRef = useRef<number>(0)
  const startWallRef = useRef<number>(0)
  const startOffsetRef = useRef<number>(0)
  const frameCountRef = useRef<number>(0)
  const externalClock = useRef<(()=>number)|null>(null)

  const tick = useCallback(() => {
    const elapsed = externalClock.current?.() ?? performance.now() - startWallRef.current
    const currentTime = startOffsetRef.current + elapsed
    frameCountRef.current++

    if (currentTime > manifest.totalDuration) {
      setState(s => ({ ...s, isPlaying: false, currentTime: 0, currentTurnIndex: -1 }))
      onComplete?.()
      return
    }

    const turnIndex = manifest.turns.findIndex(
      t => currentTime >= t.startTime && currentTime < t.startTime + t.duration
    )

    const frame = getDirectorFrame(manifest.turns, currentTime, frameCountRef.current)

    setState(s => ({
      ...s,
      isPlaying: true,
      currentTime,
      currentTurnIndex: turnIndex,
      frame,
    }))

    rafRef.current = requestAnimationFrame(tick)
  }, [manifest, onComplete])

  const play = useCallback(() => {
    externalClock.current=null
    cancelAnimationFrame(rafRef.current)
    startWallRef.current = performance.now()
    startOffsetRef.current = state.currentTime
    frameCountRef.current = 0
    setState(s => ({ ...s, isPlaying: true }))
    rafRef.current = requestAnimationFrame(tick)
  }, [state.currentTime, tick])

  const pause = useCallback(() => {
    cancelAnimationFrame(rafRef.current)
    setState(s => ({ ...s, isPlaying: false }))
  }, [])

  const seek = useCallback((time: number) => {
    externalClock.current=null
    if(!Number.isFinite(time)) return
    const target = Math.min(manifest.totalDuration,Math.max(0,time))
    startOffsetRef.current = target
    startWallRef.current = performance.now()
    const frame = getDirectorFrame(manifest.turns,target,frameCountRef.current)
    const currentTurnIndex = manifest.turns.findIndex(t=>target>=t.startTime && target<t.startTime+t.duration)
    setState(s => ({ ...s,currentTime:target,currentTurnIndex,frame,seekRevision:s.seekRevision+1 }))
  }, [manifest])

  const restart = useCallback((clock?:()=>number) => {
    externalClock.current=clock??null
    cancelAnimationFrame(rafRef.current)
    startOffsetRef.current = 0
    startWallRef.current = performance.now()
    frameCountRef.current = 0
    setState(s=>({isPlaying:true,currentTime:0,currentTurnIndex:-1,frame:null,seekRevision:s.seekRevision+1}))
    rafRef.current = requestAnimationFrame(tick)
  }, [tick])

  useEffect(() => {
    return () => cancelAnimationFrame(rafRef.current)
  }, [])

  return { ...state, play, pause, seek, restart }
}
