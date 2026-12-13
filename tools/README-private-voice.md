# Free private voice workflow

The hosted studio cannot safely hold voice-clone secrets or private reference
recordings. The free workflow is therefore split into two parts:

1. Render the selected Tiff and Reco reference samples locally with XTTS.
2. Import the generated WAV folder into the episode pilot. The browser uses
   object URLs only; the samples and rendered pack are never uploaded.

From the repository root:

```bash
python -m venv .voice-venv
.voice-venv/bin/pip install TTS
.voice-venv/bin/python tools/render-private-voice-pack.py \
  --backend xtts \
  --tiff-ref /private/path/Tiff.wav \
  --reco-ref /private/path/Reco.wav \
  --out private-voice-packs/episode-pilot
```

The first XTTS run downloads its open-source model into the local model cache.
That cache, the references, and `private-voice-packs/` are ignored by git.
The script writes one WAV per turn (`episode-pilot-01.wav`, etc.) plus a
`voice-pack.json` manifest. In the studio, open
`?scene=episode-pilot`, choose **IMPORT LOCAL**, and select that folder (or the
WAV files). The header will show `LOCAL CLONE` when every turn has audio.

For a zero-download flow test, Piper can render generic voices:

```bash
python tools/render-private-voice-pack.py --backend piper \
  --tiff-model /path/to/tiff-model.onnx \
  --reco-model /path/to/reco-model.onnx \
  --out private-voice-packs/episode-pilot
```

Piper verifies the import/record/preview path but is not a likeness clone. The
XTTS backend is the free local path intended for the private Tiff and Reco
voice previews.
