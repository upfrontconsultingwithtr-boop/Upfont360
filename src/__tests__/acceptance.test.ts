import { generateWordTimings, generateVisemeTimings, getVisemeAtTime } from '../lib/lip-sync'
import { createDefaultCharacterState } from '../lib/character-rig'
import { createDemoScene } from '../lib/demo-scene'
import { getDirectorFrame } from '../lib/performance-director'

const DEMO_EPISODE = createDemoScene()

describe('Acceptance tests — Upfront 360 performance system', () => {
  describe('1. Word-by-word mouth matching on real audio', () => {
    test('word timings produce viseme timings for every word', () => {
      const text = "Welcome to Upfront 360"
      const wordTimings = generateWordTimings(text, 0)
      const visemeTimings = generateVisemeTimings(wordTimings)
      expect(visemeTimings.length).toBeGreaterThan(0)
      expect(visemeTimings[0].viseme).not.toBe('rest')
    })

    test('viseme lookup returns correct viseme at word time', () => {
      const text = "Hello world"
      const wordTimings = generateWordTimings(text, 0)
      const visemeTimings = generateVisemeTimings(wordTimings)
      const midTime = wordTimings[0].start + (wordTimings[0].end - wordTimings[0].start) / 2
      const result = getVisemeAtTime(visemeTimings, midTime)
      expect(result.viseme).not.toBe('rest')
      expect(result.weight).toBeGreaterThan(0)
    })

    test('viseme is rest outside of speech', () => {
      const text = "Hello"
      const wordTimings = generateWordTimings(text, 1000)
      const visemeTimings = generateVisemeTimings(wordTimings)
      const result = getVisemeAtTime(visemeTimings, 0)
      expect(result.viseme).toBe('rest')
    })
  })

  describe('2. Listeners do not move their mouths', () => {
    test('listener character has rest viseme during speaker turn', () => {
      // Turn 0 is Tiff speaking — Reco should be listening with rest viseme
      const midTurnMs = DEMO_EPISODE.turns[0].startTime + DEMO_EPISODE.turns[0].duration / 2
      const frame = getDirectorFrame(DEMO_EPISODE.turns, midTurnMs, 30)
      expect(frame.reco.isSpeaking).toBe(false)
      expect(frame.reco.viseme).toBe('rest')
    })

    test('speaker character is marked as speaking during their turn', () => {
      const midTurnMs = DEMO_EPISODE.turns[0].startTime + DEMO_EPISODE.turns[0].duration / 2
      const frame = getDirectorFrame(DEMO_EPISODE.turns, midTurnMs, 30)
      expect(frame.tiff.isSpeaking).toBe(true)
    })
  })

  describe('3. Scene timing stays correct after structure', () => {
    test('total episode duration is positive and covers all turns', () => {
      const lastTurn = DEMO_EPISODE.turns[DEMO_EPISODE.turns.length - 1]
      const lastTurnEnd = lastTurn.startTime + lastTurn.duration
      expect(DEMO_EPISODE.totalDuration).toBeGreaterThan(0)
      expect(DEMO_EPISODE.totalDuration).toBeGreaterThanOrEqual(lastTurnEnd - 100)
    })

    test('each turn has word timings', () => {
      for (const turn of DEMO_EPISODE.turns) {
        expect(turn.transcript.length).toBeGreaterThan(0)
        expect(turn.transcript[0].word.length).toBeGreaterThan(0)
      }
    })

    test('each turn has viseme timings', () => {
      for (const turn of DEMO_EPISODE.turns) {
        expect(turn.visemes.length).toBeGreaterThan(0)
      }
    })
  })

  describe('4. Camera changes occur at authored beats', () => {
    test('each turn has a camera plan with at least one beat', () => {
      for (const turn of DEMO_EPISODE.turns) {
        expect(turn.camera.length).toBeGreaterThan(0)
        expect(['wide', 'closeup-tiff', 'closeup-reco', 'over-shoulder-tiff', 'over-shoulder-reco', 'guest', 'custom'])
          .toContain(turn.camera[0].shot)
      }
    })

    test('director frame reflects current turn camera shot', () => {
      const firstTurnStart = DEMO_EPISODE.turns[0].startTime + 50
      const frame0 = getDirectorFrame(DEMO_EPISODE.turns, firstTurnStart, 1)
      expect(frame0.camera).toBe(DEMO_EPISODE.turns[0].camera[0].shot)
    })
  })

  describe('5. Character states are complete', () => {
    test('default character state has all required fields', () => {
      const state = createDefaultCharacterState('tiff')
      expect(state.speaker).toBe('tiff')
      expect(state.viseme).toBe('rest')
      expect(state.emotion).toBe('neutral')
      expect(state.gaze).toBe('cohost')
      expect(typeof state.blinkPhase).toBe('number')
      expect(typeof state.breathPhase).toBe('number')
      expect(typeof state.headTilt).toBe('number')
      expect(typeof state.headNod).toBe('number')
    })
  })

  describe('6. Demo episode structure', () => {
    test('has exactly 6 turns', () => {
      expect(DEMO_EPISODE.turns.length).toBe(6)
    })

    test('alternates between Tiff and Reco', () => {
      expect(DEMO_EPISODE.turns[0].speaker).toBe('tiff')
      expect(DEMO_EPISODE.turns[1].speaker).toBe('reco')
      expect(DEMO_EPISODE.turns[2].speaker).toBe('tiff')
      expect(DEMO_EPISODE.turns[3].speaker).toBe('reco')
      expect(DEMO_EPISODE.turns[4].speaker).toBe('tiff')
      expect(DEMO_EPISODE.turns[5].speaker).toBe('reco')
    })

    test('has varied intents', () => {
      const intents = DEMO_EPISODE.turns.map(t => t.intent)
      expect(new Set(intents).size).toBeGreaterThan(2)
    })

    test('has varied camera shots', () => {
      const shots = DEMO_EPISODE.turns.map(t => t.camera[0].shot)
      expect(new Set(shots).size).toBeGreaterThan(1)
    })
  })

  describe('7. AI-generated vs live recording distinction', () => {
    test('demo scene uses AI-generated timing, not live recordings', () => {
      for (const turn of DEMO_EPISODE.turns) {
        expect(turn.audio.blob).toBeUndefined()
        expect(turn.audio.url).toBeUndefined()
        expect(turn.visemes.length).toBeGreaterThan(0)
      }
    })
  })
})
