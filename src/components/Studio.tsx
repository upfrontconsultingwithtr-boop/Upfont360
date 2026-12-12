'use client'
import { useState, useEffect, useRef, useMemo } from 'react'
import { EpisodeManifest } from '@/lib/types'
import { createDemoScene } from '@/lib/demo-scene'
import { usePlayback } from '@/hooks/usePlayback'
import { useRecording } from '@/hooks/useRecording'
import Stage from './Stage'
import Timeline from './Timeline'
import Teleprompter from './Teleprompter'
import DirectorPanel from './DirectorPanel'
import Controls from './Controls'

export default function Studio() {
  const manifest = useMemo(() => createDemoScene(), [])
  const playback = usePlayback(manifest)
  const recording = useRecording()
  const stageContainerRef = useRef<HTMLDivElement>(null)
  const [stageDims, setStageDims] = useState({ width: 960, height: 540 })
  const [autoStarted, setAutoStarted] = useState(false)

  useEffect(() => {
    const el = stageContainerRef.current
    if (!el) return
    const obs = new ResizeObserver(entries => {
      const { width, height } = entries[0].contentRect
      if (width > 0 && height > 0) {
        setStageDims({ width: Math.floor(width), height: Math.floor(height) })
      }
    })
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  // Auto-play on mount
  useEffect(() => {
    if (!autoStarted) {
      setAutoStarted(true)
      const timer = setTimeout(() => playback.play(), 500)
      return () => clearTimeout(timer)
    }
  }, [autoStarted, playback])

  const currentTurn = playback.currentTurnIndex >= 0
    ? manifest.turns[playback.currentTurnIndex]
    : null
  const currentCamera = playback.frame?.camera ?? 'wide'

  return (
    <div className="h-screen flex flex-col bg-studio-bg text-studio-text overflow-hidden">
      {/* Header */}
      <header className="flex items-center px-4 py-2 bg-studio-surface border-b border-studio-border shrink-0">
        <div className="flex items-center gap-3">
          <span className="text-studio-accent font-bold text-lg tracking-tight">
            UPFRONT 360&deg;
          </span>
          <span className="text-studio-muted text-sm">
            {manifest.subtitle}
          </span>
        </div>
        <div className="ml-auto flex items-center gap-3">
          {currentTurn && (
            <div className="flex items-center gap-2">
              <span
                className="w-2 h-2 rounded-full animate-pulse"
                style={{
                  backgroundColor: currentTurn.speaker === 'tiff' ? '#d4a853' : '#4a9ea8',
                }}
              />
              <span className="text-xs text-studio-muted uppercase tracking-wider">
                {currentTurn.speaker} speaking
              </span>
            </div>
          )}
          {playback.isPlaying && (
            <span className="text-xs text-green-400 uppercase tracking-wider">
              REHEARSAL
            </span>
          )}
        </div>
      </header>

      {/* Main content */}
      <div className="flex-1 flex min-h-0">
        {/* Left: Script/Teleprompter */}
        <div className="w-64 shrink-0 p-2 overflow-hidden">
          <Teleprompter
            manifest={manifest}
            currentTurnIndex={playback.currentTurnIndex}
          />
        </div>

        {/* Center: Stage + Controls + Timeline */}
        <div className="flex-1 flex flex-col min-w-0 p-2 gap-2">
          {/* Stage */}
          <div ref={stageContainerRef} className="flex-1 relative rounded-lg overflow-hidden border border-studio-border min-h-0">
            <Stage
              frame={playback.frame}
              camera={currentCamera}
              width={stageDims.width}
              height={stageDims.height}
            />

            {/* Caption overlay */}
            {playback.frame?.captionText && (
              <div className="absolute bottom-6 left-1/2 -translate-x-1/2 max-w-[70%]">
                <div className="bg-black/70 backdrop-blur-sm rounded-lg px-4 py-2 text-center">
                  <span
                    className="text-xs uppercase tracking-wider font-semibold mr-2"
                    style={{
                      color: playback.frame.captionSpeaker === 'tiff' ? '#d4a853' : '#4a9ea8',
                    }}
                  >
                    {playback.frame.captionSpeaker}:
                  </span>
                  <span className="text-sm text-white">
                    {playback.frame.captionText}
                  </span>
                </div>
              </div>
            )}

            {/* Turn indicator */}
            <div className="absolute top-3 left-3 flex items-center gap-2">
              {currentTurn && (
                <div
                  className="px-2 py-1 rounded text-[10px] uppercase tracking-wider font-bold"
                  style={{
                    backgroundColor:
                      currentTurn.speaker === 'tiff'
                        ? 'rgba(212, 168, 83, 0.2)'
                        : 'rgba(74, 158, 168, 0.2)',
                    color: currentTurn.speaker === 'tiff' ? '#d4a853' : '#4a9ea8',
                  }}
                >
                  Turn {playback.currentTurnIndex + 1} / {manifest.turns.length}
                </div>
              )}
            </div>

            {/* Camera indicator */}
            <div className="absolute top-3 right-3">
              <div className="bg-black/50 backdrop-blur-sm rounded px-2 py-1 text-[10px] text-studio-muted uppercase tracking-wider">
                {currentCamera}
              </div>
            </div>
          </div>

          {/* Controls */}
          <Controls
            isPlaying={playback.isPlaying}
            takeState={recording.takeState}
            onPlay={playback.play}
            onPause={playback.pause}
            onRestart={playback.restart}
            onRecord={recording.startRecording}
            onStopRecording={recording.stopRecording}
            onListen={() => {
              if (recording.audioUrl) {
                const audio = new Audio(recording.audioUrl)
                audio.play()
              }
            }}
            onKeep={recording.keepTake}
            onRetake={recording.retake}
            onDelete={recording.deleteTake}
            audioLevels={recording.audioLevels}
          />

          {/* Timeline */}
          <Timeline
            manifest={manifest}
            currentTime={playback.currentTime}
            currentTurnIndex={playback.currentTurnIndex}
            onSeek={playback.seek}
          />
        </div>

        {/* Right: Director Panel */}
        <div className="w-56 shrink-0 p-2">
          <DirectorPanel
            currentCamera={currentCamera}
            currentSpeaker={currentTurn?.speaker ?? null}
          />
        </div>
      </div>
    </div>
  )
}
