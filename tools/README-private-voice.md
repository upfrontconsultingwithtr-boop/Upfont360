# Free private voice workflow

The hosted studio cannot safely hold voice-clone secrets or private reference
recordings. The free workflow is therefore split into two parts:

1. Render the selected Tiff and Reco reference samples locally with OpenVoice
   V2 (MIT licensed).
2. Import the generated WAV folder into the episode pilot. The browser uses
   object URLs only; the samples and rendered pack are never uploaded.

From the repository root:

```bash
python -m venv .voice-venv
.voice-venv/bin/pip install torch torchaudio
.voice-venv/bin/pip install -e /private/OpenVoice --no-deps
.voice-venv/bin/python tools/render-private-voice-pack.py \
  --backend openvoice-v2 \
  --tiff-ref /private/path/Tiff.wav \
  --reco-ref /private/path/Reco.wav \
  --tiff-model /private/path/lessac.onnx \
  --reco-model /private/path/ryan.onnx \
  --converter-dir /private/openvoice-v2/converter \
  --out private-voice-packs/episode-pilot
```

The OpenVoiceV2 converter checkpoint and any model cache stay local. The
references and `private-voice-packs/` are ignored by git.
The script writes one WAV per turn (`episode-pilot-01.wav`, etc.) plus a
`voice-pack.json` manifest. In the studio, open
`?scene=episode-pilot`, choose **IMPORT LOCAL**, and select that folder (or the
WAV files). The header will show `LOCAL VOICE` when every turn has audio.
With a complete pack, the episode Record button routes those browser-local
voices into the exported WebM and does not request the microphone.

For a zero-download flow test, Piper can render generic voices:

```bash
python tools/render-private-voice-pack.py --backend piper \
  --tiff-model /path/to/tiff-model.onnx \
  --reco-model /path/to/reco-model.onnx \
  --out private-voice-packs/episode-pilot
```

Piper verifies the import/record/preview path but is not a likeness clone.
XTTS remains an optional local experiment, but its CPML model terms are not a
safe default for a commercial production show. OpenVoice V2 is the intended
free local backend here.
