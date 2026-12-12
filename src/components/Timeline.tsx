'use client'
import { EpisodeManifest } from '@/lib/types'

interface TimelineProps {
  manifest: EpisodeManifest
  currentTime: number
  currentTurnIndex: number
  onSeek: (time: number) => void
}

export default function Timeline({ manifest, currentTime, currentTurnIndex, onSeek }: TimelineProps) {
  const totalDuration = manifest.totalDuration
  const progress = (currentTime / totalDuration) * 100

  return (
    <div className="bg-studio-panel rounded-lg p-3 border border-studio-border">
      <div className="flex items-center gap-2 mb-2">
        <span className="text-xs text-studio-muted uppercase tracking-wider">Timeline</span>
        <span className="text-xs text-studio-muted ml-auto">
          {formatTime(currentTime)} / {formatTime(totalDuration)}
        </span>
      </div>

      {/* Timeline bar */}
      <div
        className="relative h-12 bg-studio-bg rounded cursor-pointer overflow-hidden"
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect()
          const x = (e.clientX - rect.left) / rect.width
          onSeek(x * totalDuration)
        }}
      >
        {/* Turn blocks */}
        {manifest.turns.map((turn, i) => {
          const left = (turn.startTime / totalDuration) * 100
          const width = (turn.duration / totalDuration) * 100
          const isTiff = turn.speaker === 'tiff'
          const isActive = i === currentTurnIndex

          return (
            <div
              key={turn.id}
              className={`absolute top-1 bottom-1 rounded transition-opacity ${
                isActive ? 'ring-1 ring-white/40' : ''
              }`}
              style={{
                left: `${left}%`,
                width: `${width}%`,
                backgroundColor: isTiff
                  ? 'rgba(212, 168, 83, 0.4)'
                  : 'rgba(74, 158, 168, 0.4)',
                borderLeft: `2px solid ${isTiff ? '#d4a853' : '#4a9ea8'}`,
              }}
            >
              <span className="text-[9px] text-white/60 px-1 truncate block mt-0.5">
                {turn.speaker.charAt(0).toUpperCase() + turn.speaker.slice(1)}
              </span>
              {/* Camera marker */}
              {turn.camera.map((beat, j) => (
                <div
                  key={j}
                  className="absolute bottom-0.5 w-1 h-1 rounded-full bg-white/40"
                  style={{
                    left: `${(beat.time / turn.duration) * 100}%`,
                  }}
                />
              ))}
            </div>
          )
        })}

        {/* Playhead */}
        <div
          className="absolute top-0 bottom-0 w-0.5 bg-white z-10"
          style={{ left: `${progress}%` }}
        >
          <div className="absolute -top-1 -left-1 w-2.5 h-2.5 bg-white rounded-full" />
        </div>
      </div>
    </div>
  )
}

function formatTime(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${seconds.toString().padStart(2, '0')}`
}
