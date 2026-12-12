'use client'
import { CameraShot } from '@/lib/types'

interface DirectorPanelProps {
  currentCamera: CameraShot
  currentSpeaker: string | null
  currentEmotion?: string
  currentIntent?: string
}

const CAMERA_SHOTS: { shot: CameraShot; label: string; abbr: string }[] = [
  { shot: 'wide', label: 'Wide Shot', abbr: 'WIDE' },
  { shot: 'closeup-tiff', label: 'Close-Up Tiff', abbr: 'CU-T' },
  { shot: 'closeup-reco', label: 'Close-Up Reco', abbr: 'CU-R' },
  { shot: 'over-shoulder-tiff', label: 'OTS Tiff', abbr: 'OTS-T' },
  { shot: 'over-shoulder-reco', label: 'OTS Reco', abbr: 'OTS-R' },
]

export default function DirectorPanel({ currentCamera, currentSpeaker, currentEmotion, currentIntent }: DirectorPanelProps) {
  return (
    <div className="panel-glass rounded-lg border border-studio-border h-full flex flex-col overflow-hidden">
      {/* Header */}
      <div className="px-3 py-2 border-b border-studio-border flex items-center gap-2 shrink-0">
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.2" className="text-studio-muted">
          <rect x="1" y="3" width="10" height="7" rx="1" />
          <polygon points="4,1 8,1 9,3 3,3" fill="none" />
        </svg>
        <span className="text-[10px] text-studio-muted uppercase tracking-widest font-semibold">Director</span>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {/* Camera monitors grid */}
        <div>
          <span className="text-[9px] text-studio-muted uppercase tracking-wider mb-1.5 block">Camera Select</span>
          <div className="grid grid-cols-2 gap-1.5">
            {CAMERA_SHOTS.map(({ shot, label, abbr }) => {
              const isLive = currentCamera === shot
              return (
                <div
                  key={shot}
                  className={`relative rounded overflow-hidden border ${
                    isLive
                      ? 'border-green-500/50 bg-black/40'
                      : 'border-studio-border bg-black/20'
                  }`}
                >
                  {/* Monitor screen */}
                  <div className="px-2 py-2.5 text-center">
                    <span className={`text-[10px] font-semibold tracking-wider ${
                      isLive ? 'text-green-400' : 'text-studio-muted'
                    }`}>
                      {abbr}
                    </span>
                  </div>
                  {/* LIVE indicator */}
                  {isLive && (
                    <div className="absolute top-1 right-1 flex items-center gap-1">
                      <div className="w-1.5 h-1.5 rounded-full bg-green-400" style={{ boxShadow: '0 0 4px rgba(74, 222, 128, 0.6)' }} />
                      <span className="text-[7px] text-green-400 font-bold">LIVE</span>
                    </div>
                  )}
                  {/* Label */}
                  <div className="px-2 pb-1">
                    <span className="text-[8px] text-studio-muted">{label}</span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Scene info */}
        <div className="space-y-2">
          <span className="text-[9px] text-studio-muted uppercase tracking-wider block">Scene Info</span>

          <div className="bg-black/20 rounded border border-studio-border p-2 space-y-1.5">
            <div className="flex justify-between items-center">
              <span className="text-[9px] text-studio-muted">Speaker</span>
              <span
                className="text-[10px] font-semibold"
                style={{
                  color: currentSpeaker === 'tiff' ? '#d4a853'
                    : currentSpeaker === 'reco' ? '#4a9ea8'
                    : '#555',
                }}
              >
                {currentSpeaker
                  ? currentSpeaker.charAt(0).toUpperCase() + currentSpeaker.slice(1)
                  : '—'}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-[9px] text-studio-muted">Emotion</span>
              <span className="text-[10px] text-studio-text">
                {currentEmotion || '—'}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-[9px] text-studio-muted">Intent</span>
              <span className="text-[10px] text-studio-text">
                {currentIntent || '—'}
              </span>
            </div>
          </div>
        </div>

        {/* Talkback */}
        <div>
          <button className="w-full transport-btn h-8 bg-white/5 hover:bg-white/10 text-studio-muted text-[10px] uppercase tracking-wider font-semibold gap-1.5">
            <svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor">
              <path d="M5 1C3.3 1 2 2.3 2 4v2c0 .6.4 1 1 1h1V4h-.5c0-1.4 1.1-2.5 2.5-2.5S8 2.6 8 4h-.5v3H8c.6 0 1-.4 1-1V4c0-1.7-1.3-3-3-3z" />
              <rect x="4" y="7" width="2" height="2" rx="0.5" />
            </svg>
            Talkback
          </button>
        </div>
      </div>
    </div>
  )
}
