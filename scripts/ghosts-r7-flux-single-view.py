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
GUIDE_FRONT = ('Gently shade the PROVIDED solid silhouette as one smooth featureless neutral matte mannequin. '
               'Preserve its exact outer build, oval head, shoulder and limb widths, framing and scale. '
               'Keep the horizontal straight-arm capital-T pose and straight parallel legs exactly as provided. '
               'A single seamless gently convex plain torso and abdomen, continuous featureless surface. '
               'Opaque neutral light grey, soft even illumination on plain white. '
               'One exact FRONT orthographic full-body view, entire head, hands and feet inside the provided margins.')
GUIDE_VIEWS = {
    'front': 'Preserve the provided exact FRONT orthographic view. ',
    'side': 'Preserve the provided strict LEFT SIDE PROFILE: shoulders and arms end-on and overlapping, legs superimposed exactly as drawn. ',
    'back': 'Preserve the provided strict straight-on BACK view: back of head and torso, exactly as drawn. ',
    'three-quarter': 'Preserve the provided FRONT LEFT THREE-QUARTER view: front of torso and one side visible, exactly as drawn. ',
}
GUIDE_SURFACE = ('Gently shade this PROVIDED view-specific solid silhouette as one smooth featureless neutral matte mannequin. '
                 'Keep the identical camera, outline, body build, head and limb widths, pose, framing and scale. '
                 'Retain only the appendages shown in the guide, with the same overlaps. '
                 'A seamless plain torso and abdomen, blank head and continuous surface without anatomy detail. '
                 'Opaque neutral light grey, soft even light on plain white; all extremities inside the same margins.')
GUIDE_MASCULINE_SURFACE = ('Gently shade this PROVIDED view-specific silhouette as one masculine athletic training mannequin. '
                           'Preserve the guide\'s substantial masculine muscle mass and proportions: broad rounded shoulders, '
                           'full torso, strong upper arms and forearms, substantial thighs and calves, balanced head. '
                           'Keep the identical camera, exact outer outline, widths, pose, framing, scale and appendage overlaps. '
                           'One continuous smooth neutral featureless surface, plain torso and abdomen, blank head, '
                           'without explicit anatomy detail or painted muscle lines. '
                           'Opaque matte light grey, soft even light on plain white; all extremities inside the provided margins.')
CONCEPT_B_EDIT = ('Change only the pose of this exact depicted concept B character. '
                  'Strict front-view T-pose: both upper arms and forearms completely straight sideways at shoulder height; '
                  'shoulder joints, elbows, wrists and hands all on the same horizontal line. '
                  'Legs straight vertically below hips, knees extended, feet parallel pointing forward, '
                  'with a small hip-width gap; no wide stance or bent knees. '
                  'Preserve the exact character identity, build, proportions, muscle widths and distribution, '
                  'material style, cyan linework, look and background. All head, hands and feet inside the frame. No equipment.')
APPROVED_BODY_VIEWS = {
    'side': 'Rotate this exact character 90 degrees to face the LEFT image edge. Strict left-facing side profile: head and torso edge-on, near and far shoulders overlap. Both arms remain straight in the world-space T-pose at shoulder height, directed toward and away from the camera, end-on and overlapping; neither arm hangs beside the torso. ',
    'back': 'Rotate this exact character 180 degrees into a straight-on BACK view: back of head, shoulders, torso and legs visible, not chest or front. Both arms stay straight horizontally sideways in the T-pose at shoulder height. ',
    'three-quarter': 'Rotate this exact character 45 degrees to face toward the LEFT image edge. FRONT LEFT THREE-QUARTER view: the FRONT of the torso and its side are both visible, not a rear three-quarter view. Both arms stay straight in the same world-space T-pose at shoulder height, foreshortened according to this 45-degree view. ',
}
APPROVED_BODY_KEEP = ('Preserve this approved source character identity, exact athletic build and proportions, muscle widths and distribution, '
                      'head size, dark material and cyan contour-line style. Keep the source straight-leg stance and the same body height, '
                      'vertical position and scale within the 1536-square frame, with all head, hands and feet inside the frame. '
                      'Keep the dark background and lighting. One character, orthographic-style view, no equipment. '
                      'Change only the viewing direction; do not redesign or thin the body.')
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


def parse_args(argv=None):
    p = argparse.ArgumentParser()
    p.add_argument('reference', nargs='?')
    p.add_argument('output')
    p.add_argument('--reference', dest='reference_option', help='Actual source image; alternative to positional reference')
    p.add_argument('--pose-reference', help='Concept-B front edit only; second image supplies joint positions, not appearance')
    p.add_argument('--view', required=True, choices=['front', 'side', 'back', 'three-quarter'])
    p.add_argument('--seed', type=int, required=True)
    p.add_argument('--build', choices=['unisex', 'masculine'], default='unisex',
                   help='Opt-in masculine guide mass; default preserves historical prompts')
    modes = p.add_mutually_exclusive_group()
    modes.add_argument('--text-only', action='store_true', help='Front only; reference must be -; passes image=None')
    modes.add_argument('--guide-front', action='store_true', help='Front only; shade provided measured 2D guide, not approved design truth')
    modes.add_argument('--guide-view', action='store_true', help='Shade provided guide in selected view without rotation; depth is inferred')
    modes.add_argument('--concept-b-edit', action='store_true', help='Front only; re-pose original concept B image preserving character and surface style')
    modes.add_argument('--approved-body-view', action='store_true', help='Side/back/front-three-quarter only; rotate approved 012 body without redesign')
    args = p.parse_args(argv)
    if args.reference_option is not None:
        if args.reference is not None:
            p.error('supply positional reference OR --reference, not both')
        args.reference = args.reference_option
    if args.reference is None:
        p.error('an image reference or text-only reference - is required')
    if args.approved_body_view and (args.view == 'front' or not Path(args.reference).is_file()):
        p.error('--approved-body-view requires side/back/three-quarter and an existing approved body image')
    if args.concept_b_edit and (args.view != 'front' or args.reference == '-' or not Path(args.reference).is_file()):
        p.error('--concept-b-edit requires --view front and an existing original concept B image reference')
    if args.pose_reference and (not args.concept_b_edit or not Path(args.pose_reference).is_file()):
        p.error('--pose-reference requires --concept-b-edit front and an existing pose chart image')
    if args.text_only and (args.view != 'front' or args.reference != '-'):
        p.error('--text-only requires --view front and reference -')
    if args.guide_front and (args.view != 'front' or args.reference == '-'):
        p.error('--guide-front requires --view front and a guide image reference')
    if args.guide_view and args.reference == '-':
        p.error('--guide-view requires a view-specific guide image reference')
    if args.build == 'masculine' and not args.guide_view:
        p.error('--build masculine requires --guide-view and a view-specific image')
    return args


def select_prompt(args):
    if args.approved_body_view:
        return APPROVED_BODY_VIEWS[args.view] + APPROVED_BODY_KEEP
    if args.concept_b_edit:
        if args.pose_reference:
            return ('Image 1 is the exact character identity, build, proportions and material style, cyan linework and look. '
                    'Image 2 provides joint positions ONLY; ignore image 2 appearance, background and line widths. '
                    'Re-pose the image 1 character into the image 2 front-view T-pose while preserving image 1 muscle widths, '
                    'distribution, style and background. Both arms completely straight sideways at shoulder height, '
                    'shoulder joints, elbows, wrists and hands on the same horizontal line. '
                    'Legs vertically below hips, knees extended, feet parallel forward with a small hip-width gap. '
                    'All head, hands and feet inside the frame. No equipment.')
        return CONCEPT_B_EDIT
    if args.guide_view:
        surface = GUIDE_MASCULINE_SURFACE if args.build == 'masculine' else GUIDE_SURFACE
        return GUIDE_VIEWS[args.view] + surface
    if args.guide_front:
        return GUIDE_FRONT
    if args.text_only:
        return TEXT_FRONT
    return FRONT if args.view == 'front' else DIRECTIONS[args.view] + KEEP


def load_conditioning(args, image_module):
    if args.text_only:
        return None
    original = image_module.open(args.reference).convert('RGB')
    if args.pose_reference:
        return [original, image_module.open(args.pose_reference).convert('RGB')]
    return original


def main():
    args = parse_args()
    assert socket.gethostname().split('.')[0] == 'dgx-spark-b'
    assert set(os.sched_getaffinity(0)) <= set(range(8))
    out = Path(args.output)
    out.mkdir(parents=True, exist_ok=False)
    import torch
    from PIL import Image
    from diffusers import Flux2KleinPipeline
    torch.set_num_threads(4)
    torch.set_num_interop_threads(1)
    prompt = select_prompt(args)
    manifest = {'model': 'FLUX.2-klein-4B', 'license': 'Apache-2.0',
                'reference': None if args.text_only else args.reference,
                'referenceSha256': None if args.text_only else hashlib.sha256(Path(args.reference).read_bytes()).hexdigest(),
                'textOnly': args.text_only, 'guideFront': args.guide_front,
                'guideView': args.guide_view, 'inferredDepth': args.guide_view,
                'build': 'source-concept-B-character' if args.concept_b_edit else args.build,
                'conceptBedit': args.concept_b_edit,
                'shapeIdentity': 'original-concept-B-character-build-and-surface-style' if args.concept_b_edit else 'provided-input-or-selected-prompt-not-approved-design',
                'inputStatus': ('original-concept-B-image-repose-preserve-character-build-surface-style-not-yet-approved' if args.concept_b_edit else
                                'view-specific-2D-guide-inferred-depth-and-hidden-contours-not-design-truth' if args.guide_view else
                                'measured-B-2D-guide-inferred-lengths-fuller-torso-generic-extremities-not-design-truth' if args.guide_front else
                                'text-only-no-reference-image' if args.text_only else
                                'failed-trial002-front-edit-input-not-design-truth' if args.view == 'front' else
                                'parent-inspected-front-for-angle-continuation-not-modelling-approval'),
                'view': args.view, 'prompt': prompt, 'seed': args.seed, 'steps': 4, 'guidance': 1.0,
                'size': [1536, 1536], 'dtype': 'bfloat16', 'device': 'cuda',
                'pid': os.getpid(), 'affinity': sorted(os.sched_getaffinity(0)),
                'torchThreads': torch.get_num_threads(), 'torchInteropThreads': torch.get_num_interop_threads(),
                'started': time.strftime('%Y-%m-%dT%H:%M:%S%z'), 'status': 'started'}
    if args.approved_body_view:
        manifest.update(approvedBodyView=True, inferredDepth=True, build='approved-012-character-body',
                        shapeIdentity='approved-012-body-build-and-surface-style',
                        inputStatus='approved-012-body-source-view-edit-hidden-surfaces-inferred-hands-for-Blender-correction')
    if args.pose_reference:
        manifest['orderedImageInputs'] = [
            {'path': path, 'sha256': hashlib.sha256(Path(path).read_bytes()).hexdigest(), 'role': role}
            for path, role in [(args.reference, 'original-B-character-build-material-style'),
                               (args.pose_reference, 'joint-positions-only-not-body-widths-or-appearance')]]
    (out/'generation.json').write_text(json.dumps(manifest, indent=2)+'\n')
    print(json.dumps(manifest), flush=True)
    start = time.monotonic()
    model = Path.home()/'aerobeat-remix/klein-4b'
    pipe = Flux2KleinPipeline.from_pretrained(str(model), torch_dtype=torch.bfloat16, local_files_only=True).to('cuda')
    manifest['threadsAfterLoad'] = [{'tid': int(t.name), 'affinity': sorted(os.sched_getaffinity(int(t.name)))}
                                    for t in Path('/proc/self/task').iterdir()]
    assert all(set(t['affinity']) <= set(range(8)) for t in manifest['threadsAfterLoad'])
    conditioning = load_conditioning(args, Image)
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
