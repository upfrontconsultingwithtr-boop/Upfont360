'use client'
import { useState } from 'react'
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
  onDownload: () => void
  onKeep: () => void
  onRetake: () => void
  onDelete: () => void
  audioLevels: number[]
  transportLocked?: boolean
  compact?: boolean
  finalizing?: boolean
}

const DB_MARKS = ['-40', '-20', '-12', '-6', '-3', '0']

function getRecordingStatus(takeState: TakeState): { text: string; color: string } {
  switch (takeState) {
    case 'recording': return { text: 'RECORDING', color: '#ff3333' }
    case 'recorded': return { text: 'REVIEW', color: '#d4a853' }
    case 'kept': return { text: 'KEPT', color: '#4ade80' }
    default: return { text: 'STANDBY', color: '#6b7280' }
  }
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
  onDownload,
  onKeep,
  onRetake,
  onDelete,
  audioLevels,
  transportLocked = false,
  compact = false,
  finalizing = false,
}: ControlsProps) {
  const [takeCount, setTakeCount] = useState(1)
  const status = finalizing ? { text: 'FINISHING', color: '#f5ca82' } : getRecordingStatus(takeState)

  const handleRetake = () => {
    setTakeCount(c => c + 1)
    onRetake()
  }

  const btnSize = compact ? 'w-9 h-9' : 'w-9 h-9'
  const bigBtnSize = compact ? 'w-10 h-10' : 'w-11 h-11'

  return (
    <div className="panel-glass rounded-lg border border-studio-border">
      <div className={`flex items-center gap-1 px-2 sm:px-3 py-2 ${compact ? 'flex-wrap justify-center' : ''}`}>
        {/* Recording Status */}
        <div className="flex items-center gap-1.5 sm:gap-2 mr-2 sm:mr-3">
          <div
            className={`w-2 h-2 rounded-full ${takeState === 'recording' ? 'tally-recording' : ''}`}
            style={{ backgroundColor: status.color }}
          />
          <span className="text-[9px] sm:text-[10px] font-bold tracking-widest" style={{ color: status.color }}>
            {status.text}
          </span>
        </div>

        {/* Transport Controls */}
        <div className="flex items-center gap-1">
          <button
            onClick={onRestart}
            className={`transport-btn ${btnSize} bg-white/5 hover:bg-white/10 text-studio-muted hover:text-studio-text`}
            disabled={transportLocked}
              title="Restart"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
              <rect x="1" y="2" width="2" height="10" />
              <polygon points="5,7 13,2 13,12" />
            </svg>
          </button>

          {isPlaying ? (
            <button
              onClick={onPause}
              className={`transport-btn ${bigBtnSize} bg-studio-accent/20 hover:bg-studio-accent/30 text-studio-accent border-studio-accent/30`}
              disabled={transportLocked}
              title="Pause"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                <rect x="3" y="2" width="4" height="12" rx="1" />
                <rect x="9" y="2" width="4" height="12" rx="1" />
              </svg>
            </button>
          ) : (
            <button
              onClick={onPlay}
              className={`transport-btn ${bigBtnSize} bg-studio-accent/20 hover:bg-studio-accent/30 text-studio-accent border-studio-accent/30`}
              disabled={transportLocked}
              title="Play"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                <polygon points="3,1 15,8 3,15" />
              </svg>
            </button>
          )}

          {takeState === 'recording' ? (
            <button
              onClick={onStopRecording}
              disabled={finalizing}
              className={`transport-btn ${bigBtnSize} bg-red-500/30 hover:bg-red-500/40 text-red-400 border-red-500/30 tally-recording`}
              title="Stop Recording"
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
                <rect x="2" y="2" width="10" height="10" rx="1" />
              </svg>
            </button>
          ) : takeState === 'empty' ? (
            <button
              onClick={onRecord}
              className={`transport-btn ${bigBtnSize} bg-red-500/15 hover:bg-red-500/25 text-red-400 border-red-500/20`}
              title="Record"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                <circle cx="8" cy="8" r="6" />
              </svg>
            </button>
          ) : null}
        </div>

        <div className="w-px h-9 bg-studio-border mx-1 sm:mx-2" />

        {/* Take Counter */}
        <div className="flex items-center gap-2 mr-2 sm:mr-3">
          <div className="bg-black/40 border border-studio-border rounded px-2 sm:px-3 py-1.5">
            <span className="timecode text-[10px] sm:text-[11px] text-studio-accent font-bold">
              TAKE {String(takeCount).padStart(2, '0')}
            </span>
          </div>
        </div>

        {/* Take Management */}
        {takeState === 'recorded' && (
          <div className="flex items-center gap-1">
            <button
              onClick={onListen}
              className="transport-btn h-7 sm:h-8 px-2 sm:px-3 bg-white/5 hover:bg-white/10 text-studio-text text-[10px] sm:text-xs"
            >
              PREVIEW
            </button>
            <button
              onClick={onDownload}
              className="transport-btn h-7 sm:h-8 px-2 sm:px-3 bg-studio-accent/15 hover:bg-studio-accent/25 text-studio-accent border-studio-accent/20 text-[10px] sm:text-xs font-semibold"
            >
              DOWNLOAD
            </button>
            <button
              onClick={onKeep}
              className="transport-btn h-7 sm:h-8 px-2 sm:px-3 bg-green-500/15 hover:bg-green-500/25 text-green-400 border-green-500/20 text-[10px] sm:text-xs font-semibold"
            >
              KEEP
            </button>
            <button
              onClick={handleRetake}
              className="transport-btn h-7 sm:h-8 px-2 sm:px-3 bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-400 border-yellow-500/15 text-[10px] sm:text-xs"
            >
              RETAKE
            </button>
          </div>
        )}
        {takeState === 'kept' && (
          <div className="flex items-center gap-2">
            <span className="text-[9px] sm:text-[10px] text-green-400 font-semibold flex items-center gap-1">
              <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="2,5 4,7 8,3" />
              </svg>
              LOCKED
            </span>
            <button
              onClick={handleRetake}
              className="transport-btn h-7 sm:h-8 px-2 sm:px-3 bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-400 border-yellow-500/15 text-[10px] sm:text-xs"
            >
              RETAKE
            </button>
          </div>
        )}
        {(takeState === 'recorded' || takeState === 'kept') && (
          <button
            onClick={onDelete}
            className="transport-btn h-7 sm:h-8 px-2 bg-white/3 hover:bg-red-500/10 text-studio-muted hover:text-red-400 text-xs ml-1"
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5">
              <line x1="2" y1="2" x2="10" y2="10" />
              <line x1="10" y1="2" x2="2" y2="10" />
            </svg>
          </button>
        )}

        {/* VU Meter */}
        {!compact && (
          <div className="ml-auto flex items-end gap-0.5 h-8 mr-1">
            <div className="flex flex-col justify-between h-full mr-1">
              {DB_MARKS.filter((_, i) => i % 2 === 0).reverse().map(db => (
                <span key={db} className="text-[7px] text-studio-muted leading-none">{db}</span>
              ))}
            </div>
            {audioLevels.slice(0, 24).map((level, i) => {
              const barH = Math.max(1, level * 32)
              const color = level > 0.85 ? '#ef4444'
                : level > 0.65 ? '#eab308'
                : level > 0.4 ? '#d4a853'
                : '#4a9ea8'
              return (
                <div
                  key={i}
                  className="w-[3px] rounded-t transition-all duration-75"
                  style={{
                    height: `${barH}px`,
                    backgroundColor: color,
                    opacity: 0.6 + level * 0.4,
                  }}
                />
              )
            })}
          </div>
        )}
        {compact && (
          <div className="ml-auto flex items-end gap-0.5 h-6">
            {audioLevels.slice(0, 12).map((level, i) => {
              const barH = Math.max(1, level * 24)
              const color = level > 0.85 ? '#ef4444'
                : level > 0.65 ? '#eab308'
                : level > 0.4 ? '#d4a853'
                : '#4a9ea8'
              return (
                <div
                  key={i}
                  className="w-[2px] rounded-t transition-all duration-75"
                  style={{
                    height: `${barH}px`,
                    backgroundColor: color,
                    opacity: 0.6 + level * 0.4,
                  }}
                />
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
