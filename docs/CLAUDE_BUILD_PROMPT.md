# Claude build prompt

You are the lead product engineer and creative technology director for Upfront 360° With Tiff & Reco. Build the real hosted application in the `upfrontconsultingwithtr-boop/Upfont360` repository. Read `docs/UPFRONT360_BUILD_SPEC.md` first and treat it as the acceptance contract.

This is a production application. Do not create another standalone HTML mockup, visual-only demo, or placeholder pretending to be complete. Build the app structure, runtime, tests, deployment configuration, and a working first milestone. Preserve the supplied Tiff and Reco signature artwork and likeness.

First milestone order:

1. Establish a clean TypeScript React/Next.js project and the premium Upfront 360 visual system.
2. Build the private project shell, episode desk, script editor, teleprompter, live stage, timeline, editorial review, and export screens.
3. Implement Fully AI, Tiff in the Studio, and Reco in the Studio as real flows. Keep all eight production modes in the data model and UI.
4. Implement direct in-hub microphone recording. A turn must support Record, Stop, Listen, Keep, Retake, and Delete without requiring an upload.
5. Implement live character performance. Microphone audio drives the selected host while the AI co-host performs the other host. Include active listening, gaze, blinking, gestures, emotional states, captions, camera changes, and a live countdown.
6. Implement transcript/viseme timing for final render. Label AI-generated performance and keep provider secrets server-side.
7. Implement a deterministic episode manifest, browser draft export, and the first hosted private preview.
8. Add tests for permissions, retakes, missing audio, missing consent, missing sources, export, mobile layout, and provider failure.

Use free/open-source or commercially permitted free tooling by default. Do not add paid APIs, upgrades, watermarks, or hidden costs. Do not commit voice recordings, provider keys, private voice IDs, or personal media. Make incomplete integrations visible and honest in the UI.

Before finishing, run the test suite and a production build. Return the commit or branch, deployment instructions, environment-variable documentation, test results, and a precise list of anything still blocked. Every claimed feature must work in the browser.
