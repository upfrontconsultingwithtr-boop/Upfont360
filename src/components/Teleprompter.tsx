'use client'
import { EpisodeManifest } from '@/lib/types'

interface TeleprompterProps {
  manifest: EpisodeManifest
  currentTurnIndex: number
}

export default function Teleprompter({ manifest, currentTurnIndex }: TeleprompterProps) {
  return (
    <div className="bg-studio-panel rounded-lg p-3 border border-studio-border h-full overflow-y-auto">
      <div className="flex items-center gap-2 mb-3">
        <span className="text-xs text-studio-muted uppercase tracking-wider">Script</span>
      </div>

      <div className="space-y-3">
        {manifest.turns.map((turn, i) => {
          const isActive = i === currentTurnIndex
          const isPast = i < currentTurnIndex
          const isTiff = turn.speaker === 'tiff'

          return (
            <div
              key={turn.id}
              className={`p-2 rounded transition-all ${
                isActive
                  ? 'bg-white/5 ring-1 ' + (isTiff ? 'ring-studio-tiff/40' : 'ring-studio-reco/40')
                  : isPast
                    ? 'opacity-40'
                    : 'opacity-70'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <span
                  className="text-xs font-semibold uppercase tracking-wider"
                  style={{ color: isTiff ? '#d4a853' : '#4a9ea8' }}
                >
                  {turn.speaker}
                </span>
                <span className="text-[10px] text-studio-muted italic">
                  ({turn.intent})
                </span>
                {isActive && (
                  <span className="ml-auto text-[10px] text-green-400 animate-pulse">
                    LIVE
                  </span>
                )}
              </div>
              <p className="text-sm text-studio-text leading-relaxed">
                {turn.text}
              </p>
            </div>
          )
        })}
      </div>
    </div>
  )
}
