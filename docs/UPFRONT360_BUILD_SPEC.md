# Upfront 360° With Tiff & Reco

## Product mandate

Build a hosted, private, production-grade animated talk-show studio. The experience must feel like a premium digital television studio with a billionaire-level visual finish, natural performers, cinematic direction, and a seamless workflow. The product is a living show system with digital performers, not a talking photograph editor.

The launch experience is **Upfront 360° With Tiff & Reco**. The first pilot is **Two Perspectives. One Conversation.** The first launch priorities are Fully AI and Tiff in the Studio. Reco in the Studio must have equal capability and follows immediately.

The system must work on desktop, Chromebook, tablet, and phone where browser capabilities allow. It must be private by default, responsive, keyboard accessible, and clear about what is local, what is saved, and what is AI-generated.

## Non-negotiable creative standard

- Tiff and Reco are recurring illustrated characters with consistent signature likeness.
- Characters talk, listen, react, laugh, gesture, shift attention, blink, express emotion, and behave like performers.
- Active speech produces accurate word/phoneme-timed lip sync. Audio-reactive mouth movement alone is insufficient for the final system.
- The listening character has believable active-listening behavior and never looks frozen.
- Camera direction, framing, transitions, lighting, captions, sound design, and pacing feel like a professional show.
- No static portraits pretending to be animation. No robotic performances. No fake guest participation.
- AI performances are clearly disclosed. Tiff and Reco voice replicas are used only under their explicit authorization. Guests require explicit consent for voice or likeness use.

## Production modes

Every mode must expose an Other / Custom option and preserve the same review, permissions, caption, and export safeguards.

1. **Fully Autonomous AI Episodes**. The system researches from approved sources, creates a show outline, writes dialogue, assigns performances, directs cameras, generates or selects the visual package, mixes audio, captions the episode, and queues a reviewable draft. It must never publish autonomously without editorial approval.
2. **Script-to-Cartoon**. Paste or write a script. The system turns speaker labels and stage directions into a timed animated performance.
3. **Conversation-to-Cartoon**. Record or import a conversation, separate speakers where possible, transcribe it, map speakers to characters, and turn the exchange into a reviewable cartoon scene.
4. **Live Cartoon Broadcasting**. Microphone and optional camera input drive the selected performer during a live studio simulation. The other host can be AI-driven. Show a visible LIVE state and a live countdown.
5. **Manual Director**. A timeline and director panel control shots, scene changes, speaker focus, music, sound effects, captions, lower thirds, and take selection.
6. **Hybrid AI Co-Hosting**. Tiff or Reco records alone while the other host is an authorized AI voice and animated performer. The microphone drives the real host’s character in real time while AI drives the other character.
7. **Asynchronous Recording**. Record turns separately, save takes locally or to the private project, review, replace, reorder, and export later. No co-presence is required.
8. **Virtual Guest Appearances**. Guests can participate live, asynchronously, or through an authorized voice/likeness package. The system must record consent and display guest AI disclosure when applicable.

9. **Video or Audio to Simulated TV Show**. The user can provide a prerecorded video, an audio recording, or both. The system analyzes the media, identifies speakers, transcribes the conversation, detects pauses, filler words, crosstalk, false starts, noise, and unusable sections, then creates an editable simulated television episode. It can preserve the original people, map them to authorized illustrated characters, or use the Tiff and Reco studio hosts where permissions allow. Every automatic edit must be reviewable and reversible.

## Core workflow

1. Create a private project and choose a mode.
2. Select episode format, topic, tone, duration, audience, visual style, and camera language. Every control includes Other / Custom.
3. Choose Tiff, Reco, both, AI co-hosting, real recording, or a consenting guest.
4. Draft or import the script. Speaker labels and stage directions are editable.
5. Run the performance preview. The animated studio simulates the complete episode with speech, lip sync, expressions, gestures, listening reactions, captions, camera changes, and music cues.
6. Record directly inside the hub. A turn has Record, Stop, Listen, Keep, Retake, and Delete. The user must not need to upload a separate audio file for direct recording.
7. While recording, the live studio shows the animated characters performing. The microphone drives the selected character’s facial and body performance while the AI co-host performs the other character. Display a live timer and time remaining.
8. Review the episode on a timeline. Edit script, captions, timing, takes, host assignment, camera shots, music, and transitions.
9. Run release checks. The system blocks publishing until required checks are acknowledged.
10. Export a high-quality episode with captions, an AI disclosure, credits, and an editable project manifest.

### Prerecorded media transformation workflow

Support prerecorded video only, audio only, or synchronized video plus audio. Provide local-first ingest with a clear privacy state and progress indicator, speaker diarization, transcript creation, word timing, optional separation of overlapping speakers, and detection of silence, long pauses, filler words, repeated phrases, false starts, clipping, hum, background noise, and camera or continuity problems.

Create an editable edit decision list showing every suggested cut, replacement, cleanup, and transition. Approved unusable sections can be removed with audio crossfades, room-tone repair, caption retiming, and visual-continuity handling. The system can select wide shots, close-ups, over-the-shoulder views, reaction shots, B-roll placeholders, lower thirds, title cards, and transitions.

The resulting cut should have a simulated TV-show structure with a cold open, intro, host handoff, topic segments, conversation or debate beats, positive-news segment, break markers, outro, credits, captions, and AI disclosure. Include professional loudness normalization, noise reduction, de-essing, EQ, compression, limiting, and export presets. Automatic cleanup is reversible, and no meaningful content may be silently deleted.

## Character performance system

Use a layered 2D/2.5D or 3D system that can run in a browser with graceful quality tiers. Preserve the supplied signature illustrated artwork and likeness. Do not replace the characters with generic avatars.

Required runtime layers include:

- Audio analysis for live microphone and prerecorded speech.
- Phoneme or viseme timing for final lip sync.
- Mouth shapes for rest, vowels, bilabials, fricatives, rounded vowels, and open speech.
- Blinking, eye saccades, gaze targets, brow movement, head motion, breathing, posture shifts, and hand gestures.
- Speaker focus and listener state.
- Emotional state such as neutral, amused, concerned, thoughtful, excited, skeptical, warm, and surprised.
- Beat-aware reactions tied to punctuation, pauses, laughter, interruptions, and stage directions.
- Camera-aware composition so gestures remain inside frame.

The live preview may use low-latency audio analysis. Final export must use transcript/phoneme timing whenever available and must preserve sync after edits.

## AI episode system

The AI show can generate episode drafts using Tiff and Reco’s authorized AI voice replicas. The voice service must be abstracted behind a provider interface so the app can use the current authorized provider or a local/free engine later. Never expose provider secrets in browser code.

The first AI episode must be reproducible from a saved episode manifest. Each generated take stores speaker, voice mode, text, model/provider metadata, timestamp, disclosure state, and consent reference. The UI must distinguish AI audio from user-recorded audio.

## Editorial and safety gates

- Use verified facts and retain source URLs or citations for news claims.
- Do not invent facts, guests, quotes, or participation.
- Require review for factual claims, media rights, voice permissions, guest consent, AI disclosure, and final editorial approval.
- Positive-news and healthy-debate formats are supported without forcing false balance.
- Keep an audit trail of approvals and changes.
- Private host recordings and voice identifiers are never embedded in public client bundles.

## Studio interface

The interface should feel like a beautiful private broadcast control room, with a clear hierarchy:

- Studio home with recent projects, episode status, live countdown, and production progress.
- Episode desk with mode, format, topic, duration, audience, and custom controls.
- Script and teleprompter workspace with speaker labels, stage directions, source notes, and caption editing.
- Live stage with animated Tiff and Reco, active speaker indicator, live mic state, countdown, meters, record/stop/retake controls, and camera preview.
- Timeline and director workspace with scenes, takes, shots, captions, music, transitions, and review markers.
- Editorial review panel with release gates and source list.
- Export center with quality, aspect ratio, caption, disclosure, and credit settings.
- Universal Other / Custom fields throughout.

The visual language should be futuristic, high-tech, warm, artsy, polished, and unmistakably Upfront. Maintain strong contrast, readable typography, fluid motion, and responsive layouts. Avoid a bland admin dashboard.

## Technical architecture

Preferred structure is a TypeScript React/Next.js app with a clean separation between:

- `apps/web` for the studio UI and browser runtime.
- `packages/character-runtime` for animation, visemes, gaze, expressions, and stage composition.
- `packages/episode-engine` for manifests, scenes, turns, timing, and exports.
- `packages/editorial` for sources, approvals, permissions, and AI disclosure.
- `packages/media` for recording, waveform/level data, transcription adapters, and render jobs.
- `packages/providers` for TTS/voice/avatar adapters with no provider secrets in client code.
- `packages/design-system` for the visual system and reusable controls.

Use a typed episode manifest as the source of truth. Keep rendering deterministic from the manifest. Use Web Audio, MediaRecorder, WebCodecs where available, and server-side rendering only for capabilities that cannot run reliably in-browser. Provide a browser-only fallback for recording and draft export.

## Hosting and privacy

Deploy the web app to the authorized Vercel project connected to the `Upfont360` GitHub repository. Use a private preview first. Add authentication before private voice assets or saved projects are enabled. Use server-side environment variables for all provider keys. Never commit recordings, voice IDs, API keys, or personal media to a public repository.

The initial hosted build may store draft projects locally while authentication and private storage are completed. Clearly label local-only state. The production path should use private object storage and a database with per-project access controls.

## Free-first rule

The target is zero mandatory software cost. Prefer open-source and commercially permitted free tools. Build local fallbacks for recording, captions, audio mixing, and draft rendering. Do not silently introduce paid APIs, upgrades, watermarks, or licenses. Any unavoidable hosting, compute, storage, model, or licensing cost must be shown before use and require Tiff’s approval.

## Definition of done for the first hosted milestone

- Hosted private app opens on desktop and mobile.
- User can create a project and choose Fully AI, Tiff in the Studio, or Reco in the Studio.
- User can write a two-host script with speaker labels and stage directions.
- User can run a full animated simulation with visible camera changes, active listening, captions, and live countdown.
- User can record directly in the hub without uploading a file.
- The selected real host is driven by the microphone while the AI host performs the other turn.
- User can retake, keep, reorder, and preview takes.
- Final export contains synchronized audio, animated performance, captions, AI disclosure, and credits.
- Release checks visibly show what is complete and what remains.
- Mobile and desktop layouts pass basic accessibility and responsive checks.
- A test script covers recording permission, interrupted recording, retake, export, missing consent, missing sources, and provider failure.

## Claude handoff instruction

Build the actual Upfront 360° application from this document in the `upfrontconsultingwithtr-boop/Upfont360` repository. Treat this document as the contract. Do not return another standalone mockup or a static HTML demo. Create the project structure, implement the first hosted milestone, preserve the supplied signature artwork, and make every incomplete provider capability explicit in the UI. Keep the application free-first, private by default, and ready for Vercel deployment. Return a working branch or commit, a setup guide, environment-variable documentation, tests, and a short list of known limitations. Do not claim a capability is complete unless it works in the browser.
