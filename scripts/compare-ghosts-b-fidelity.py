#!/usr/bin/env python3
"""Build advisory FREEFORM B comparison artifacts from existing real captures.

Never captures a page, manufactures a reference, resizes an input, or issues an
artistic/production acceptance verdict. Pillow is the only external dependency.
"""
import argparse
import json
import os
from pathlib import Path
import sys

from PIL import Image, ImageChops, __version__ as pillow_version

CANONICAL = (1440, 1200)
STYLES = ("particles", "shader")
SOURCES = ("xr-flow", "xr-boxing", "camera-flow", "camera-boxing")
THRESHOLD = 255 * 0.05  # A channel must differ by >12.75 (>=13 in 8-bit RGB).


def pixel_metrics(reference, actual):
    """Unmasked raw RGB difference; no registration, normalization or threshold verdict."""
    if reference.size != actual.size:
        raise ValueError("reference/actual dimensions differ; resizing is forbidden")
    diff = ImageChops.difference(reference.convert("RGB"), actual.convert("RGB"))
    channels = diff.split()
    count = diff.width * diff.height
    means = [sum(value * frequency for value, frequency in enumerate(channel.histogram())) / count
             for channel in channels]
    masks = [channel.point(lambda value: 255 if value > THRESHOLD else 0) for channel in channels]
    changed = ImageChops.lighter(ImageChops.lighter(masks[0], masks[1]), masks[2]).histogram()[255]
    percent = changed * 100 / count
    return diff, {
        "raw_rgb_mae_0_255": sum(means) / 3,
        "raw_rgb_channel_mae_0_255": dict(zip(("r", "g", "b"), means)),
        "changed_pixels": changed,
        "total_pixels": count,
        "pixels_changed_percent": percent,
        "changed_definition": "Any RGB channel absolute difference > 255*0.05 (8-bit >=13)",
        "regions": [{"name": "whole_frame_unmasked", "x": 0, "y": 0,
                     "width": diff.width, "height": diff.height,
                     "pixels_changed_percent": percent}],
        "interpretation": "ADVISORY/FREEFORM; 5% is a channel-difference threshold, NOT a passing tolerance",
    }


def relative(path, directory):
    return Path(os.path.relpath(path, directory)).as_posix()


def read_json(path):
    with path.open(encoding="utf-8") as stream:
        return json.load(stream)


def clean_result(path, error_key, require_pass=False):
    result = read_json(path)
    if error_key not in result or result[error_key] != []:
        raise ValueError(f"{path}: missing or nonempty {error_key}; resolve with original capture owner")
    if require_pass and result.get("pass") is not True:
        raise ValueError(f"{path}: original runner did not report pass=true")
    return result


def feature_rows(style):
    # FREEFORM has no exact token/pixel assertions. These are traceable feature
    # records, not invented CSS colors, matched poses or image-classifier results.
    return [
        {"feature": "same body / rig / pose", "design": "Connected unisex athlete silhouette; concept pose is illustrative",
         "actual": "Shared skin on existing recorded-motion rig; see capture result and existing rig proof",
         "tolerance": "FREEFORM; no literal concept-pose assertion", "status": "parent visual/motion review required"},
        {"feature": "faceless cyan appearance", "design": "B Contour cyan faceless athlete",
         "actual": "Cyan discrete dots" if style == "particles" else "Cyan Fresnel/contour surface",
         "tolerance": "FREEFORM; intentional surface-treatment difference, no exact hex token", "status": "visual review required"},
        {"feature": "surface budget / maps / actual draws", "design": "<6000 triangles or a few thousand shared-surface dots; no maps; one body draw per view",
         "actual": "Read measured bodyMetrics and bodyDrawCalls in benchmark_evidence; equipment separate",
         "tolerance": "Recorded implementation/measurement facts, not design-token parity", "status": "see unmodified benchmark values"},
    ]


def generate(repo, benchmark=None, studio_particles=None, studio_shader=None,
             native_particles=None, native_shader=None):
    evidence = repo / "design/ghosts/evidence"
    output = evidence / "round3-b-fidelity"
    # Relative overrides resolve against --repo, not the caller's current directory.
    def input_path(value, default):
        return default if value is None else (value if value.is_absolute() else repo / value)
    benchmark_path = input_path(benchmark, evidence / "round3-b-benchmark/benchmark-result.json")
    studios = {style: input_path(value, evidence / f"round3-b-studio-{style}")
               for style, value in (("particles", studio_particles), ("shader", studio_shader))}
    natives = {style: input_path(value, evidence / f"round3-b-v2-native-{style}")
               for style, value in (("particles", native_particles), ("shader", native_shader))}
    required = [benchmark_path, output / "reference/flow.png", output / "reference/boxing.png"]
    for style in STYLES:
        studio = studios[style]
        required.extend((studio / "media-manifest.json", studio / "capture-result.json"))
        for source in SOURCES:
            case = natives[style] / source
            required.extend((case / "advancing.png", case / f"{source.split('-')[0]}-result.json"))
    missing = [str(path) for path in required if not path.is_file()]
    if missing:
        raise ValueError("Missing required actual inputs (no references or captures will be synthesized):\n" + "\n".join(missing))

    benchmark = read_json(benchmark_path)
    if benchmark.get("pass") is not True or any(case.get("errors") != [] for case in benchmark["cases"]):
        raise ValueError("Original benchmark must report pass=true and empty case errors")
    states = []
    for style in STYLES:
        studio = studios[style]
        manifest = read_json(studio / "media-manifest.json")
        capture = clean_result(studio / "capture-result.json", "pageErrors")
        mode = capture["source"].split("-")[-1]
        if mode not in ("flow", "boxing") or capture["style"] != style:
            raise ValueError(f"{studio}: source/style metadata mismatch")
        for view in ("front", "side", "back"):
            image = studio / manifest[view]
            if not any(still.get("file") == manifest[view] and still.get("view") == view
                       and still.get("description", {}).get("error") is None
                       for still in capture["stills"]):
                raise ValueError(f"{image}: no corresponding error-free actual still record")
            states.append((f"studio-{style}-{view}", style, mode, image, studio / "capture-result.json"))
        for source in SOURCES:
            case = natives[style] / source
            result_path = case / f"{source.split('-')[0]}-result.json"
            result = clean_result(result_path, "errors", require_pass=True)
            if result.get("source") != source.split("-")[0] or result.get("gameplayMode") != source.split("-")[1]:
                raise ValueError(f"{result_path}: source/mode metadata mismatch")
            states.append((f"game-{style}-{source}", style, source.split("-")[1], case / "advancing.png", result_path))

    # Preflight ALL images before producing any output. No crops, body alignment,
    # reposing, resampling, background masks or substituted screenshots are used.
    for path in {state[3] for state in states} | {output / "reference/flow.png", output / "reference/boxing.png"}:
        with Image.open(path) as image:
            if image.format != "PNG" or image.size != CANONICAL:
                raise ValueError(f"{path}: expected canonical PNG {CANONICAL}, got {image.format} {image.size}; recapture, do not resize")
            image.load()

    report = {
        "tier": "FREEFORM", "artifact_set": "COMPLETE", "fidelity_verdict": "NOT_ISSUED",
        "human_treatment_choice": "PENDING", "human_production_approval": "PENDING",
        "evidence_currency": "Parent must provide refreshed particle captures/benchmark after the observed washout correction; pre-correction evidence is historical. This generator cannot infer renderer revision/freshness from PNG pixels.",
        "canonical_png_size": list(CANONICAL), "pillow_version": pillow_version,
        "same_host_protocol": "Parent must capture references and actuals on same Spark at DPR1; PNG bytes alone do not prove host/error-free rendering",
        "reference_meaning": "Canonical renders of approved generated 1024-square B concept art; not literal tracked poses or pixel goldens",
        "design_truth": {"revision": 2, "approved": "2026-12-04 20:42 ET via C4 human relay",
                         "files": [relative(repo / f"design/ghosts/concepts/round3/b-contour-{mode}.png", output)
                                   for mode in ("flow", "boxing")]},
        "metric_policy": "ADVISORY/FREEFORM; no token/pixel pass threshold, no image registration or masking",
        "benchmark_source": relative(benchmark_path, output),
        "benchmark_settings": benchmark["settings"], "benchmark_limitations": benchmark.get("limitations", []),
        "benchmark_evidence": [{"source": case["source"], "results": [
            {key: result[key] for key in ("style", "frameCount", "bodyMetrics", "bodyDrawCalls", "equipmentDrawCalls")}
            for result in case["results"]]} for case in benchmark["cases"]],
        "residual_deltas": [
            {"class": "below-tier", "description": "Raised-arm shoulder/torso blends can look angular; parent movie inspection remains required"},
            {"class": "readability-follow-up", "status": "ACTUAL_CONTRAST_CHECKED_HUMAN_CHOICE_PENDING",
             "description": "Old decoded native movies exposed cyan-dot washout over bright water. Renderer6349fcd uses28/w sizing clamped2.5–5.25px, bright cyan-white centers/darkcyan edges and1.25alpha gain in the same draw/surface. Fresh build596 passes8nativecases162checks,8x240 benchmarkframes and2actualturntables; parent inspected decoded native fast-swing frames before/after and observed improved separation. Distant/webcam dots remain softer than darkstudio, especially thumbnail views; inspect full-size clips. This is comparison evidence, not physicalQuest performance or final human model/treatment approval. Old evidence stays historical; no still-image metric proves readability."},
            {"class": "below-tier", "description": "No fine finger/face detail compared with generated concept art; faceless treatment intentional"},
            {"class": "below-tier", "description": "Torso/feet and unrecorded stance remain cosmetic inference, not measured full-body tracking"},
            {"class": "intentional-design-difference", "description": "Dots versus solid shader, pose, camera, background and generated material differ; full-frame metrics include all these differences"},
        ],
        "states": [],
    }
    for name, style, mode, actual_path, result_path in states:
        directory = output / "states" / name
        directory.mkdir(parents=True, exist_ok=True)
        reference_path = output / "reference" / f"{mode}.png"
        with Image.open(reference_path) as source, Image.open(actual_path) as actual:
            reference_rgb, actual_rgb = source.convert("RGB"), actual.convert("RGB")
            diff, metrics = pixel_metrics(reference_rgb, actual_rgb)
            diff.save(directory / "absdiff.png")
            composite = Image.new("RGB", (CANONICAL[0] * 3, CANONICAL[1]))
            for index, image in enumerate((reference_rgb, actual_rgb, diff)):
                composite.paste(image, (index * CANONICAL[0], 0))
            composite.save(directory / "reference-actual-diff.png")
        state = {"state": name, "tier": "FREEFORM", "fidelity_verdict": "NOT_ISSUED",
                 "reference": relative(reference_path, output), "actual": relative(actual_path, output),
                 "capture_result": relative(result_path, output),
                 "absdiff": relative(directory / "absdiff.png", output),
                 "side_by_side": relative(directory / "reference-actual-diff.png", output),
                 "metrics": metrics, "feature_parity": feature_rows(style),
                 "residual_deltas": report["residual_deltas"]}
        # Each per-state metrics file carries links relative to its own directory.
        per_state = dict(state)
        for key in ("reference", "actual", "capture_result", "absdiff", "side_by_side"):
            per_state[key] = relative(output / state[key], directory)
        (directory / "metrics.json").write_text(json.dumps(per_state, indent=2) + "\n", encoding="utf-8")
        report["states"].append(state)
    (output / "metrics.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(f"Generated {len(states)} advisory FREEFORM artifact sets: {output / 'metrics.json'}")
    print("No fidelity/production verdict issued. Human choices remain PENDING.")


def self_test():
    reference = Image.new("RGB", (2, 1), (0, 0, 0))
    actual = reference.copy()
    actual.putpixel((0, 0), (12, 0, 0))
    actual.putpixel((1, 0), (13, 0, 0))
    _, metrics = pixel_metrics(reference, actual)
    assert metrics["changed_pixels"] == 1 and metrics["pixels_changed_percent"] == 50
    assert abs(metrics["raw_rgb_mae_0_255"] - 25 / 6) < 1e-12
    _, identical = pixel_metrics(reference, reference)
    assert identical["raw_rgb_mae_0_255"] == 0 and identical["changed_pixels"] == 0
    try:
        pixel_metrics(reference, Image.new("RGB", (1, 1)))
    except ValueError:
        pass
    else:
        raise AssertionError("dimension mismatch must fail, never resize")
    print("PASS: in-memory metric mechanics only; no actual-product/fidelity evidence generated")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo", type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument("--benchmark", type=Path, help="benchmark JSON; relative to --repo or absolute")
    parser.add_argument("--studio-particles", type=Path, help="particle studio directory; relative to --repo or absolute")
    parser.add_argument("--studio-shader", type=Path, help="shader studio directory; relative to --repo or absolute")
    parser.add_argument("--native-particles", type=Path, help="particle native-case directory; relative to --repo or absolute")
    parser.add_argument("--native-shader", type=Path, help="shader native-case directory; relative to --repo or absolute")
    parser.add_argument("--self-test", action="store_true", help="in-memory metric math only; writes nothing")
    args = parser.parse_args()
    try:
        self_test() if args.self_test else generate(args.repo.resolve(), args.benchmark,
            args.studio_particles, args.studio_shader, args.native_particles, args.native_shader)
    except (OSError, ValueError, KeyError, TypeError) as error:
        print(f"INCOMPLETE/INVALID artifact generation: {error}", file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main())
