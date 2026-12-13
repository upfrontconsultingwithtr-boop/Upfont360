# Upfront 360 review: Take Library, Edit Bay and cast modes

**Take Library.** Select Keep on a recorded take or use Import local video.
The browser stores the original locally, along with its name, time, cut
points and (when available) the written caption track. Preview between
in/out points. Export trimmed video makes a separate copy. Original
downloads stay byte-for-byte unchanged. For a full scripted take with
captions, the trim sidecar rebases overlapping cues to the cut's start.

**Episode cast.** In the Episode Pilot, choose all AI, either live host
with the other host's local voice files, or both live on one shared
microphone. Speak during the assigned, pre-planned turn; this version
doesn't respond extemporaneously or detect who is speaking. The mic
is only requested when Record is pressed in a live cast, goes into
the take only during scripted live windows, and is released afterwards.
No generated partner is activated without imported voice audio for the
AI lines. Voice files may stay in this browser after import and only
restore when all speakers, lines and order match the exact script.
Use Forget local voices to remove the browser copy.

**Set and cameras.** Directed shots now affect the approved art on the
recording canvas. Optional captions get drawn onto that canvas and are
therefore in the downloaded image. In a live cast, explicitly turn on
the shared or individual camera. The local camera feed is the real
picture, not an animated likeness or Snapchat effect. Turn the cameras
off any time; opening the editor or library also stops them.

The Take Library and storage are device/profile-specific and not encrypted
by the app. Download originals and backups before clearing site data.
Trim export needs browser video/audio codecs; original files can still
be downloaded on browsers that cannot trim. There is no remote participant
connection, advanced multitrack assembly, content publishing, or automatic
avatar generation here. This is a review branch only.

**Rough cut.** Add any selected range from the Take Library to a rough
cut. Reorder or remove segments, and export the assembled show as one
video. A rough cut can include two to eight clips, up to three minutes,
and uses hard cuts at 960×540. If your source takes have written captions,
the combined SRT follows the new clip order. The edit order is local to
this browser and does not modify the source media.

**Browser QA.** With Node, FFmpeg and FFprobe installed, run
`npm ci`, `npx playwright-core install chromium`, `npm run build` and
`npm run qa:browser`. The harness starts a loopback server, generates its
own synthetic color/video and tone/audio fixtures, and checks the edit
bay, cast mix, broadcast canvas and local voice storage. No personal data
is needed. Set `UPFRONT_QA_OCR=1` with Tesseract installed to check the
written caption in a video frame. These runs do not replace iPhone/iPad
hardware sign-off.

Live-cast rehearsals and recordings leave a three-second presenter lead-in.
Use **On-air camera** to direct a shot manually during rehearsal or
recording, or set it back to **Follow rundown**. Within the Episode
Director, each line can have an explicit live duration and a pause before
the next cue. These timing edits do not invalidate otherwise matching AI
voice files.

Keep the recording tab visible. If the browser hides it during a take, the
studio stops and gives you a partial take rather than silently continuing
with unreliable or missing video frames.

If a voice pack was imported before the studio tracked exact dialogue
matches, re-import the local files once. Older audio is never assigned
automatically to an unverified script. No upload is needed.
