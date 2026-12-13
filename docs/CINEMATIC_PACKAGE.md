# Upfront 360 · Cinematic episode graphics
Open **Cinematic package** in Director & Edit and enable it for the next
take. Choose **Signature**, **After Hours**, **News Desk** or **Overtime**
and set the subtitle. Turn the opening, end card, or host identifiers on
or off independently. Select **Smooth camera moves** or **Clean cuts**.
The on-air camera control still overrides the scripted shot selection.

The studio records the graphics into the same video as the stage and
performances. Opening and closing time are reserved around the dialogue,
not stretched over it. Captions and audio use the same shifted rundown.
The cast disclosure identifies AI or live performances in the exported
frames. Mic and imported voice signals can both drive approximate mouth
shapes during a cinematic take without adding a second audio path.
This is not word-perfect lip sync, a photoreal avatar rig, or live remote
guest connectivity. Export needs the studio's normal browser encoders.
The graphics are optional; the original recording path is unchanged
when the package is off.

Verification: `npm run build`, `npx jest --runInBand` and
`npm run qa:browser -- cinematic-pipeline`. With Tesseract installed,
set `UPFRONT_QA_OCR=1` to verify the titles in actual downloaded frames.
That test uses synthetic local tones, checks caption offsets and
pre-roll/post-roll silence, and does not use a real person's voice.
