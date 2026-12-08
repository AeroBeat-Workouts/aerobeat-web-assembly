#!/usr/bin/env python3
"""Literal equipment panels after capture: stdin=result JSON, argv[1]=capture directory.
Uses existing Pillow only. No resize/resample/mirror/retouch; labels stay outside sources.
Diffs measure intentional candidate change, NOT scores, tolerances or art acceptance.
"""
import html
import json
from pathlib import Path
import sys
from PIL import Image, ImageChops, ImageDraw, ImageStat

root = Path(sys.argv[1])
manifest = json.load(sys.stdin)
reference_only = manifest.get("referencePrototypesOnly", False)
if reference_only:
    assert manifest["baselineOnly"] and all(row["variant"] == "before" for row in manifest["captures"])
assert manifest["captureComplete"] and len(manifest["captures"]) == manifest["expectedCaptures"]
assert all(row["captured"] for row in manifest["captures"])
if not manifest["baselineOnly"]:
    after_rows = [row for row in manifest["captures"] if row["variant"] == "after"]
    assert manifest["matchedCameraPairs"] == len(after_rows)
    assert all(row["cameraIdenticalToBefore"] for row in after_rows)
panel_dir = root / "panels"
panel_dir.mkdir()  # Refuse prior output rather than overwrite evidence.
rows = []
diffs = []


def load(file):
    with Image.open(root / file) as source:
        if source.format != "PNG":
            raise ValueError(f"Original PNG required: {file}")
        # RGBA conversion represents the original decoded colors; no spatial changes.
        return source.convert("RGBA")


def save_new(image, file):
    with (root / file).open("xb") as stream:
        image.save(stream, format="PNG")


def panel(left_file, right_file, name, left_label, right_label):
    left, right = load(left_file), load(right_file)
    header, gap = 64, 16
    board = Image.new("RGBA", (left.width + gap + right.width,
                               header + max(left.height, right.height)), (24, 26, 30, 255))
    board.paste(left, (0, header))
    right_x = left.width + gap
    board.paste(right, (right_x, header))
    draw = ImageDraw.Draw(board)
    draw.text((8, 8), left_label, fill="white")
    draw.text((right_x + 8, 8), right_label, fill="white")
    # Verify pasted source regions remain literal decoded pixels, including alpha.
    assert board.crop((0, header, left.width, header + left.height)).tobytes() == left.tobytes()
    assert board.crop((right_x, header, right_x + right.width,
                       header + right.height)).tobytes() == right.tobytes()
    file = f"panels/{name}.png"
    save_new(board, file)
    rows.append({"file": file, "left": left_file, "right": right_file,
                 "literalNativePixels": True})
    return file


captures = [row for row in manifest["captures"] if row["captured"]]
for row in captures:
    state_label = "CURRENT remodeled body + selected new reference props" if reference_only else row["variant"]
    label = f"{state_label} {row['mode']} {row['lod']} {row['hand'] or 'both'} {row['view']} {row['region']}"
    reference_label = ("Original B BODY FRONT context ONLY\nNOT new-prop fidelity reference" if reference_only else
                       "Original B FRONT ONLY\nUntouched; not side/contact ground truth")
    panel(row["reference"], row["file"], f"b-{Path(row['file']).stem}",
          reference_label, f"Actual production canvas\n{label}")

if not manifest["baselineOnly"]:
    before = {row["key"]: row for row in captures if row["variant"] == "before"}
    for after in captures:
        if after["variant"] != "after" or after["region"] not in ("hand", "forearm"):
            continue
        baseline = before[after["key"]]
        if not after.get("cameraIdenticalToBefore"):
            raise ValueError(f"Unmatched camera: {after['key']}")
        left, right = load(baseline["file"]).convert("RGB"), load(after["file"]).convert("RGB")
        if left.size != right.size:
            raise ValueError("Cannot diff unequal native-size canvases")
        diff = ImageChops.difference(left, right)
        file = f"panels/diff-{after['key']}.png"
        save_new(diff, file)  # Literal per-channel absolute difference, no amplification.
        differing = sum(pixel != (0, 0, 0) for pixel in diff.getdata())
        paired = panel(baseline["file"], after["file"], f"before-after-{after['key']}",
                       manifest.get("variantLabels", {}).get("before", "Actual BEFORE") + "\nMatched baseline-first camera",
                       manifest.get("variantLabels", {}).get("after", "Actual AFTER") + "\nIntentional candidate change; not art acceptance")
        diffs.append({"key": after["key"], "region": after["region"], "before": baseline["file"], "after": after["file"],
                      "panel": paired, "diff": file, "cameraIdentical": True,
                      "differingPixelFraction": differing / (left.width * left.height),
                      "meanAbsRGB": sum(ImageStat.Stat(diff).mean) / 3,
                      "metricUnits": "mean absolute RGB channel difference, 0..255",
                      "intentionalCandidateChange": True, "scoring": False})

summary = {"referencePanels": len(captures), "panels": rows,
           "forearmDiffs": [row for row in diffs if row["region"] == "forearm"],
           "handDiffs": [row for row in diffs if row["region"] == "hand"],
           "originalErrors": manifest.get("errors", []),
           "baselineOnly": manifest["baselineOnly"], "scoring": False, "artAcceptance": False}
if reference_only:
    summary["referencePrototypesOnly"] = True
with (root / "panels.json").open("x") as stream:
    json.dump(summary, stream, indent=2)
    stream.write("\n")
if reference_only:
    notice = ("CURRENT remodeled body + selected new reference props. One current body input (API variant before), "
              "NOT old002 or a before/after comparison; no after or diff claim. "
              "Untouched Concept B is BODY FRONT context ONLY, NOT new-prop fidelity reference. "
              "Product four-view references remain separate author art-critic evidence. "
              "Side/top/three-quarter and contact are diagnostic, not ground truth. rigLeft=imageLeft. "
              "Native pixels, no resize, resample or mirroring. No art acceptance.")
else:
    notice = ("BEFORE ONLY: no after or diff claim. " if manifest["baselineOnly"] else "")
    notice += ("Original B is FRONT ONLY. Side/top/three-quarter anatomy and equipment contact are inferred, "
               "not ground truth. rigLeft=imageLeft. Native pixels, no resize, resample or mirroring. "
               "Hand/forearm differences are intentional candidate changes, not scores or art acceptance.")
if manifest.get("errors"):
    notice += " ORIGINAL CAPTURE FAILED its error check. Offline panels do not change the raw result: " + json.dumps(manifest["errors"])
with (root / "index.html").open("x") as stream:
    stream.write('<!doctype html><meta charset="utf-8"><title>Equipment diagnostics</title>'
                 '<style>body{background:#181a1e;color:white;font:16px sans-serif}img{max-width:none}</style>'
                 f'<h1>Equipment diagnostics</h1><p>{html.escape(notice)}</p>')
    for row in rows:
        file = html.escape(row["file"], quote=True)
        alt = "Literal current body and body-front context panel" if reference_only else "Literal reference or before/after panel"
        stream.write(f'<section><h2>{file}</h2><a href="{file}">Original panel PNG</a>'
                     f'<div><img src="{file}" alt="{alt}"></div></section>')
print(json.dumps(summary))
