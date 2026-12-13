# Studio readiness

The AI Episode Pilot now has a compact readiness panel for the stage, browser recording support, local audio cues, microphone support, and the current take. Its action opens the local audio chooser for the complete voice pack or re-enables loaded voices. It never requests camera or microphone permission, starts a take, uploads files, or publishes. Importing a partial selection replaces the voice pack currently loaded for that dialogue, so reselect the complete pack when filling missing cues.

A live cast reports that the microphone still needs a manual check. Scripted AI voice cues are counted for the selected cast: live lines do not need imported audio. The panel keeps the existing Record button as the only way to start a take.

Run `npm run build`, `npx jest --runInBand --coverage=false`, and `npm run qa:browser -- studio-preflight`. The browser test uses synthetic audio and checks the chooser, cue count, voice toggle, zero device permission calls, no outbound requests, and reachable Record control at 320, 390, 820, and 1440 px. Those viewport checks do not replace physical iPhone or iPad QA.
