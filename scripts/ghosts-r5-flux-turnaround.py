"""R5 concept-B image-conditioned turnaround. Existing offline FLUX.2 klein 4B."""
import argparse
import json
from pathlib import Path
import time


def main():
    import torch
    from PIL import Image
    from diffusers import Flux2KleinPipeline

    p = argparse.ArgumentParser()
    p.add_argument("flow_reference")
    p.add_argument("boxing_reference")
    p.add_argument("output")
    args = p.parse_args()
    out = Path(args.output)
    out.mkdir(parents=True, exist_ok=False)
    refs = [Image.open(f).convert("RGB") for f in (args.flow_reference, args.boxing_reference)]
    common = (
        "Create a clean 3D character modeling reference of ONE and only one faceless unisex athletic training mannequin. "
        "Match the anatomy and proportions of the same pale grey athletic ghost in the reference images: "
        "defined natural shoulders, chest, narrow waist, pelvis, thighs, calves, separate hands and feet, smooth blank oval head. "
        "One continuous anatomically correct body, not floating disconnected parts. "
        "Neutral A-pose: straight legs, feet parallel hip-width apart, arms straight angled 30 degrees away from torso, "
        "palms facing thighs, hands clear of hips. Opaque matte light grey sculpt for geometry reconstruction; "
        "no transparency, no glow, no cyan lines, no texture pattern, no hair, no face, no clothing, no genitals. "
        "No swords, gloves, props, labels, ground plane or cast shadow. Plain white background. "
        "Full body centered with all head, hands and feet inside frame. Orthographic asset reference, consistent scale. "
    )
    views = [
        ("front", "Exact straight-on FRONT view, the mannequin faces the camera."),
        ("side", "Exact LEFT SIDE profile view of this identical mannequin; keep its A-pose and proportions unchanged."),
        ("back", "Exact straight-on BACK view of this identical mannequin, back of head and shoulders visible."),
        ("three-quarter", "FRONT LEFT THREE-QUARTER view of this identical mannequin, camera at 45 degrees."),
    ]
    manifest = {"model": "FLUX.2-klein-4B", "references": [args.flow_reference, args.boxing_reference], "views": []}
    t0 = time.time()
    pipe = Flux2KleinPipeline.from_pretrained(
        str(Path.home() / "aerobeat-remix/klein-4b"), torch_dtype=torch.bfloat16
    ).to("cuda")
    print(f"STAGE loaded {time.time()-t0:.1f}s", flush=True)
    front = None
    for i, (name, direction) in enumerate(views):
        prompt = common + direction
        image = pipe(image=refs if front is None else front, prompt=prompt,
                     width=1024, height=1024, num_inference_steps=4, guidance_scale=1.0,
                     generator=torch.Generator("cuda").manual_seed(51049 + i)).images[0]
        image.save(out / f"{name}.png")
        if front is None:
            front = image
        manifest["views"].append({"name": name, "seed": 51049+i, "steps": 4, "guidance": 1.0, "prompt": prompt})
        (out / "turnaround.json").write_text(json.dumps(manifest, indent=2) + "\n")
        print(f"STAGE saved {name} {time.time()-t0:.1f}s", flush=True)
    print(f"STAGE done {time.time()-t0:.1f}s; process exits before TRELLIS", flush=True)


if __name__ == "__main__":
    main()
