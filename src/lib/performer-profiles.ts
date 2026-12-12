import type { Speaker } from './types'

// ─── Performer Profile Types ────────────────────────────────────────

export interface PerformerPalette {
  // Skin
  skin: string
  skinHighlight: string
  skinShadow: string
  skinDeep: string

  // Hair
  hair: string
  hairHighlight: string
  hairShadow: string

  // Eyes
  eyeWhite: string
  iris: string
  irisRing: string
  pupil: string

  // Lips
  lips: string
  lipsHighlight: string
  lipsShadow: string

  // Wardrobe
  shirt: string
  shirtAccent: string
  brow: string
  accessory: string
  accessoryAccent: string
  glow: string
  outline: string
  eyeshadow?: string
  blazer?: string
  blazerHighlight?: string

  // Mouth interior
  teethColor: string
  gumColor: string
}

export interface PerformerMotion {
  breathRate: number
  blinkRate: number
  listeningBias: 'warm' | 'thoughtful' | 'animated'
  idleSwayAmount: number
  gestureFrequency: number
  headTiltRange: number
  nodIntensity: number
}

export interface PerformerWardrobe {
  topDescription: string
  bottomDescription: string
  accessoryDescription: string
  signatureDetails: string[]
}

export interface PerformerFacialLandmarks {
  eyeSpacing: number       // 0-1, wider = further apart
  browHeight: number       // 0-1, higher = more arched
  noseWidth: number        // 0-1
  jawWidth: number         // 0-1
  chinLength: number       // 0-1
  lipFullness: number      // 0-1
  cheekWidth: number       // 0-1
}

export interface PerformerExpressions {
  neutralMouthCurve: number      // -1 to 1, positive = resting smile
  smileIntensity: number         // how big the smile gets
  browExpressiveness: number     // 0-1, how much brows move
  eyeOpenness: number            // 0-1, default eye openness
  laughStyle: 'wide' | 'closed' | 'gentle'
}

export interface PerformerProfile {
  speaker: Exclude<Speaker, 'guest'>
  displayName: string
  fullName: string
  role: string
  palette: PerformerPalette
  motion: PerformerMotion
  wardrobe: PerformerWardrobe
  facialLandmarks: PerformerFacialLandmarks
  expressions: PerformerExpressions
  referenceStatus: 'provisional' | 'reference-locked'
}

// ─── Reference-Locked Performer Profiles ────────────────────────────
// These values are matched to approved reference photos.
// Do not modify without a new reference pass.

export const PERFORMER_PROFILES: Record<'tiff' | 'reco', PerformerProfile> = {
  tiff: {
    speaker: 'tiff',
    displayName: 'Tiff',
    fullName: 'Tiffany',
    role: 'Host / Lead',
    referenceStatus: 'reference-locked',

    palette: {
      // Skin — fair, warm undertone
      skin: '#f2d0b0',
      skinHighlight: '#fae4cc',
      skinShadow: '#d4a880',
      skinDeep: '#b89068',

      // Hair — golden blonde
      hair: '#d4a860',
      hairHighlight: '#e8c880',
      hairShadow: '#a08040',

      // Eyes — green-hazel
      eyeWhite: '#f4f0ea',
      iris: '#5a7a3a',
      irisRing: '#3a5020',
      pupil: '#0a1008',

      // Lips — rich berry-rose
      lips: '#a83040',
      lipsHighlight: '#d05068',
      lipsShadow: '#782028',

      // Wardrobe — signature teal top + dark blazer
      shirt: '#3aabb5',
      shirtAccent: '#2a8f98',
      brow: '#b08850',
      accessory: '#d4a850',
      accessoryAccent: '#e8c878',
      glow: 'rgba(80, 170, 190, 0.18)',
      outline: '#3a2818',
      eyeshadow: '#9a5878',
      blazer: '#151520',
      blazerHighlight: '#2a2a35',

      // Mouth interior
      teethColor: '#f8f4f0',
      gumColor: '#c06878',
    },

    motion: {
      breathRate: 1.0,
      blinkRate: 1.0,
      listeningBias: 'warm',
      idleSwayAmount: 0.3,
      gestureFrequency: 0.6,
      headTiltRange: 0.25,
      nodIntensity: 0.5,
    },

    wardrobe: {
      topDescription: 'Signature teal fitted top with dark structured blazer',
      bottomDescription: 'Professional dark slacks',
      accessoryDescription: 'Gold stud earrings with small dangle drops',
      signatureDetails: [
        'Gold earring studs with teardrop dangles',
        'Subtle warm glow around shoulders',
        'Blazer lapels catch studio light',
      ],
    },

    facialLandmarks: {
      eyeSpacing: 0.52,
      browHeight: 0.65,
      noseWidth: 0.4,
      jawWidth: 0.55,
      chinLength: 0.45,
      lipFullness: 0.6,
      cheekWidth: 0.5,
    },

    expressions: {
      neutralMouthCurve: 0.15,     // slight resting smile — warm host presence
      smileIntensity: 0.85,
      browExpressiveness: 0.7,
      eyeOpenness: 0.75,
      laughStyle: 'wide',
    },
  },

  reco: {
    speaker: 'reco',
    displayName: 'Reco',
    fullName: 'Ricardo',
    role: 'Co-Host',
    referenceStatus: 'reference-locked',

    palette: {
      // Skin — deep warm brown
      skin: '#7a5536',
      skinHighlight: '#8d6648',
      skinShadow: '#5e3f25',
      skinDeep: '#4a3018',

      // Hair — close-cropped black
      hair: '#0d0d0d',
      hairHighlight: '#1a1a1a',
      hairShadow: '#050505',

      // Eyes — deep brown
      eyeWhite: '#f0ece6',
      iris: '#2a1f10',
      irisRing: '#1a1008',
      pupil: '#050505',

      // Lips — warm brown
      lips: '#7a4a3a',
      lipsHighlight: '#8a5a48',
      lipsShadow: '#5a3228',

      // Wardrobe — black shirt, deep maroon cap
      shirt: '#0e0e12',
      shirtAccent: '#1a1a22',
      brow: '#0d0d0d',
      accessory: '#7a1520',         // deep maroon cap (reference-matched)
      accessoryAccent: '#9a2530',
      glow: 'rgba(74, 158, 168, 0.15)',
      outline: '#0a0505',

      // Mouth interior
      teethColor: '#f4f0ea',
      gumColor: '#a85060',
    },

    motion: {
      breathRate: 0.9,
      blinkRate: 0.85,
      listeningBias: 'thoughtful',
      idleSwayAmount: 0.2,
      gestureFrequency: 0.4,
      headTiltRange: 0.2,
      nodIntensity: 0.4,
    },

    wardrobe: {
      topDescription: 'Black crew-neck tee',
      bottomDescription: 'Dark casual pants',
      accessoryDescription: 'Deep maroon fitted cap',
      signatureDetails: [
        'Deep maroon cap worn straight',
        'Relaxed but attentive posture',
        'Subtle studio backlight rim on shoulders',
      ],
    },

    facialLandmarks: {
      eyeSpacing: 0.5,
      browHeight: 0.55,
      noseWidth: 0.5,
      jawWidth: 0.6,
      chinLength: 0.5,
      lipFullness: 0.55,
      cheekWidth: 0.55,
    },

    expressions: {
      neutralMouthCurve: 0.05,     // relaxed, almost neutral
      smileIntensity: 0.7,
      browExpressiveness: 0.5,
      eyeOpenness: 0.7,
      laughStyle: 'closed',
    },
  },
}

// ─── Backward-Compatible Palette Access ─────────────────────────────
// character-rig.ts imports palettes from here via PERFORMER_PROFILES.
// This keeps the palette → drawing-code separation clean.

export type { PerformerPalette as CharacterPaletteFromProfile }
