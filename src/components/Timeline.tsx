'use client'
import { EpisodeManifest } from '@/lib/types'

interface TimelineProps {
  manifest: EpisodeManifest
  currentTime: number
  currentTurnIndex: number
  onSeek: (time: number) => void
  seekDisabled?: boolean
  compact?: boolean
}

function formatTimecode(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  const frames = Math.floor((ms % 1000) / (1000 / 24))
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}:${String(frames).padStart(2, '0')}`
}

function formatTimeShort(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${seconds.toString().padStart(2, '0')}`
}

export default function Timeline({ manifest, currentTime, currentTurnIndex, onSeek, seekDisabled = false, compact = false }: TimelineProps) {
  const totalDuration = manifest.totalDuration
  const progress = (currentTime / totalDuration) * 100

  const tickInterval = compact ? 10000 : 5000
  const ticks: number[] = []
  for (let t = 0; t <= totalDuration; t += tickInterval) {
    ticks.push(t)
  }
  const minorTicks: number[] = []
  if (!compact) {
    for (let t = 0; t <= totalDuration; t += 1000) {
      if (t % tickInterval !== 0) minorTicks.push(t)
    }
  }

  const labelW = compact ? 'w-8' : 'w-10'
  const labelPx = compact ? 32 : 40
  const tiffTurns = manifest.turns.filter(t => t.speaker === 'tiff')
  const recoTurns = manifest.turns.filter(t => t.speaker === 'reco')

  return (
    <div className="panel-glass rounded-lg border border-studio-border">
      <div className="flex items-center gap-2 sm:gap-3 px-2 sm:px-3 py-1 sm:py-1.5 border-b border-studio-border">
        <span className="text-[9px] sm:text-[10px] text-studio-muted uppercase tracking-widest font-semibold">Timeline</span>
        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <span className="timecode text-[10px] sm:text-[11px] text-studio-accent">
            {formatTimecode(currentTime)}
          </span>
          <span className="text-[9px] sm:text-[10px] text-studio-muted">
            / {formatTimeShort(totalDuration)}
          </span>
        </div>
      </div>

      <div
        className={`relative select-none ${seekDisabled ? '' : 'cursor-pointer'}`}
        onClick={(e) => {
          if (seekDisabled) return
          const rect = e.currentTarget.getBoundingClientRect()
          const x = (e.clientX - rect.left - labelPx) / (rect.width - labelPx)
          onSeek(Math.max(0, Math.min(1, x)) * totalDuration)
        }}
      >
        {/* Time ruler */}
        <div className="relative h-5 bg-black/20 border-b border-studio-border">
          <div className={`absolute inset-0 ${compact ? 'ml-8' : 'ml-10'}`}>
            {ticks.map(t => (
              <div
                key={`t-${t}`}
                className="absolute top-0 bottom-0 flex flex-col items-center"
                style={{ left: `${(t / totalDuration) * 100}%` }}
              >
                <div className="w-px h-2.5 bg-studio-muted/40" />
                <span className="text-[7px] text-studio-muted mt-0.5">{formatTimeShort(t)}</span>
              </div>
            ))}
            {minorTicks.map(t => (
              <div
                key={`m-${t}`}
                className="absolute top-0 w-px h-1.5 bg-studio-muted/20"
                style={{ left: `${(t / totalDuration) * 100}%` }}
              />
            ))}
          </div>
        </div>

        {/* Track lanes */}
        <div className="flex flex-col">
          {/* TIFF track */}
          <div className={`flex ${compact ? 'h-6' : 'h-7'}`}>
            <div className={`${labelW} shrink-0 flex items-center justify-center border-r border-studio-border bg-black/15`}>
              <span className="text-[8px] font-bold tracking-wider" style={{ color: '#d4a853' }}>TIFF</span>
            </div>
            <div className="flex-1 relative bg-black/10 border-b border-studio-border/50">
              {tiffTurns.map((turn) => {
                const left = (turn.startTime / totalDuration) * 100
                const width = (turn.duration / totalDuration) * 100
                const isActive = manifest.turns.indexOf(turn) === currentTurnIndex
                return (
                  <div
                    key={turn.id}
                    className={`absolute top-1 bottom-1 rounded-sm ${isActive ? 'ring-1 ring-white/30' : ''}`}
                    style={{
                      left: `${left}%`,
                      width: `${width}%`,
                      background: isActive
                        ? 'linear-gradient(180deg, rgba(212, 168, 83, 0.6) 0%, rgba(212, 168, 83, 0.35) 100%)'
                        : 'linear-gradient(180deg, rgba(212, 168, 83, 0.35) 0%, rgba(212, 168, 83, 0.2) 100%)',
                      borderLeft: '2px solid rgba(212, 168, 83, 0.6)',
                    }}
                  >
                    {!compact && (
                      <span className="text-[7px] text-white/50 px-1 truncate block mt-0.5">
                        {turn.intent}
                      </span>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          {/* RECO track */}
          <div className={`flex ${compact ? 'h-6' : 'h-7'}`}>
            <div className={`${labelW} shrink-0 flex items-center justify-center border-r border-studio-border bg-black/15`}>
              <span className="text-[8px] font-bold tracking-wider" style={{ color: '#4a9ea8' }}>RECO</span>
            </div>
            <div className="flex-1 relative bg-black/10">
              {recoTurns.map((turn) => {
                const left = (turn.startTime / totalDuration) * 100
                const width = (turn.duration / totalDuration) * 100
                const isActive = manifest.turns.indexOf(turn) === currentTurnIndex
                return (
                  <div
                    key={turn.id}
                    className={`absolute top-1 bottom-1 rounded-sm ${isActive ? 'ring-1 ring-white/30' : ''}`}
                    style={{
                      left: `${left}%`,
                      width: `${width}%`,
                      background: isActive
                        ? 'linear-gradient(180deg, rgba(74, 158, 168, 0.6) 0%, rgba(74, 158, 168, 0.35) 100%)'
                        : 'linear-gradient(180deg, rgba(74, 158, 168, 0.35) 0%, rgba(74, 158, 168, 0.2) 100%)',
                      borderLeft: '2px solid rgba(74, 158, 168, 0.6)',
                    }}
                  >
                    {!compact && (
                      <span className="text-[7px] text-white/50 px-1 truncate block mt-0.5">
                        {turn.intent}
                      </span>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* Playhead */}
        <div
          className="absolute top-0 bottom-0 z-10 pointer-events-none"
          style={{ left: `calc(${labelPx}px + (100% - ${labelPx}px) * ${progress / 100})` }}
        >
          <div className="w-px h-full bg-white/80" />
          <div className="absolute -top-0 -left-[4px]">
            <svg width="9" height="6" viewBox="0 0 9 6" fill="white" fillOpacity="0.8">
              <polygon points="0,0 9,0 4.5,6" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  )
}
