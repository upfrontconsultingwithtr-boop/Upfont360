# Recording handoff

Once a take ends, the Studio and Live Avatar Booth show that the browser is
finishing the file. Preview and download are not offered before the recorder
returns a nonempty take. Stop cannot be submitted twice during this handoff.

The recorder requests pending data before stopping. It keeps its output
tracks through the browser’s final data event, while releasing the physical
microphone when Stop is requested. Data chunks belong to one recorder and
late callbacks cannot contaminate a later take. If finishing times out,
the studio releases the session, clearly says there was no file, and lets
the person record again. Existing take metadata and local storage behavior
are unchanged. This is not background capture or automatic saving.

When downloading, the Studio confirms that the download was sent to the
browser; it does not claim the file reached another device. If preparing the
download fails, the take remains available to preview or try again. Nothing
is uploaded or published.

Verification:
```sh
npm run build
npx jest --runInBand --coverage=false
npm run qa:setup-browser
npm run qa:browser -- record-finish studio-preflight production-rooms
```

The recording handoff browser check delays a real MediaRecorder stop callback and
checks the Finishing state, locked actions, actual file and decoded audio
and video. No external requests. This does not establish physical-device
recording, final 3D avatar quality, or universal encoder stability.
