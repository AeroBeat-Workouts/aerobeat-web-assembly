"""One R7 view per inference. Parent must inspect front before any angle edit.
Old sheet generator and trial001/002 remain unchanged. Existing offline Klein4B.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import socket
import time

FRONT = ('Edit this ONE mannequin into an exact straight-on FRONT full-body reference. '
         'Raise and straighten both arms into a literal capital T: shoulder joints, elbows and wrists '
         'all on ONE perfectly horizontal line, arms straight sideways at 90 degrees to the upright body. '
         'Straighten both legs, parallel and neutral, with parallel forward-facing feet slightly apart. '
         'REPLACE the sculpted chest and abdomen with ONE uninterrupted gently convex smooth neutral torso. '
         'Erase the pectoral masses, chest crease, nipples, navel and ALL muscle grooves and anatomy marks. '
         'Keep the broad rounded shoulder silhouette, substantial upper arms, thighs and calves, '
         'and the same head size and solid athletic build. A smooth ungendered featureless mannequin, '
         'not a skinny body and not a bodybuilder. Blank oval head. Matte light grey on pure white. '
         'One figure only, exact front view, no perspective, whole head, relaxed hands and feet inside frame.')
TEXT_FRONT = ('Full-body exact FRONT orthographic view of one solid smooth androgynous athletic training mannequin. '
              'Literal T-pose: straight arms form one horizontal line through the shoulder joints, palms down; '
              'straight parallel legs, feet forward with a small gap. '
              'Medium solid athletic build: broad rounded shoulders, substantial upper arms, forearms, thighs and calves, '
              'gently tapered full torso and balanced oval head. '
              'A single seamless gently convex plain torso and abdomen, featureless mannequin surface, blank head. '
              'Opaque matte neutral light grey, evenly lit on plain white. '
              'Entire head, hands and feet inside generous margins. '
              'Neutral sculptural mannequin, not an anatomical study.')
DIRECTIONS = {
    'side': 'ROTATE this same mannequin exactly 90 degrees to face LEFT. Strict LEFT SIDE PROFILE: near and far shoulders overlap; torso and head edge-on. Arms remain in the world-space T-pose, pointing toward and away from the camera, foreshortened and overlapping in projection, not spread across the picture. ',
    'back': 'ROTATE this same mannequin exactly 180 degrees. Strict straight-on BACK view: back of head and back of torso visible, no chest or face. ',
    'three-quarter': 'ROTATE this same mannequin exactly 45 degrees toward the LEFT edge. FRONT LEFT THREE-QUARTER view: FRONT of torso and one side visible, nearer shoulder in front of the farther shoulder; NOT a rear view. ',
}
KEEP = ('Keep the identical smooth neutral ungendered athletic body, proportions and oval head. '
        'Same literal straight-arm horizontal T-pose with elbows and wrists at shoulder-joint height, '
        'straight parallel neutral legs, feet parallel slightly apart. Uninterrupted smooth gently convex torso, '
        'no chest, abdominal, nipple, navel, muscle or decorative details. No equipment. '
        'One full figure, all hands and feet inside frame, same body height and scale as the reference, '
        'orthographic-style soft light, matte light grey on pure white.')


def main():
    p = argparse.ArgumentParser()
    p.add_argument('reference')
    p.add_argument('output')
    p.add_argument('--view', required=True, choices=['front', 'side', 'back', 'three-quarter'])
    p.add_argument('--seed', type=int, required=True)
    p.add_argument('--text-only', action='store_true', help='Front only; reference must be -; passes image=None')
    args = p.parse_args()
    assert not args.text_only or (args.view == 'front' and args.reference == '-')
    assert socket.gethostname().split('.')[0] == 'dgx-spark-b'
    assert set(os.sched_getaffinity(0)) <= set(range(8))
    out = Path(args.output)
    out.mkdir(parents=True, exist_ok=False)
    import torch
    from PIL import Image
    from diffusers import Flux2KleinPipeline
    torch.set_num_threads(4)
    torch.set_num_interop_threads(1)
    prompt = TEXT_FRONT if args.text_only else (FRONT if args.view == 'front' else DIRECTIONS[args.view] + KEEP)
    manifest = {'model': 'FLUX.2-klein-4B', 'license': 'Apache-2.0',
                'reference': None if args.text_only else args.reference,
                'referenceSha256': None if args.text_only else hashlib.sha256(Path(args.reference).read_bytes()).hexdigest(),
                'textOnly': args.text_only,
                'inputStatus': ('text-only-no-reference-image' if args.text_only else
                                'failed-trial002-front-edit-input-not-design-truth' if args.view == 'front' else
                                'parent-inspected-front-for-angle-continuation-not-modelling-approval'),
                'view': args.view, 'prompt': prompt, 'seed': args.seed, 'steps': 4, 'guidance': 1.0,
                'size': [1536, 1536], 'dtype': 'bfloat16', 'device': 'cuda',
                'pid': os.getpid(), 'affinity': sorted(os.sched_getaffinity(0)),
                'torchThreads': torch.get_num_threads(), 'torchInteropThreads': torch.get_num_interop_threads(),
                'started': time.strftime('%Y-%m-%dT%H:%M:%S%z'), 'status': 'started'}
    (out/'generation.json').write_text(json.dumps(manifest, indent=2)+'\n')
    print(json.dumps(manifest), flush=True)
    start = time.monotonic()
    model = Path.home()/'aerobeat-remix/klein-4b'
    pipe = Flux2KleinPipeline.from_pretrained(str(model), torch_dtype=torch.bfloat16, local_files_only=True).to('cuda')
    manifest['threadsAfterLoad'] = [{'tid': int(t.name), 'affinity': sorted(os.sched_getaffinity(int(t.name)))}
                                    for t in Path('/proc/self/task').iterdir()]
    assert all(set(t['affinity']) <= set(range(8)) for t in manifest['threadsAfterLoad'])
    conditioning = None if args.text_only else Image.open(args.reference).convert('RGB')
    image = pipe(image=conditioning, prompt=prompt,
                 width=1536, height=1536, num_inference_steps=4, guidance_scale=1.0,
                 generator=torch.Generator('cuda').manual_seed(args.seed)).images[0]
    image.save(out/(args.view+'.png'))
    manifest.update(status='generated-not-approved', elapsedSeconds=round(time.monotonic()-start,2),
                    finished=time.strftime('%Y-%m-%dT%H:%M:%S%z'), actualSize=list(image.size),
                    maxCudaAllocatedBytes=torch.cuda.max_memory_allocated())
    (out/'generation.json').write_text(json.dumps(manifest, indent=2)+'\n')
    print('STAGE done '+json.dumps(manifest), flush=True)


if __name__ == '__main__':
    main()
