#!/usr/bin/env python3
"""Exact 1024px mask comparison; no segmentation, resizing or morphology.

Reusable with runpy.run_path(path). Public helpers: load_mask, mask_metrics,
rgb_metrics, compare, both_gate, write_artifacts. Regions JSON is an object
mapping names to [left, top, right, bottom] integer, half-open pixel boxes.
White (255) is foreground. Empty/empty masks have IoU 1 but cannot pass a
whole-person gate. RGB errors are advisory, over every pixel, ignoring alpha.
DPR 1 is a caller capture requirement, not inferable from PNG pixel dimensions.
CLI success means artifacts written, NOT that either concept or BOTH passed.
"""
import argparse
import json
from pathlib import Path
import shutil

from PIL import Image, ImageChops, ImageStat

SIZE = (1024, 1024)
IOU_THRESHOLD = 0.90


def validate_image(image, label="image"):
    if image.size != SIZE:
        raise ValueError(f"{label}: expected exact 1024x1024 pixels, got {image.size}")


def validate_mask(image, label="mask"):
    """Validate original values before converting; never threshold inputs."""
    validate_image(image, label)
    if image.mode not in ("1", "L", "RGB", "RGBA"):
        raise ValueError(f"{label}: binary mask must use mode 1, L, RGB or RGBA")
    colors = image.getcolors(maxcolors=3)
    if colors is None:
        raise ValueError(f"{label}: mask contains nonbinary values")
    allowed = {"1": {0, 255}, "L": {0, 255},
               "RGB": {(0, 0, 0), (255, 255, 255)},
               "RGBA": {(0, 0, 0, 255), (255, 255, 255, 255)}}
    if any(value not in allowed[image.mode] for _, value in colors):
        raise ValueError(f"{label}: mask must contain only opaque black/white (0/255)")
    return image.convert("L")


def load_png(path):
    with Image.open(path) as image:
        if image.format != "PNG":
            raise ValueError(f"{path}: expected PNG")
        validate_image(image, str(path))
        image.load()
        return image.copy()


def load_mask(path):
    return validate_mask(load_png(path), str(path))


def validate_regions(regions):
    if not isinstance(regions, dict):
        raise ValueError("regions must be an object of name: [left, top, right, bottom]")
    for name, box in regions.items():
        if (not isinstance(name, str) or not name or not isinstance(box, (list, tuple))
                or len(box) != 4 or any(type(v) is not int for v in box)):
            raise ValueError(f"invalid region: {name!r}")
        left, top, right, bottom = box
        if not (0 <= left < right <= 1024 and 0 <= top < bottom <= 1024):
            raise ValueError(f"region {name!r} must be nonempty and within 1024x1024")
    return regions


def _counts(reference, actual):
    ref_count = reference.histogram()[255]
    act_count = actual.histogram()[255]
    intersection = ImageChops.darker(reference, actual).histogram()[255]
    union = ref_count + act_count - intersection
    missing = ref_count - intersection
    extra = act_count - intersection
    return {"reference_pixels": ref_count, "actual_pixels": act_count,
            "intersection_pixels": intersection, "union_pixels": union,
            "iou": intersection / union if union else 1.0,
            "xor_pixels": missing + extra, "missing_pixels": missing,
            "extra_pixels": extra,
            "xor_ratio": (missing + extra) / (reference.width * reference.height)}


def mask_metrics(reference, actual, regions=None):
    reference = validate_mask(reference, "reference mask")
    actual = validate_mask(actual, "actual mask")
    regions = validate_regions({} if regions is None else regions)
    return {"whole": _counts(reference, actual),
            "regions": {name: {"box": list(box),
                                 **_counts(reference.crop(box), actual.crop(box))}
                        for name, box in regions.items()}}


def rgb_metrics(reference, actual):
    validate_image(reference, "reference")
    validate_image(actual, "actual")
    delta = ImageChops.difference(reference.convert("RGB"), actual.convert("RGB"))
    means = ImageStat.Stat(delta).mean
    # Pixel delta means any nonzero RGB channel, not channel count or a tolerance.
    channels = delta.split()
    maximum = ImageChops.lighter(ImageChops.lighter(channels[0], channels[1]), channels[2])
    pixels = SIZE[0] * SIZE[1]
    changed = pixels - maximum.histogram()[0]
    return {"advisory": True, "rgb_mae": sum(means) / 3,
            "rgb_mae_normalized": sum(means) / (3 * 255),
            "rgb_mae_per_channel": means, "pixel_delta_count": changed,
            "pixel_delta_ratio": changed / pixels,
            "pixel_delta_definition": "any RGB channel differs; alpha ignored"}


def both_gate(flow, boxing):
    """Require two compare() scores; RGB and region values do not set the gate.

    This is only the BOTH silhouette gate, never anatomical/penetration approval.
    The caller supplies the correct labeled states; images cannot prove pose identity.
    """
    passes = {"flow": flow["silhouette_gate"]["pass"],
              "boxing": boxing["silhouette_gate"]["pass"]}
    return {"threshold": IOU_THRESHOLD, "states": passes,
            "pass": all(passes.values()), "scope": "silhouette_only"}


def compare(reference, actual, reference_mask, actual_mask, regions=None):
    masks = mask_metrics(reference_mask, actual_mask, regions)
    whole = masks["whole"]
    passed = (whole["reference_pixels"] > 0 and whole["actual_pixels"] > 0
              and whole["iou"] >= IOU_THRESHOLD)
    residuals = []
    if not passed:
        residuals.append("Whole silhouette fails nonempty IoU >= 0.90 requirement.")
    if whole["xor_pixels"]:
        residuals.append(f"Silhouette residual: {whole['missing_pixels']} missing, "
                         f"{whole['extra_pixels']} extra pixels.")
    return {"schema": "ghosts-silhouette-metrics/v1",
            "parity": {"reference_size": list(reference.size),
                       "actual_size": list(actual.size), "mask_size": list(SIZE),
                       "exact_dimensions": True, "resized": False,
                       "mask_values": [0, 255], "mask_processing": "none",
                       "dpr_required": 1, "dpr_verified": False,
                       "camera_pose_segmentation": "caller supplied; not verified"},
            "silhouette": masks,
            "silhouette_gate": {"threshold": IOU_THRESHOLD, "pass": passed,
                                "scope": "single_state_silhouette_only"},
            "both_gate": {"pass": None, "required_states": ["flow", "boxing"],
                          "status": "not_evaluated; call both_gate(flow_score, boxing_score)"},
            "rgb": rgb_metrics(reference, actual), "residuals": residuals,
            "limitations": ["Region boxes are caller-supplied crops, not anatomical segmentation.",
                            "Limb/torso penetration is not determined by silhouette IoU.",
                            "One CLI invocation cannot establish the BOTH-state gate."]}


def write_artifacts(reference_path, actual_path, reference_mask_path,
                    actual_mask_path, out_dir, regions=None):
    reference = load_png(reference_path)
    actual = load_png(actual_path)
    ref_mask = load_mask(reference_mask_path)
    act_mask = load_mask(actual_mask_path)
    score = compare(reference, actual, ref_mask, act_mask, regions)
    out = Path(out_dir)
    copies = [(reference_path, out / "reference.png"), (actual_path, out / "real.png"),
              (reference_mask_path, out / "reference-mask.png"),
              (actual_mask_path, out / "actual-mask.png")]
    # Reject aliasing any input before writing artifacts, including cross-file aliases.
    inputs = {Path(source).resolve() for source, _ in copies}
    outputs = [dest for _, dest in copies] + [out / name for name in
                                              ("diff.png", "composite.png", "score.json")]
    if any(dest.resolve() in inputs for dest in outputs):
        raise ValueError("output artifacts must not overwrite input files")
    out.mkdir(parents=True, exist_ok=True)
    for source, destination in copies:
        shutil.copyfile(source, destination)
    missing = ImageChops.subtract(ref_mask, act_mask)
    extra = ImageChops.subtract(act_mask, ref_mask)
    diff = Image.merge("RGB", (missing, Image.new("L", SIZE), extra))
    diff.save(out / "diff.png")
    Image.blend(reference.convert("RGB"), actual.convert("RGB"), 0.5).save(out / "composite.png")
    score["artifacts"] = {"diff": "diff.png", "composite": "composite.png",
                          "reference": "reference.png", "actual": "real.png",
                          "reference_mask": "reference-mask.png", "actual_mask": "actual-mask.png"}
    score["visualization"] = {"diff": "black=agreement; red=missing; blue=extra",
                              "composite": "50/50 original reference and actual RGB overlay"}
    (out / "score.json").write_text(json.dumps(score, indent=2, allow_nan=False) + "\n")
    return score


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--reference", required=True, help="original 1024x1024 PNG; bytecopied")
    parser.add_argument("--actual", required=True, help="actual 1024x1024 render PNG")
    parser.add_argument("--reference-mask", required=True, help="binary 0/255 PNG, white foreground")
    parser.add_argument("--actual-mask", required=True, help="binary 0/255 PNG, white foreground")
    parser.add_argument("--regions", help="optional JSON object of named half-open pixel boxes")
    parser.add_argument("--out", required=True, help="artifact output directory")
    args = parser.parse_args(argv)
    try:
        regions = json.loads(Path(args.regions).read_text()) if args.regions else {}
        score = write_artifacts(args.reference, args.actual, args.reference_mask,
                                args.actual_mask, args.out, regions)
    except (OSError, ValueError) as error:
        parser.error(str(error))
    print(json.dumps({"iou": score["silhouette"]["whole"]["iou"],
                      "single_state_pass": score["silhouette_gate"]["pass"],
                      "both_pass": None}))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
