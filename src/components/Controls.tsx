'use client'
import { TakeState } from '@/lib/types'

interface ControlsProps {
  isPlaying: boolean
  takeState: TakeState
  onPlay: () => void
  onPause: () => void
  onRestart: () => void
  onRecord: () => void
  onStopRecording: () => void
  onListen: () => void
  onKeep: () => void
  onRetake: () => void
  onDelete: () => void
  audioLevels: number[]
}

export default function Controls({
  isPlaying,
  takeState,
  onPlay,
  onPause,
  onRestart,
  onRecord,
  onStopRecording,
  onListen,
  onKeep,
  onRetake,
  onDelete,
  audioLevels,
}: ControlsProps) {
  return (
    <div className="bg-studio-panel rounded-lg p-3 border border-studio-border">
      <div className="flex items-center gap-3">
        {/* Playback controls */}
        <div className="flex items-center gap-2">
          {isPlaying ? (
            <button
              onClick={onPause}
              className="px-4 py-2 bg-white/10 hover:bg-white/15 text-studio-text rounded text-sm font-medium transition-colors"
            >
              Pause
            </button>
          ) : (
            <button
              onClick={onPlay}
              className="px-4 py-2 bg-studio-accent/20 hover:bg-studio-accent/30 text-studio-accent rounded text-sm font-medium transition-colors"
            >
              Play
            </button>
          )}
          <button
            onClick={onRestart}
            className="px-3 py-2 bg-white/5 hover:bg-white/10 text-studio-muted rounded text-sm transition-colors"
          >
            Restart
          </button>
        </div>

        <div className="w-px h-8 bg-studio-border" />

        {/* Recording controls */}
        <div className="flex items-center gap-2">
          {takeState === 'empty' && (
            <button
              onClick={onRecord}
              className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded text-sm font-medium transition-colors flex items-center gap-2"
            >
              <span className="w-2 h-2 rounded-full bg-red-500" />
              Record
            </button>
          )}
          {takeState === 'recording' && (
            <button
              onClick={onStopRecording}
              className="px-4 py-2 bg-red-500/30 text-red-400 rounded text-sm font-medium animate-pulse flex items-center gap-2"
            >
              <span className="w-2 h-2 rounded-sm bg-red-500" />
              Stop
            </button>
          )}
          {takeState === 'recorded' && (
            <>
              <button
                onClick={onListen}
                className="px-3 py-2 bg-white/10 hover:bg-white/15 text-studio-text rounded text-sm transition-colors"
              >
                Listen
              </button>
              <button
                onClick={onKeep}
                className="px-3 py-2 bg-green-500/20 hover:bg-green-500/30 text-green-400 rounded text-sm transition-colors"
              >
                Keep
              </button>
              <button
                onClick={onRetake}
                className="px-3 py-2 bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-400 rounded text-sm transition-colors"
              >
                Retake
              </button>
            </>
          )}
          {takeState === 'kept' && (
            <>
              <span className="text-xs text-green-400 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-green-400" />
                Take Kept
              </span>
              <button
                onClick={onRetake}
                className="px-3 py-2 bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-400 rounded text-sm transition-colors"
              >
                Retake
              </button>
            </>
          )}
          {(takeState === 'recorded' || takeState === 'kept') && (
            <button
              onClick={onDelete}
              className="px-3 py-2 bg-white/5 hover:bg-red-500/10 text-studio-muted hover:text-red-400 rounded text-sm transition-colors"
            >
              Delete
            </button>
          )}
        </div>

        {/* Audio meter */}
        <div className="ml-auto flex items-end gap-px h-6">
          {audioLevels.slice(0, 16).map((level, i) => (
            <div
              key={i}
              className="w-1 rounded-t transition-all duration-75"
              style={{
                height: `${Math.max(2, level * 24)}px`,
                backgroundColor:
                  level > 0.8 ? '#ef4444'
                    : level > 0.5 ? '#d4a853'
                    : '#4a9ea8',
                opacity: 0.5 + level * 0.5,
              }}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
