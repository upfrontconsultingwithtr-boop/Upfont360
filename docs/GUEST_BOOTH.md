# Upfront 360 · Guest Booth and guest clips

From the Guest list in any production room, confirm the guest agreed to be
recorded. Open **Guest booth** next to their name. Record on this device
(up to two minutes) or open an MP4/WebM/MOV that the guest already sent
(up to 200 MB). Preview with sound. Before keeping it, confirm that the
guest agreed to the use of this specific clip in an episode. The clip then
opens directly in the Edit Bay. Trim it, reorder it as part of a rough cut,
or remove it from the browser.

Guests and clips are browser-local; there is no invite delivery, remote
guest call, public publishing, or guest avatar generation. Changing a
guest to **Do not record** or removing their roster entry stops new capture
and blocks their tagged clips from preview and export in the studio.
Already downloaded copies are not recalled. Removing a clip is a separate
confirmed action; download only when permitted.

To test, run the regular build and `npm run qa:browser -- guest-booth`.
The harness uses a simulated camera, synthetic tone and synthetic video;
no real guest media is used.
