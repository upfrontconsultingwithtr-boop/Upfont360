# Upfront 360° performance correction

## Decision

Do not continue the current “Local Cut — Lip Sync” visual approach as the show’s main performance system. It is a prototype effect. Its simulated speech uses a repeating synthetic timing loop and its mouth motion is inferred from broad audio frequency bands. It does not create a believable episode performance.

The product must be rebuilt around **directed character performance synchronized to the actual episode timeline**.

## What must stop

- Random cycling through mouth shapes.
- Sinusoidal or fake “speech” animation used as episode simulation.
- Mouth overlays floating over a single flat studio image as the final character solution.
- Head bobbing, blinking, or gestures that are unrelated to dialogue meaning or camera framing.
- An export that claims accurate lip sync without transcript timing.
- Treating a single still image with effects as a complete AI character.

## What the user expects instead

The studio should feel like a filmed animated talk show. Tiff and Reco are present, aware of each other, and performing a complete episode. When Tiff speaks, she communicates with her face, eyes, hands, posture, timing, warmth, and personality. Reco visibly listens, reacts, prepares a response, laughs at the right moment, looks toward Tiff, and shifts naturally when he takes the floor. The same applies in reverse.

The live simulation should make the user feel they are inside a broadcast studio. When one host records, their illustrated character performs in real time. The AI co-host performs in response according to the script, timing, and chosen conversation mode. The episode timeline should be understandable at a glance and should play like a real show, with camera cuts and purposeful moments of silence.

## Required replacement architecture

### 1. Episode-performance timeline

Create a timeline where every turn is a first-class performance object:

```ts
type PerformanceTurn = {
  id: string
  speaker: 'tiff' | 'reco' | 'guest'
  audio: AudioTake | GeneratedVoiceTake
  transcript: WordTiming[]
  visemes: VisemeTiming[]
  emotion: EmotionCurve
  intent: 'open' | 'question' | 'react' | 'debate' | 'laugh' | 'reflect' | 'close' | 'custom'
  camera: CameraPlan
  listenerBehavior: ListenerPlan
  gestures: GestureCue[]
}
```

The performance engine receives actual audio plus word/phoneme timestamps. It must never build final animation from a fake cycle.

### 2. Character rigs

Create rigged, layered Tiff and Reco performers from their approved signature artwork. Each performer requires independent layers for head, eyes, eyelids, brows, mouth/teeth/tongue, torso, arms/hands, and hair/accessories. Use reusable pose and expression states instead of drawing an ellipse over a flattened face.

The initial browser-friendly quality tier can use 2.5D layered art and bone transforms. Its look must be polished enough for a premium studio. A higher-quality render tier may use richer rigging, but the lightweight experience must remain functional.

### 3. Real lip synchronization

For prerecorded or generated speech:

1. Obtain a transcript.
2. Generate word and phoneme timings using forced alignment or a compatible phoneme-timing engine.
3. Map phonemes to visemes.
4. Smooth transitions, coarticulation, blinks, gaze, and expressions.
5. Preserve timing after cuts, retakes, and exports.

For live recording, use low-latency audio-driven preview motion only while recording. After Stop, analyze the take and replace the preview with transcript/viseme timing for review and export.

### 4. Directed performance behavior

Build a performance director that uses the dialogue, punctuation, stage directions, intent, emotion, and camera shot to select behavior.

Required behavior library:

- speaking, listening, agreeing, disagreeing, considering, reacting, laughing, pausing, and handing off
- gaze to co-host, camera, notes, and guest
- natural idle motion with restraint
- contextual hand gestures and posture shifts
- facial emotion that matches the meaning of the words
- listener reactions that never interrupt the speaker visually

### 5. Studio simulation

The simulation must play the real script and actual takes, not an abstract animation demo. It should have:

- wide two-host shot, close-up Tiff, close-up Reco, over-the-shoulder, guest, and custom shots
- a director timeline that schedules camera changes at conversational beats
- live countdown, turn indicator, audio meter, captions, teleprompter, and retake controls
- AI co-host response timing and a clearly visible transition when the floor changes
- the ability to rehearse the whole scene before recording

### 6. Recording workflow

Inside each turn, provide Record, Stop, Listen, Keep, Retake, and Delete. When recording starts, the scene begins with the correct prior line, listener reaction, current camera shot, caption, and host state. The recording must become the exact audio source used by the performance timeline after it is kept.

### 7. Acceptance tests

- A two-host exchange with real audio shows speech matching the mouth shape word by word.
- Tiff’s and Reco’s mouths do not move when they are listeners, except for natural nonverbal reactions.
- Scene timing stays correct after a retake.
- The final exported animation matches the same performance preview.
- Camera changes occur at authored conversational beats.
- A live recording uses a low-latency preview, then upgrades to synchronized final animation after the take is kept.
- The AI-generated episode flow is visibly distinct from live recording and works with authorized Tiff/Reco voices.

## Immediate Claude task

Replace the prototype simulation with the data model and browser architecture above. Build one high-quality two-host rehearsal scene first. It must show a genuine scripted exchange, turn-aware camera direction, active listening, direct recording, retained takes, actual waveform/transcript timing, and accurate final lip sync. Do not add unrelated screens until that performance scene is convincing.
