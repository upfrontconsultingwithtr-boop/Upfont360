# Natural host motion and browser QA
The studio's browser-local 2D rig gives each host a separate blink
rhythm, a little breathing and posture shift, listener reactions, and
smoothed mouth motion. For imported dialogue, measured sound opens the
jaw while the timed script suggests a mouth shape. These are bounded
moves on the existing approved artwork. Shared speaking and listening
references guided the posture pass; none of the originals is in the code.
This is not a new likeness, face model,
or word-accurate lip-sync service. The Guest Booth is unaffected.

The **Natural host motion** setting is on in the Live Avatar Booth.
It can be turned off there. For an AI or co-host episode, enable the
cinematic package and use its **Natural host motion** switch; the look
is recorded into video alongside the rest of the graphics, not applied
afterward. Existing recordings and the traditional stage are unchanged.

## Getting browser QA running
A shell wrapper called chromium is not proof a browser exists. If
Playwright's browser download is unavailable, Linux x64 developers can
use the pinned npm-packaged QA runtime:

    npm ci
    npm run qa:setup-browser
    npm run build
    npm run qa:browser -- host-performance production-rooms cinematic-pipeline

The setup needs Node 22.17+, 24, or 26+ and downloads only from the npm
registry into the ignored .qa-runtime directory. It does not alter the
application lockfile or run package install scripts. Alternatively use
an installed Playwright Chromium or set UPFRONT_QA_CHROMIUM to the path of
a verified chromium executable. Only trusted browsers or package folders
should be passed explicitly. Tests use synthetic audio and do not require
access to a user's camera or voice files. Real iPhone and iPad checks
remain a separate release gate.
