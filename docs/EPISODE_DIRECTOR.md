# Episode Director (review)

In the studio, open `?scene=episode-pilot` and choose **Edit episode**.
Write the show, choose Tiff or Reco for each line, select a camera and
mood, and move or remove lines to set the rundown. **Apply to studio**
updates the stage and saves the current draft in this browser. Draft
files can be saved and opened locally to move between computers.

**Export dialogue for voices** downloads only the ordered host names and
lines, in the format used by the existing local voice renderer. Pass that
file as its `--dialogue` input; import the generated WAVs back in the
studio. Replacing the title, camera or mood keeps the loaded audio.
Changing dialogue, speaker or order clears it so the old recording isn't
silently used under a new script. Complete audio is required for one-click
recording. The renderer and privacy requirements are otherwise unchanged.

This first editor covers scripted two-host rehearsal, not guest avatar
creation, live remote direction, or postproduction trimming. It keeps all
script data and voice files in the browser or on the user's machine. Browser
storage is not encrypted by this feature; use a trusted device/profile and
download a draft backup if it matters. The studio's **CLEAR** control removes
the stored private voice pack from that browser; it does not delete draft
files you downloaded.

After a full take completes, **Download captions** saves a separate SRT
file for that take. The captions use the measured dialogue windows and
speaker labels; they're line-level cues, not word-level transcription.
A take stopped early does not offer a full-episode SRT.
