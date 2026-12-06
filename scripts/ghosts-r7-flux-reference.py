"""R7 reference-first: one concept-B-conditioned sheet, optionally one correction.
Uses the existing offline Apache-2.0 FLUX.2-klein-4B cache. No modelling.
Launch under the existing ghosts-r5-run-stage.py host-memory watchdog and
systemd 110G/no-swap, CPUs 0-7, one workload, bounded runtime.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import socket
import time

VIEWS = ('front', 'side', 'back', 'three-quarter')
PROMPT = '''Create ONE coherent FOUR-VIEW CHARACTER TURNAROUND SHEET, a square image with a precise 2 by 2 arrangement. TOP LEFT: exact FRONT view. TOP RIGHT: exact LEFT SIDE PROFILE facing left, head and torso in strict profile, arms foreshortened along the viewing axis. BOTTOM LEFT: exact BACK view, back of head and torso. BOTTOM RIGHT: FRONT LEFT THREE-QUARTER view at 45 degrees, visible side of head and torso. All four show the SAME identical smooth athletic UNISEX mannequin, in an exact T-POSE: both upper arms and forearms fully straight, extended sideways HORIZONTALLY at shoulder height, exactly 90 degrees to the upright torso. Never arms down, never A-pose, never elbows bent. Both legs straight and neutral, feet parallel slightly apart, weight evenly distributed. All four full bodies have identical height, identical head size, identical shoulder width, identical limb thickness, generous white margins around every hand and foot, no overlap between views. Orthographic-style views, no perspective distortion.
Use the two supplied concept B pictures ONLY as references for overall PROPORTIONS: medium solid athletic build, substantial but softly rounded shoulders, moderately broad torso, gently tapered waist, strong full thighs and calves, natural substantial upper arms and forearms, balanced oval head. Preserve that build and head-to-body ratio, not a skinny fashion mannequin and not a bodybuilder. Change their active poses to the exact T-pose described above. Remove ALL reference equipment and decorative details.
The mannequin is a continuous opaque light-grey matte blank sculpture with a completely SMOOTH neutral surface. A simple unisex torso with an uninterrupted gently rounded front surface, no gendered chest shapes, no pectoral separation, no chest crease, no nipples, no abdominal divisions, no navel, no muscle grooves, no bulging muscle definition, no genital detail, no anatomy markings, no seam lines of any kind. Smooth blank oval head without facial features, hair or ears. Plain simple relaxed hands, all fingers and thumbs visible where the view permits, bare simple feet. No gloves, swords, handles, props, clothing, cyan lines, glow or transparency. Flat soft studio illumination and pure white background in all four panels, no floor line, no cast shadows, no text, no labels, no frame, no inset. This is a neutral modelling reference, not an action illustration.'''
CORRECTION = '''Edit this four-view sheet, retaining its identity, scale and medium solid athletic unisex proportions. Correct the following defects while keeping ALL four views and full hands/feet inside their own quadrant: {defects}. In particular the pose MUST be a literal T in front and back, wrists exactly at shoulder height, elbows straight; the side must be strict profile with arms pointing along the viewing axis; three-quarter must show a clear 45-degree angle. Make the body entirely smooth and neutral, with no chest/muscle/anatomy lines or gendered features. White background. '''


def main():
    p = argparse.ArgumentParser()
    p.add_argument('flow_reference')
    p.add_argument('boxing_reference')
    p.add_argument('output')
    p.add_argument('--correct-sheet')
    p.add_argument('--defects', default='')
    p.add_argument('--seed', type=int, default=7120601)
    args = p.parse_args()
    assert socket.gethostname().split('.')[0] == 'dgx-spark-b'
    assert set(os.sched_getaffinity(0)) <= set(range(8)), 'Actual CPU affinity must be 0-7'
    assert bool(args.correct_sheet) == bool(args.defects)
    out = Path(args.output)
    out.mkdir(parents=True, exist_ok=False)
    import torch
    from PIL import Image
    from diffusers import Flux2KleinPipeline
    torch.set_num_threads(4)
    torch.set_num_interop_threads(1)
    refs = [Image.open(f).convert('RGB') for f in (args.flow_reference, args.boxing_reference)]
    prompt = PROMPT
    if args.correct_sheet:
        # Original concept proportions were established in trial 1. Do not
        # reintroduce its muscle markings during the bounded surface/pose edit.
        refs = [Image.open(args.correct_sheet).convert('RGB')]
        prompt = CORRECTION.format(defects=args.defects)
        prompt += (' Required 2x2 layout: top left FRONT, top right LEFT PROFILE, bottom left BACK, '
                   'bottom right FRONT THREE-QUARTER (not rear). Same height and build in each. '
                   'Replace prominent separated pectoral masses with ONE gently convex neutral torso, '
                   'like a seamless unisex shop-window mannequin with solid athletic limbs. '
                   'No painted lines, seams, ears, bellybutton, nipples, muscle divisions or grooves. '
                   'In the strict side view both arms extend toward/away from the camera and overlap in projection; '
                   'do not spread them across the image in a false frontal T. '
                   'Back and front arms form one straight horizontal line through both shoulder joints. '
                   'Legs straight, parallel, neutral; feet slightly apart and pointing forward.')
    model = Path.home() / 'aerobeat-remix/klein-4b'
    manifest = {'model': 'FLUX.2-klein-4B', 'license': 'Apache-2.0', 'modelPath': str(model),
                'references': [{'path': f, 'sha256': hashlib.sha256(Path(f).read_bytes()).hexdigest()}
                               for f in (args.flow_reference, args.boxing_reference)],
                'correctionSheet': args.correct_sheet, 'defects': args.defects,
                'conditioningInputs': ([args.correct_sheet] if args.correct_sheet else
                                       [args.flow_reference, args.boxing_reference]),
                'prompt': prompt, 'seed': args.seed, 'steps': 4, 'guidance': 1.0,
                'size': [1536, 1536], 'dtype': 'bfloat16', 'device': 'cuda',
                'pid': os.getpid(), 'affinity': sorted(os.sched_getaffinity(0)),
                'torchThreads': torch.get_num_threads(), 'torchInteropThreads': torch.get_num_interop_threads(),
                'started': time.strftime('%Y-%m-%dT%H:%M:%S%z'), 'status': 'started'}
    (out / 'generation.json').write_text(json.dumps(manifest, indent=2) + '\n')
    print(json.dumps(manifest), flush=True)
    t0 = time.monotonic()
    pipe = Flux2KleinPipeline.from_pretrained(str(model), torch_dtype=torch.bfloat16,
                                              local_files_only=True).to('cuda')
    print(f'STAGE model loaded {time.monotonic()-t0:.1f}s', flush=True)
    # Log actual kernel thread affinity, not just requested environment settings.
    manifest['threadsAfterLoad'] = [{'tid': int(t.name), 'affinity': sorted(os.sched_getaffinity(int(t.name)))}
                                     for t in Path('/proc/self/task').iterdir()]
    assert all(set(t['affinity']) <= set(range(8)) for t in manifest['threadsAfterLoad'])
    image = pipe(image=refs, prompt=prompt, width=1536, height=1536,
                 num_inference_steps=4, guidance_scale=1.0,
                 generator=torch.Generator('cuda').manual_seed(args.seed)).images[0]
    image.save(out / 'sheet-raw.png')
    w, h = image.size
    boxes = [(0, 0, w//2, h//2), (w//2, 0, w, h//2),
             (0, h//2, w//2, h), (w//2, h//2, w, h)]
    manifest['crops'] = []
    for name, box in zip(VIEWS, boxes):
        image.crop(box).save(out / f'{name}.png')
        manifest['crops'].append({'view': name, 'box': box, 'path': f'{name}.png'})
    manifest.update(status='generated-not-approved', elapsedSeconds=round(time.monotonic()-t0, 2),
                    finished=time.strftime('%Y-%m-%dT%H:%M:%S%z'), actualSize=list(image.size),
                    maxCudaAllocatedBytes=torch.cuda.max_memory_allocated())
    (out / 'generation.json').write_text(json.dumps(manifest, indent=2) + '\n')
    print(f'STAGE done {manifest["elapsedSeconds"]}s; exiting and freeing GPU; inspect actual sheet before any approval', flush=True)


if __name__ == '__main__':
    main()
