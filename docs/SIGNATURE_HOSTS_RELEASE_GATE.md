# Signature Tiff & Reco hosts: release gate

The owners selected a specific illustrated broadcast reference. This is a likeness requirement, not just a color palette. Keep source photos/clips private; do not include them in public build assets or git history. Use reviewed production artwork rather than distributing the raw references.

## Shared show look

- Same two recognizable adults in live and simulator. Lock each host's face proportions, complexion, hair, brows, smile and accessories before animation. The selected artwork has warm semi-realistic comic shading and defined contours, not generic 3D faces.
- Preserve the teal/champagne newsroom, night skyline, two anchor microphones, glossy desk and Upfront 360° branding. Compare the wide shot and both close-ups with the selected frame; don't stretch a still or use it as a talking-face overlay.
- Treat the artwork, rendered host rigs and a face-tracking engine as separate. Version and share the approved rigs and scene across modes. Do not conflate a proof still with functioning video.

## First end-to-end scene

**Live studio (camera-driven, not automatically public):** explicit preview and camera/mic permissions; calibrate each host; track head motion, blink, brow, smile, jaw and mouth shape on the matching rig; keep host identities stable and show tracking-loss guidance. Start or stop recording explicitly. Streaming/publishing must be a separate authorized action. Do not send raw camera frames off-device by default.

**Recording simulator (private):** use the same rigs, desk and cameras; support a script, rehearsal, timed turns, camera cuts, mic check, per-host takes, retakes and review. Drive the finished performance from actual takes and aligned speech, not random mouth animation. A prerecorded path must not require camera access.

**Release proof:** record one 20–30 second two-host exchange. Include wide and both close-ups, speech followed by the other host visibly listening, a natural reaction, a retake and a finished export. Play the downloaded file independently and confirm two valid tracks, audible mic audio, matching preview and export, no mouth motion on the silent host, and no face drift. Repeat critical checks in desktop Chrome, iPhone Safari and iPad Safari; record which were physical-device tests. Permission denial must give recovery guidance, not look like a dead button.

## Lens choice

The exact Snapchat Lens was not identified by the screenshot. If its identifier and authorized use are established, test Snap Camera Kit in a private comparison without making it a prerequisite for the simulator. Snap Web Camera Kit requires approved access and a Lens ID and group ID: https://developers.snap.com/camera-kit/integrate-sdk/web/web-configuration . Otherwise build the approved look on original layered rigs with an on-device expression tracker, after checking asset/model terms. Do not add a paid dependency without approval.

## Host participation

- Both live: Tiff and Reco each join as themselves, on the same device or separate authenticated devices. An explicit preflight checks both mic inputs, camera consent and monitor playback before recording. Keep independent audio tracks where practical and protect the local take if the remote connection drops.
- Tiff solo + AI Reco, or Reco solo + AI Tiff: require separate, revocable opt-in from the likeness/voice owner; default to off. Clearly label the AI stand-in in the control room and episode metadata. Preview, mute, replace or re-record an AI line before keeping a take. No impersonation of an absent host without the required authorization.
- All combinations use the same approved face rigs, session timeline and export checks. Collaborating live, recording privately and publishing publicly remain separate actions.

## Internal Studio requirement

Treat the studio as the full production workspace, not a launcher for external apps. The owners must be able to build a rundown, direct the show, record, review and edit takes, mix and apply overlays, and export inside the site using the same episode project. A private rehearsal or collaborative session must not publish automatically; going on air is separate. Downloads are for finished media or optional backups, never a required handoff to another editor. Manual Director mode comes after the current core release; it should use the same in-studio workflow with AI optional.

AI-assisted and fully AI-produced episodes follow the same rule. Automation must write back editable scripts, takes, scene and camera cues, captions and other assets into the same episode project. Either owner can pause automation, take over a stage, replace an AI output, and finish in the studio. A generated episode may be ready for internal review and export without invoking an external editor; automated production does not imply public publishing permission.
