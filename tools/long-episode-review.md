# Long episode review

The intended limit is 25 minutes (to accommodate a 15–20 minute show and handles). Short voiced takes preserve the existing mix. Longer spoken takes are scheduled as individually decoded 32 kHz mono buffers, retaining at most 192 MiB of PCM; gaps allocate no PCM. This prioritizes exact scheduling and bounded retained audio memory over stereo ambience. Per-cue limits and overlap checks prevent overwriting/truncating timed dialogue. It does not make the recorder or whole browser memory constant. Decode and validate before arming; all nodes use one Web Audio clock and one output route. The rehearsal hook is disabled during capture to avoid doubling imported dialogue; a visual-only take is named accordingly. The source-only change does not provide voice-cloned new dialogue or new performer assets.

The Director accepts up to 90 lines so current 60-line season drafts can round-trip; applying a custom draft from a season URL actually exits the preset and uses that draft. Both hosts now receive close-ups and wides. The episode remains a rehearsal until exact audio, cast likeness, completed file duration, frame health and beginning/middle/end AV sync have been confirmed.

Do not publish a synthetic QA fixture or label it a finished episode.
