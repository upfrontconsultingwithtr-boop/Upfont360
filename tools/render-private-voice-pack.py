#!/usr/bin/env python3
"""Render a private Upfront 360 voice pack without a paid voice service.

The default backend is local OpenVoice V2, an MIT-licensed voice-color
converter. It uses the supplied reference WAVs on this machine only; it never
uploads them. XTTS is retained as an optional backend, while Piper is a
zero-download generic fallback for testing the complete episode flow.

Example (local clone):
  python tools/render-private-voice-pack.py --backend openvoice-v2 \
    --tiff-ref /private/Tiff.wav --reco-ref /private/Reco.wav \
    --out private-voice-packs/episode-pilot

Install the free OpenVoice backend in a private virtual environment:
  python -m venv .voice-venv
  .voice-venv/bin/pip install torch torchaudio
  .voice-venv/bin/pip install -e /private/OpenVoice --no-deps

Download the MIT-licensed OpenVoiceV2 converter checkpoint into
`/private/openvoice-v2/converter`, then pass that directory with
`--converter-dir`.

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
import tempfile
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


def render_openvoice_pack(
    dialogue: list[dict[str, str]],
    output_dir: Path,
    tiff_ref: Path,
    reco_ref: Path,
    tiff_model: Path,
    reco_model: Path,
    converter_dir: Path,
) -> list[dict[str, str]]:
    """Generate Piper base speech and privately convert its tone color."""
    try:
        from openvoice.api import ToneColorConverter  # type: ignore
    except ImportError:
        fail("OpenVoice is not installed. Install it in the private venv first.")
    if not tiff_ref.exists() or not reco_ref.exists():
        fail("OpenVoice requires existing --tiff-ref and --reco-ref files")
    config = converter_dir / "config.json"
    checkpoint = converter_dir / "checkpoint.pth"
    if not config.exists() or not checkpoint.exists():
        fail("OpenVoice converter-dir must contain config.json and checkpoint.pth")

    converter = ToneColorConverter(str(config), device=os.environ.get("UPFRONT_TTS_DEVICE", "cpu"))
    converter.load_ckpt(str(checkpoint))
    targets = {
        "tiff": converter.extract_se(str(tiff_ref)),
        "reco": converter.extract_se(str(reco_ref)),
    }
    entries: list[dict[str, str]] = []
    for index, line in enumerate(dialogue, start=1):
        speaker = line["speaker"]
        output = output_dir / f"episode-pilot-{index:02d}.wav"
        with tempfile.TemporaryDirectory() as temp_dir:
            base = Path(temp_dir) / "base.wav"
            model = tiff_model if speaker == "tiff" else reco_model
            run_piper(line["text"], base, model)
            source_se = converter.extract_se(str(base))
            converter.convert(
                str(base), source_se, targets[speaker], output_path=str(output), message="Upfront360"
            )
        entries.append({"id": f"episode-pilot-{index}", "speaker": speaker, "file": output.name})
        print(f"rendered {output.name}")
    return entries


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--backend", choices=("openvoice-v2", "xtts", "piper"), default="openvoice-v2")
    parser.add_argument("--dialogue", type=Path, default=DEFAULT_DIALOGUE)
    parser.add_argument("--out", type=Path, default=ROOT / "private-voice-packs" / "episode-pilot")
    parser.add_argument("--tiff-ref", type=Path)
    parser.add_argument("--reco-ref", type=Path)
    parser.add_argument("--tiff-model", type=Path, help="Piper model for the zero-download fallback")
    parser.add_argument("--reco-model", type=Path, help="Piper model for the zero-download fallback")
    parser.add_argument("--xtts-model", default="tts_models/multilingual/multi-dataset/xtts_v2")
    parser.add_argument(
        "--converter-dir",
        type=Path,
        default=Path(os.environ.get("OPENVOICE_V2_CONVERTER", "/tmp/openvoice-v2/converter")),
        help="OpenVoiceV2 directory containing config.json and checkpoint.pth",
    )
    args = parser.parse_args()

    dialogue = json.loads(args.dialogue.read_text(encoding="utf-8"))
    if not isinstance(dialogue, list) or not dialogue:
        fail("dialogue JSON must be a non-empty array")
    if args.backend in ("openvoice-v2", "xtts") and (not args.tiff_ref or not args.reco_ref):
        fail(f"{args.backend} requires --tiff-ref and --reco-ref; samples remain local")
    if args.backend in ("openvoice-v2", "piper") and (not args.tiff_model or not args.reco_model):
        fail("Piper requires --tiff-model and --reco-model")

    args.out.mkdir(parents=True, exist_ok=True)
    if args.backend == "openvoice-v2":
        entries = render_openvoice_pack(
            dialogue, args.out, args.tiff_ref, args.reco_ref,
            args.tiff_model, args.reco_model, args.converter_dir,
        )
    else:
        entries = []
        for index, line in enumerate(dialogue, start=1):
            speaker = line["speaker"]
            output = args.out / f"episode-pilot-{index:02d}.wav"
            reference = args.tiff_ref if speaker == "tiff" else args.reco_ref
            model = args.tiff_model if speaker == "tiff" else args.reco_model
            if args.backend == "xtts":
                run_xtts(line["text"], output, reference, args.xtts_model)
            else:
                run_piper(line["text"], output, model)
            entries.append({"id": f"episode-pilot-{index}", "speaker": speaker, "file": output.name})
            print(f"rendered {output.name}")

    metadata = {
        "format": "upfront-360-private-voice-pack",
        "version": 1,
        "provider": "openvoice-v2-local" if args.backend == "openvoice-v2" else "local-clone" if args.backend == "xtts" else "local-fallback",
        "license": "MIT" if args.backend == "openvoice-v2" else None,
        "episode": "upfront-360-ai-episode-pilot",
        "entries": entries,
        "private": True,
        "referenceFilesEmbedded": False,
    }
    (args.out / "voice-pack.json").write_text(json.dumps(metadata, indent=2) + "\n", encoding="utf-8")
    print(f"wrote {args.out / 'voice-pack.json'}")


if __name__ == "__main__":
    main()
