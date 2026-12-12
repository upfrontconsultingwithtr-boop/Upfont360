'use client'
import { useState, useEffect, useRef, useMemo } from 'react'
import { createDemoScene } from '@/lib/demo-scene'
import { usePlayback } from '@/hooks/usePlayback'
import { useRecording } from '@/hooks/useRecording'
import Stage from './Stage'
import Timeline from './Timeline'
import Teleprompter from './Teleprompter'
import DirectorPanel from './DirectorPanel'
import Controls from './Controls'

function formatTimecode(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  const frames = Math.floor((ms % 1000) / (1000 / 24))
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}:${String(frames).padStart(2, '0')}`
}

export default function Studio() {
  const manifest = useMemo(() => createDemoScene(), [])
  const playback = usePlayback(manifest)
  const recording = useRecording()
  const stageContainerRef = useRef<HTMLDivElement>(null)
  const [stageDims, setStageDims] = useState({ width: 960, height: 540 })
  const [autoStarted, setAutoStarted] = useState(false)
  const [sessionStart] = useState(() => Date.now())
  const [sessionElapsed, setSessionElapsed] = useState(0)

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

  // Session timer
  useEffect(() => {
    const interval = setInterval(() => {
      setSessionElapsed(Date.now() - sessionStart)
    }, 1000)
    return () => clearInterval(interval)
  }, [sessionStart])

  const currentTurn = playback.currentTurnIndex >= 0
    ? manifest.turns[playback.currentTurnIndex]
    : null
  const currentCamera = playback.frame?.camera ?? 'wide'
  const isRecording = recording.takeState === 'recording'

  const sessionStatus = isRecording ? 'RECORDING' : playback.isPlaying ? 'PLAYBACK' : 'IDLE'

  return (
    <div className="h-screen flex flex-col bg-[#0a0a0f] text-studio-text overflow-hidden">
      {/* DAW Header Bar */}
      <header className="flex items-center px-4 py-1.5 bg-[#0e0e16] border-b border-studio-border shrink-0">
        {/* Left — Studio branding */}
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1.5">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="text-studio-accent">
              <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5" />
              <circle cx="8" cy="8" r="3" fill="currentColor" />
            </svg>
            <span className="text-studio-accent font-bold text-sm tracking-tight">
              UPFRONT 360°
            </span>
          </div>
          <span className="text-[10px] text-studio-muted tracking-wider">STUDIO</span>
        </div>

        {/* Center — Timecode */}
        <div className="flex-1 flex justify-center">
          <div className="bg-black/40 border border-studio-border rounded px-4 py-1">
            <span className="timecode text-lg text-studio-accent font-bold tracking-wider">
              {formatTimecode(playback.currentTime)}
            </span>
          </div>
        </div>

        {/* Right — Session info + recording tally */}
        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className="text-[10px] text-studio-muted truncate max-w-32">
              {manifest.subtitle}
            </div>
            <div className="text-[9px] text-studio-muted/60">
              {manifest.turns.length} turns
            </div>
          </div>

          {/* Recording tally */}
          <div className={`flex items-center gap-1.5 px-2 py-1 rounded border ${
            isRecording
              ? 'bg-red-500/15 border-red-500/30'
              : 'bg-black/20 border-studio-border'
          }`}>
            <div
              className={`w-2 h-2 rounded-full ${isRecording ? 'tally-recording' : ''}`}
              style={{ backgroundColor: isRecording ? '#ff3333' : '#333' }}
            />
            <span className={`text-[9px] font-bold tracking-wider ${
              isRecording ? 'text-red-400' : 'text-studio-muted'
            }`}>
              {isRecording ? 'REC' : 'STBY'}
            </span>
          </div>
        </div>
      </header>

      {/* Main content */}
      <div className="flex-1 flex min-h-0">
        {/* Left: Script Supervisor */}
        <div className="w-60 shrink-0 p-1.5 overflow-hidden flex flex-col">
          <Teleprompter
            manifest={manifest}
            currentTurnIndex={playback.currentTurnIndex}
          />
        </div>

        {/* Center: Booth Viewport + Controls + Timeline */}
        <div className="flex-1 flex flex-col min-w-0 p-1.5 gap-1.5">
          {/* Booth viewport */}
          <div className="flex-1 relative min-h-0 flex flex-col">
            {/* BOOTH A label */}
            <div className="flex items-center gap-2 px-2 py-1 shrink-0">
              <span className="text-[9px] text-studio-muted uppercase tracking-widest font-semibold">Booth A</span>
              <div className="flex-1 h-px bg-studio-border" />
              {currentTurn && (
                <div className="flex items-center gap-1.5">
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{
                      backgroundColor: currentTurn.speaker === 'tiff' ? '#d4a853' : '#4a9ea8',
                    }}
                  />
                  <span className="text-[9px] text-studio-muted uppercase tracking-wider">
                    {currentTurn.speaker}
                  </span>
                </div>
              )}
              <div className="bg-black/30 rounded px-1.5 py-0.5 border border-studio-border">
                <span className="text-[8px] text-studio-muted uppercase tracking-wider">
                  {currentCamera}
                </span>
              </div>
            </div>

            {/* Stage with glass border */}
            <div
              ref={stageContainerRef}
              className="flex-1 relative rounded-lg overflow-hidden booth-viewport min-h-0"
              style={{
                border: '1px solid rgba(100, 110, 140, 0.15)',
                boxShadow: 'inset 0 0 30px rgba(0, 0, 0, 0.3), 0 0 20px rgba(0, 0, 0, 0.2)',
              }}
            >
              <Stage
                frame={playback.frame}
                camera={currentCamera}
                width={stageDims.width}
                height={stageDims.height}
                isRecording={isRecording}
              />

              {/* Caption overlay */}
              {playback.frame?.captionText && (
                <div className="absolute bottom-6 left-1/2 -translate-x-1/2 max-w-[70%]">
                  <div className="bg-black/75 backdrop-blur-sm rounded-lg px-5 py-2.5 text-center border border-white/5">
                    <span
                      className="text-[10px] uppercase tracking-widest font-bold mr-2"
                      style={{
                        color: playback.frame.captionSpeaker === 'tiff' ? '#d4a853' : '#4a9ea8',
                      }}
                    >
                      {playback.frame.captionSpeaker}
                    </span>
                    <span className="text-sm text-white/90">
                      {playback.frame.captionText}
                    </span>
                  </div>
                </div>
              )}

              {/* Turn indicator */}
              {currentTurn && (
                <div className="absolute top-3 left-3">
                  <div
                    className="px-2 py-1 rounded text-[9px] uppercase tracking-wider font-bold border"
                    style={{
                      backgroundColor:
                        currentTurn.speaker === 'tiff'
                          ? 'rgba(212, 168, 83, 0.15)'
                          : 'rgba(74, 158, 168, 0.15)',
                      borderColor:
                        currentTurn.speaker === 'tiff'
                          ? 'rgba(212, 168, 83, 0.25)'
                          : 'rgba(74, 158, 168, 0.25)',
                      color: currentTurn.speaker === 'tiff' ? '#d4a853' : '#4a9ea8',
                    }}
                  >
                    {playback.currentTurnIndex + 1} / {manifest.turns.length}
                  </div>
                </div>
              )}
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
        <div className="w-52 shrink-0 p-1.5">
          <DirectorPanel
            currentCamera={currentCamera}
            currentSpeaker={currentTurn?.speaker ?? null}
            currentEmotion={currentTurn ? currentTurn.emotion[0]?.state : undefined}
            currentIntent={currentTurn?.intent}
          />
        </div>
      </div>

      {/* Session status bar */}
      <footer className="flex items-center px-4 py-1 bg-[#0a0a10] border-t border-studio-border shrink-0">
        <span className="text-[9px] text-studio-muted tracking-wider">
          {manifest.title}
        </span>
        <span className="text-[9px] text-studio-muted/40 mx-2">|</span>
        <span className="text-[9px] text-studio-muted tracking-wider">
          {manifest.subtitle}
        </span>
        <div className="ml-auto flex items-center gap-4">
          <span className="text-[9px] text-studio-muted">
            Session: {formatTimecode(sessionElapsed)}
          </span>
          <span className={`text-[9px] font-semibold tracking-wider ${
            sessionStatus === 'RECORDING' ? 'text-red-400'
              : sessionStatus === 'PLAYBACK' ? 'text-green-400'
              : 'text-studio-muted'
          }`}>
            {sessionStatus}
          </span>
        </div>
      </footer>
    </div>
  )
}
