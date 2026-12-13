#!/usr/bin/env python3
"""Render a private Upfront 360 voice pack without a paid voice service.

The default/production-quality backend is local XTTS. It uses the supplied
reference WAVs on this machine only; it never uploads them. The Piper backend
is a zero-download fallback for testing the complete episode flow, but it is a
generic voice and is labelled as such in the output metadata.

Example (local clone):
  python tools/render-private-voice-pack.py --backend xtts \
    --tiff-ref /private/Tiff.wav --reco-ref /private/Reco.wav \
    --out private-voice-packs/episode-pilot

Install the optional free local backend in a private virtual environment:
  python -m venv .voice-venv
  .voice-venv/bin/pip install TTS

The generated folder is ignored by git. Only the WAV filenames need to be
imported into the studio; reference recordings and model caches stay local.
"""

from __future__ import annotations

import argparse
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
DEFAULT_DIALOGUE = Path(__file__).with_name("episode-pilot-dialogue.json")


def fail(message: str) -> "NoReturn":
    raise SystemExit(f"voice-pack: {message}")


def run_piper(text: str, output: Path, model: Path) -> None:
    executable = shutil.which("piper") or "/tmp/showtts/bin/piper"
    if not Path(executable).exists() and not shutil.which("piper"):
        fail("Piper is not installed. Install it or use --backend xtts.")
    output.parent.mkdir(parents=True, exist_ok=True)
    env = os.environ.copy()
    # The preloaded free Piper runtime used in this workspace is a relocatable
    # venv; make its package visible when its wrapper is selected explicitly.
    if str(executable).startswith("/tmp/showtts/"):
        env["PYTHONPATH"] = "/tmp/showtts" + os.pathsep + env.get("PYTHONPATH", "")
    subprocess.run(
        [executable, "--model", str(model), "--output_file", str(output)],
        input=text.encode("utf-8"),
        env=env,
        check=True,
    )


def run_xtts(text: str, output: Path, reference: Path, model_name: str) -> None:
    try:
        from TTS.api import TTS  # type: ignore
    except ImportError as exc:
        fail(
            "XTTS is not installed. Create a private venv and run "
            "'.voice-venv/bin/pip install TTS', then retry."
        )
    if not reference.exists():
        fail(f"reference file does not exist: {reference}")
    device = os.environ.get("UPFRONT_TTS_DEVICE", "cpu")
    tts = TTS(model_name=model_name, progress_bar=False).to(device)
    output.parent.mkdir(parents=True, exist_ok=True)
    tts.tts_to_file(
        text=text,
        speaker_wav=str(reference),
        language="en",
        file_path=str(output),
    )


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--backend", choices=("xtts", "piper"), default="xtts")
    parser.add_argument("--dialogue", type=Path, default=DEFAULT_DIALOGUE)
    parser.add_argument("--out", type=Path, default=ROOT / "private-voice-packs" / "episode-pilot")
    parser.add_argument("--tiff-ref", type=Path)
    parser.add_argument("--reco-ref", type=Path)
    parser.add_argument("--tiff-model", type=Path, help="Piper model for the zero-download fallback")
    parser.add_argument("--reco-model", type=Path, help="Piper model for the zero-download fallback")
    parser.add_argument("--xtts-model", default="tts_models/multilingual/multi-dataset/xtts_v2")
    args = parser.parse_args()

    dialogue = json.loads(args.dialogue.read_text(encoding="utf-8"))
    if not isinstance(dialogue, list) or not dialogue:
        fail("dialogue JSON must be a non-empty array")
    if args.backend == "xtts" and (not args.tiff_ref or not args.reco_ref):
        fail("XTTS requires --tiff-ref and --reco-ref; samples remain local")
    if args.backend == "piper" and (not args.tiff_model or not args.reco_model):
        fail("Piper requires --tiff-model and --reco-model")

    args.out.mkdir(parents=True, exist_ok=True)
    entries = []
    for index, line in enumerate(dialogue, start=1):
        speaker = line["speaker"]
        text = line["text"]
        output = args.out / f"episode-pilot-{index:02d}.wav"
        reference = args.tiff_ref if speaker == "tiff" else args.reco_ref
        model = args.tiff_model if speaker == "tiff" else args.reco_model
        if args.backend == "xtts":
            run_xtts(text, output, reference, args.xtts_model)
        else:
            run_piper(text, output, model)
        entries.append({"id": f"episode-pilot-{index}", "speaker": speaker, "file": output.name})
        print(f"rendered {output.name}")

    metadata = {
        "format": "upfront-360-private-voice-pack",
        "version": 1,
        "provider": "local-clone" if args.backend == "xtts" else "local-fallback",
        "episode": "upfront-360-ai-episode-pilot",
        "entries": entries,
        "private": True,
        "referenceFilesEmbedded": False,
    }
    (args.out / "voice-pack.json").write_text(json.dumps(metadata, indent=2) + "\n", encoding="utf-8")
    print(f"wrote {args.out / 'voice-pack.json'}")


if __name__ == "__main__":
    main()
