import type { Speaker } from './types'

export interface PerformerProfile {
  speaker: Exclude<Speaker, 'guest'>
  displayName: string
  palette: {
    skin: string
    skinHighlight: string
    skinShadow: string
    hair: string
    hairHighlight: string
    eyeWhite: string
    iris: string
    pupil: string
    lips: string
    shirt: string
    shirtAccent: string
    brow: string
    accessory: string
    accessoryAccent: string
    glow: string
    outline: string
    eyeshadow?: string
    blazer?: string
  }
  hairDirection: string
  wardrobeDirection: string
  signatureDetails: string[]
  motion: {
    breathRate: number
    blinkRate: number
    listeningBias: 'warm' | 'thoughtful' | 'animated'
  }
  referenceStatus: 'provisional' | 'reference-locked'
}

/**
 * Centralized performer direction. Replace only this data when the approved
 * Tiff/Reco reference pass is ready; the stage and recorder should not need a
 * second rewrite.
 */
export const PERFORMER_PROFILES: Record<'tiff' | 'reco', PerformerProfile> = {
  tiff: {
    speaker: 'tiff',
    displayName: 'Tiff',
    referenceStatus: 'provisional',
    hairDirection: 'Side-swept blonde highlights with darker roots; preserve the eye and brow shapes and face shape from the approved reference.',
    wardrobeDirection: 'Teal lapels over a dark blazer with a teal pendant; wardrobe supports likeness but never substitutes for the face.',
    signatureDetails: ['berry-toned smile', 'teal pendant', 'teal lapels', 'side-swept blonde highlights'],
    palette: {
      skin: '#f0c8a0', skinHighlight: '#f8dabb', skinShadow: '#d4a87a',
      hair: '#5c3f2a', hairHighlight: '#d5ad62', eyeWhite: '#f0ece6',
      iris: '#6a7a50', pupil: '#1a2010', lips: '#8a2838', shirt: '#4aafb8',
      shirtAccent: '#3a9aa3', brow: '#7a5a38', accessory: '#c0a060',
      accessoryAccent: '#d4b878', glow: 'rgba(106, 175, 200, 0.18)',
      outline: '#2a1a0a', eyeshadow: '#b06888', blazer: '#1a1a22',
    },
    motion: { breathRate: 1, blinkRate: 1, listeningBias: 'warm' },
  },
  reco: {
    speaker: 'reco',
    displayName: 'Reco',
    referenceStatus: 'provisional',
    hairDirection: 'Keep the full beard line and texture, eye shape, smile shape, and face proportions under the backward burgundy cap.',
    wardrobeDirection: 'Dark jacket with warm metal accents; the cap and wardrobe must not carry the likeness by themselves.',
    signatureDetails: ['full textured beard', 'backward burgundy cap', 'distinctive smile', 'warm metal accents'],
    palette: {
      skin: '#7a5536', skinHighlight: '#8d6648', skinShadow: '#5e3f25',
      hair: '#0d0d0d', hairHighlight: '#1a1a1a', eyeWhite: '#f0ece6',
      iris: '#2a1f10', pupil: '#050505', lips: '#7a4a3a', shirt: '#0e0e12',
      shirtAccent: '#1a1a22', brow: '#0d0d0d', accessory: '#8b1a1a',
      accessoryAccent: '#a52828', glow: 'rgba(74, 158, 168, 0.15)', outline: '#0a0505',
    },
    motion: { breathRate: 1, blinkRate: 1, listeningBias: 'thoughtful' },
  },
}
