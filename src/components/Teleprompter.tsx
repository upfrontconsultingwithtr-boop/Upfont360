'use client'
import { EpisodeManifest } from '@/lib/types'

interface TeleprompterProps {
  manifest: EpisodeManifest
  currentTurnIndex: number
}

export default function Teleprompter({ manifest, currentTurnIndex }: TeleprompterProps) {
  return (
    <div className="panel-glass rounded-lg border border-studio-border h-full flex flex-col overflow-hidden">
      {/* Header */}
      <div className="px-3 py-2 border-b border-studio-border flex items-center gap-2 shrink-0">
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.2" className="text-studio-muted">
          <rect x="2" y="1" width="8" height="10" rx="1" />
          <line x1="4" y1="4" x2="8" y2="4" />
          <line x1="4" y1="6" x2="8" y2="6" />
          <line x1="4" y1="8" x2="6" y2="8" />
        </svg>
        <span className="text-[10px] text-studio-muted uppercase tracking-widest font-semibold">Script</span>
        <span className="ml-auto text-[9px] text-studio-muted">SC. 01</span>
      </div>

      {/* Script body */}
      <div className="flex-1 overflow-y-auto px-1 py-2">
        <div className="space-y-1">
          {manifest.turns.map((turn, i) => {
            const isActive = i === currentTurnIndex
            const isPast = i < currentTurnIndex
            const isTiff = turn.speaker === 'tiff'
            const color = isTiff ? '#d4a853' : '#4a9ea8'

            return (
              <div
                key={turn.id}
                className={`flex gap-1.5 py-1.5 px-1.5 rounded transition-all ${
                  isActive
                    ? 'bg-white/[0.04]'
                    : ''
                }`}
                style={{
                  opacity: isPast ? 0.35 : isActive ? 1 : 0.6,
                }}
              >
                {/* Line number + cue light */}
                <div className="flex flex-col items-center w-5 shrink-0 pt-0.5">
                  <span className="text-[9px] text-studio-muted tabular-nums">{i + 1}</span>
                  {isActive && (
                    <div className="mt-1">
                      <div
                        className="w-2 h-2 rounded-full"
                        style={{
                          backgroundColor: '#4ade80',
                          boxShadow: '0 0 6px rgba(74, 222, 128, 0.5)',
                        }}
                      />
                    </div>
                  )}
                  {isPast && (
                    <svg width="8" height="8" viewBox="0 0 8 8" className="mt-1 text-studio-muted opacity-50">
                      <polyline points="1,4 3,6 7,2" fill="none" stroke="currentColor" strokeWidth="1.5" />
                    </svg>
                  )}
                </div>

                {/* Script content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 mb-0.5">
                    {/* Character badge */}
                    <span
                      className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded"
                      style={{
                        backgroundColor: `${color}20`,
                        color: color,
                      }}
                    >
                      {turn.speaker}
                    </span>
                    <span className="text-[8px] text-studio-muted italic">
                      {turn.intent}
                    </span>
                    {isActive && (
                      <span className="ml-auto text-[8px] text-green-400 font-bold tracking-wider animate-pulse">
                        CUE
                      </span>
                    )}
                  </div>
                  <p className={`text-[11px] leading-relaxed pl-1 ${
                    isPast ? 'text-studio-muted line-through decoration-studio-muted/30' : 'text-studio-text'
                  }`}>
                    {turn.text}
                  </p>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
