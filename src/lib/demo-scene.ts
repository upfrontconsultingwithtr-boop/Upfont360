import { EpisodeManifest, PerformanceTurn } from './types'
import { generateWordTimings, generateVisemeTimings } from './lip-sync'

interface ScriptLine {
  speaker: 'tiff' | 'reco'
  intent: PerformanceTurn['intent']
  text: string
  emotion: PerformanceTurn['emotion']
  listenerBehavior: PerformanceTurn['listenerBehavior']
  cameraShot: PerformanceTurn['camera'][0]['shot']
}

const SCRIPT: ScriptLine[] = [
  {
    speaker: 'tiff',
    intent: 'open',
    text: "Welcome to Upfront 360. I'm Tiff, and today we're diving into something that matters to both of us — what actually makes a partnership work.",
    emotion: [
      { time: 0, state: 'warm', intensity: 0.7 },
      { time: 1500, state: 'excited', intensity: 0.5 },
    ],
    listenerBehavior: [
      { time: 0, behavior: 'nodding', intensity: 0.4 },
      { time: 2000, behavior: 'agreeing', intensity: 0.6 },
    ],
    cameraShot: 'wide',
  },
  {
    speaker: 'reco',
    intent: 'react',
    text: "And I'm Reco. You know, people always say communication is key, but I think it goes deeper than that. It's about being willing to hear something you don't want to hear.",
    emotion: [
      { time: 0, state: 'warm', intensity: 0.5 },
      { time: 2000, state: 'thoughtful', intensity: 0.7 },
    ],
    listenerBehavior: [
      { time: 0, behavior: 'nodding', intensity: 0.5 },
      { time: 2500, behavior: 'thinking', intensity: 0.6 },
    ],
    cameraShot: 'closeup-reco',
  },
  {
    speaker: 'tiff',
    intent: 'question',
    text: "That's real. So let me ask you this — what's the hardest conversation you've ever had to have with someone you love?",
    emotion: [
      { time: 0, state: 'warm', intensity: 0.6 },
      { time: 800, state: 'concerned', intensity: 0.5 },
    ],
    listenerBehavior: [
      { time: 0, behavior: 'neutral', intensity: 0.3 },
      { time: 1500, behavior: 'thinking', intensity: 0.7 },
    ],
    cameraShot: 'closeup-tiff',
  },
  {
    speaker: 'reco',
    intent: 'reflect',
    text: "Honestly? It was admitting I was wrong about something I was absolutely sure about. That takes a different kind of strength.",
    emotion: [
      { time: 0, state: 'thoughtful', intensity: 0.8 },
      { time: 2000, state: 'warm', intensity: 0.6 },
    ],
    listenerBehavior: [
      { time: 0, behavior: 'nodding', intensity: 0.5 },
      { time: 1500, behavior: 'agreeing', intensity: 0.8 },
    ],
    cameraShot: 'closeup-reco',
  },
  {
    speaker: 'tiff',
    intent: 'laugh',
    text: "I know exactly what you mean! And you know what's funny? The moment you let go of being right, everything gets easier.",
    emotion: [
      { time: 0, state: 'amused', intensity: 0.8 },
      { time: 1500, state: 'warm', intensity: 0.7 },
    ],
    listenerBehavior: [
      { time: 0, behavior: 'laughing', intensity: 0.7 },
      { time: 1500, behavior: 'nodding', intensity: 0.6 },
    ],
    cameraShot: 'wide',
  },
  {
    speaker: 'reco',
    intent: 'close',
    text: "Facts. That's what Upfront 360 is all about — real conversations, real growth, no filters. We're just getting started.",
    emotion: [
      { time: 0, state: 'excited', intensity: 0.7 },
      { time: 1500, state: 'warm', intensity: 0.8 },
    ],
    listenerBehavior: [
      { time: 0, behavior: 'agreeing', intensity: 0.7 },
      { time: 2000, behavior: 'nodding', intensity: 0.8 },
    ],
    cameraShot: 'wide',
  },
]

export function createDemoScene(): EpisodeManifest {
  let currentTime = 500 // small pre-roll
  const turns: PerformanceTurn[] = []

  for (let i = 0; i < SCRIPT.length; i++) {
    const line = SCRIPT[i]
    const wordTimings = generateWordTimings(line.text, 0, 150)
    const lastWord = wordTimings[wordTimings.length - 1]
    const duration = lastWord.end + 400 // pad end
    const visemes = generateVisemeTimings(wordTimings)

    turns.push({
      id: `turn-${i + 1}`,
      speaker: line.speaker,
      text: line.text,
      audio: { duration, state: 'kept' },
      transcript: wordTimings,
      visemes,
      emotion: line.emotion,
      intent: line.intent,
      camera: [{ time: 0, shot: line.cameraShot, transitionMs: 600 }],
      listenerBehavior: line.listenerBehavior,
      gestures: generateGestures(line.intent, duration),
      startTime: currentTime,
      duration,
    })

    currentTime += duration + 300 // gap between turns
  }

  return {
    id: 'demo-pilot',
    title: 'Upfront 360° With Tiff & Reco',
    subtitle: 'Two Perspectives. One Conversation.',
    turns,
    totalDuration: currentTime,
    createdAt: '2026-12-12T00:00:00.000Z',
  }
}

function generateGestures(intent: string, duration: number): PerformanceTurn['gestures'] {
  const gestures: PerformanceTurn['gestures'] = []

  switch (intent) {
    case 'open':
      gestures.push({ time: 200, type: 'hands-open', duration: 800 })
      break
    case 'question':
      gestures.push({ time: duration * 0.4, type: 'lean-in', duration: 600 })
      break
    case 'reflect':
      gestures.push({ time: 500, type: 'nod', duration: 400 })
      break
    case 'laugh':
      gestures.push({ time: 300, type: 'lean-back', duration: 500 })
      break
    case 'close':
      gestures.push({ time: duration * 0.6, type: 'hands-open', duration: 600 })
      break
  }

  return gestures
}
