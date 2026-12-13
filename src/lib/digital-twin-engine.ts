/** Product contract for the private Tiff & Reco Digital Twin Engine.
 * Reference media is browser-local and never belongs in Firebase or GitHub.
 */
export const DIGITAL_TWIN_ENGINE = {
  id: 'upfront360-digital-twin-engine', name: 'Tiff & Reco Digital Twin Engine', privacy: 'browser-local',
  hosts: ['tiff', 'reco'] as const,
  capabilities: ['Voice laboratory', 'Personality and expression profiles', 'Shared chemistry timing', 'Emotional performance direction', 'Facial motion and lip sync', 'Autonomous AI episodes', 'Live avatar performance', 'Hybrid real-plus-counterpart hosting', 'Authorized guest profiles', 'Director and edit controls'] as const,
} as const
export type TwinHost = typeof DIGITAL_TWIN_ENGINE.hosts[number]
export type TwinMode = 'ai-duo' | 'tiff-live-reco-ai' | 'reco-live-tiff-ai' | 'guest-hybrid'
export type TwinStage = 'reference' | 'preprocessing' | 'separation' | 'profiling' | 'rendering' | 'studio'
export interface TwinPipelineStep { id: TwinStage; label: string; detail: string; state: 'ready' | 'local-only' | 'planned' }
export const DIGITAL_TWIN_PIPELINE: readonly TwinPipelineStep[] = [
  { id: 'reference', label: 'Private reference vault', detail: 'Approved recordings and portraits stay in this browser.', state: 'local-only' },
  { id: 'preprocessing', label: 'Audio preprocessing', detail: 'Normalize, inspect, and create working copies without publishing.', state: 'planned' },
  { id: 'separation', label: 'Speaker and TV separation', detail: 'Prepare clean speaker turns while preserving the source recording.', state: 'planned' },
  { id: 'profiling', label: 'Personality and chemistry profiles', detail: 'Capture speaking patterns, reactions, timing, and scene direction.', state: 'planned' },
  { id: 'rendering', label: 'Voice and performance render', detail: 'Use approved local voices with captions and measured timing.', state: 'ready' },
  { id: 'studio', label: 'Cinematic studio integration', detail: 'Drive AI episodes, live avatars, hybrid hosting, guests, and the Director Editor.', state: 'ready' },
]
export const DIGITAL_TWIN_MODES: readonly { id: TwinMode; label: string; detail: string }[] = [
  { id: 'ai-duo', label: 'AI Tiff + AI Reco', detail: 'Both digital counterparts host a scripted episode together.' },
  { id: 'tiff-live-reco-ai', label: 'Real Tiff + AI Reco', detail: 'Tiff records live while Reco performs as the approved counterpart.' },
  { id: 'reco-live-tiff-ai', label: 'Real Reco + AI Tiff', detail: 'Reco records live while Tiff performs as the approved counterpart.' },
  { id: 'guest-hybrid', label: 'Guest hybrid', detail: 'Add a real or authorized guest alongside either host mode.' },
]
export function isPrivateTwinUrl(value: string): boolean { return value.startsWith('blob:') || value.startsWith('data:') }
