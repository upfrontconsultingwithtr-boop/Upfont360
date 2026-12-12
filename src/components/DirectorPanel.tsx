'use client'
import { CameraShot } from '@/lib/types'

interface DirectorPanelProps {
  currentCamera: CameraShot
  currentSpeaker: string | null
}

const CAMERA_SHOTS: { shot: CameraShot; label: string; icon: string }[] = [
  { shot: 'wide', label: 'Wide', icon: '[ ]' },
  { shot: 'closeup-tiff', label: 'CU Tiff', icon: '[T]' },
  { shot: 'closeup-reco', label: 'CU Reco', icon: '[R]' },
  { shot: 'over-shoulder-tiff', label: 'OTS Tiff', icon: '/T' },
  { shot: 'over-shoulder-reco', label: 'OTS Reco', icon: 'R\\' },
]

export default function DirectorPanel({ currentCamera, currentSpeaker }: DirectorPanelProps) {
  return (
    <div className="bg-studio-panel rounded-lg p-3 border border-studio-border">
      <div className="flex items-center gap-2 mb-3">
        <span className="text-xs text-studio-muted uppercase tracking-wider">Director</span>
      </div>

      {/* Camera shots */}
      <div className="mb-3">
        <span className="text-[10px] text-studio-muted uppercase mb-1 block">Camera</span>
        <div className="grid grid-cols-5 gap-1">
          {CAMERA_SHOTS.map(({ shot, label }) => (
            <div
              key={shot}
              className={`text-center py-1.5 px-1 rounded text-[10px] border ${
                currentCamera === shot
                  ? 'bg-studio-accent/20 border-studio-accent/40 text-studio-accent'
                  : 'border-studio-border text-studio-muted'
              }`}
            >
              {label}
            </div>
          ))}
        </div>
      </div>

      {/* Current state */}
      <div className="flex items-center gap-3 text-xs">
        <div>
          <span className="text-studio-muted">Speaker: </span>
          <span
            className="font-semibold"
            style={{
              color: currentSpeaker === 'tiff' ? '#d4a853'
                : currentSpeaker === 'reco' ? '#4a9ea8'
                : '#888',
            }}
          >
            {currentSpeaker
              ? currentSpeaker.charAt(0).toUpperCase() + currentSpeaker.slice(1)
              : 'None'}
          </span>
        </div>
        <div>
          <span className="text-studio-muted">Shot: </span>
          <span className="text-studio-text">{currentCamera}</span>
        </div>
      </div>
    </div>
  )
}
