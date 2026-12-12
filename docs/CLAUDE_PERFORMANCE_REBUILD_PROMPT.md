# Claude corrective implementation prompt

Stop treating the current Local Cut lip-sync artifact as the intended Upfront 360 performance system. Read `docs/UPFRONT360_PERFORMANCE_CORRECTION.md` and implement that document before adding more screens.

The current behavior is unacceptable because the simulation uses fabricated mouth motion and generic preview behavior. Replace it with a genuine two-host performance timeline using actual takes, transcripts, word/phoneme timing, visemes, directed listener reactions, and camera beats.

Build one polished two-host rehearsal scene as proof:

- Tiff and Reco are rigged illustrated performers, not a still image with a mouth overlay.
- The full rehearsal plays a meaningful scripted exchange with the correct host speaking and the other visibly listening.
- Direct recording happens inside the hub. A take supports Record, Stop, Listen, Keep, Retake, and Delete.
- During live recording, the selected character uses low-latency preview animation while the other character follows the rehearsal scene.
- After a take is kept, transcript/phoneme timing replaces the preview for accurate review and export sync.
- The director timeline controls wide shot, close-ups, reactions, and speaker handoffs.
- Captions, turn indicator, countdown, audio meter, teleprompter, and review state are integrated into one studio experience.

Do not claim phoneme lip sync, live co-hosting, or animation is complete unless it is driven by real episode timing. Commit the replacement implementation, tests, setup notes, and a demo script to the `Upfont360` repository.

Also add a first-class **Video or Audio to Simulated TV Show** workflow. Accept a prerecorded video, audio recording, or synchronized pair. Transcribe it, identify speakers, detect filler words, long pauses, false starts, crosstalk, noise, clipping, and unusable sections, and create a reversible edit decision list. The user must approve automatic cuts. Then build a polished simulated TV episode with a cold open, intro, host handoffs, topic segments, positive-news segment, camera plans, reaction shots, captions, lower thirds, audio cleanup, loudness mastering, credits, and AI disclosure. Preserve the source media and let the user restore every removed section. The result should feel like a professional television cut while staying honest about what was automatically generated and what still needs human review.
