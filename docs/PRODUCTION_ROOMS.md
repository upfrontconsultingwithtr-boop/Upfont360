# Upfront 360 · production rooms review
This handoff adds working routes to the branded command hub on Nova’s
`review/production-hub-editorial` baseline. It does not deploy anything.

| Route | What it does now |
| --- | --- |
| /production/episodes | Play browser-local AI episodes; import a finished file after confirming permission, or Keep a complete all-AI take in the studio. |
| /production/live-avatar | Read a script while the selected host’s approved on-set artwork moves its mouth in response to your mic. Preview, download, or keep the recorded video. |
| /production/cohost | Pick which host is live, import private audio for the AI lines, and record the timed conversation. Open Take Library for trimming and rough cuts. |
| /production/director | Draft lines, cut shots, mood, pauses, and live line lengths. Save to the stage, choose 12 segment formats, and load two full scripted pilots. |
| /?page=guests | The same local guest list and recording-consent tracker available on each production page. It does not send invitations or connect remote guests. |

The avatar mouth layer is a browser-local heuristic, not word-accurate neural
face animation. AI co-host turns are prerecorded and scripted; no improvisation.
There is no account sync, guest media cloning, auto-publishing, automated news
feed, or shared recording yet. News stays in editorial prep until a producer
records a dated claim and two sources in the local source packet and explicitly
checks their verification. It generates a review draft, which still needs on-air
attribution and editing. The two sample pilots
are written examples, not claims about the hosts’ lives or views.

Run `npm ci`, `npx playwright-core install chromium`, `npm run build`,
`npx jest --runInBand` and `npm run qa:browser` (FFmpeg/FFprobe required).
`npm run qa:browser -- production-rooms` runs the integrated rooms smoke.
These fixtures are synthetic. Physical-device and actual-host sign-off are separate.
