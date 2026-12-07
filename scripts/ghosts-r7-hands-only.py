"""One native Klein inpaint call on a paired hand crop; fixed-mask full-size composite."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import socket
import time
from PIL import Image, ImageChops, ImageDraw, ImageFilter

SOURCE_SHA = 'ab550a19a6a902665b812bbf68aae5a8aed2a1c892bf4acc75240b61b4a4a228'
CROPS = [(64, 352, 320, 544), (1216, 352, 1472, 544)]
# Full-source pixel coordinates. Hands plus a short wrist join, never arms/body.
BOXES = [(104, 394, 259, 503), (1260, 394, 1432, 503)]
PROMPT = ('Edit only the two masked hands in this paired hand close-up. Both hands open and flat, '
          'all four fingers fully straight and together, thumbs relaxed, palms facing down. '
          'The left panel hand extends to the left, the right panel hand extends to the right. '
          'Preserve the exact existing wrist position, hand size, dark material, cyan contour style, '
          'lighting and background. Natural hands with five digits each. No pointing fingers or curled fists.')


def inputs(source):
    assert source.size == (1536, 1536)
    mask = Image.new('L', source.size, 0)
    draw = ImageDraw.Draw(mask)
    for x0, y0, x1, y1 in BOXES:
        draw.rectangle((x0, y0, x1-1, y1-1), fill=255)
    # Feather entirely inside the approved binary support; outside remains EXACT source.
    inner = mask.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(2))
    alpha = ImageChops.multiply(mask, inner)
    atlas = Image.new('RGB', (512, 192))
    atlas_mask = Image.new('L', atlas.size)
    for i, crop in enumerate(CROPS):
        atlas.paste(source.crop(crop), (i*256, 0))
        atlas_mask.paste(mask.crop(crop), (i*256, 0))
    return mask, alpha, atlas.resize((1024, 384), Image.Resampling.LANCZOS), atlas_mask.resize((1024, 384), Image.Resampling.NEAREST)


def composite(source, raw, alpha):
    patches = raw.convert('RGB').resize((512, 192), Image.Resampling.LANCZOS)
    edited = source.copy()
    for i, crop in enumerate(CROPS):
        edited.paste(patches.crop((i*256, 0, (i+1)*256, 192)), crop[:2], alpha.crop(crop))
    outside = ImageChops.multiply(ImageChops.difference(source, edited), ImageChops.invert(alpha.point(lambda x: 255 if x else 0)).convert('RGB'))
    assert outside.getbbox() is None, 'Outside-mask pixels changed'
    return edited


def main():
    p = argparse.ArgumentParser()
    p.add_argument('source', type=Path)
    p.add_argument('output', type=Path)
    p.add_argument('--run', action='store_true', help='Load model and invoke exactly once; otherwise CPU preparation only')
    p.add_argument('--seed', type=int, default=7120620)
    args = p.parse_args()
    assert hashlib.sha256(args.source.read_bytes()).hexdigest() == SOURCE_SHA
    source = Image.open(args.source).convert('RGB')
    mask, alpha, atlas, atlas_mask = inputs(source)
    args.output.mkdir(parents=True, exist_ok=False)
    source.save(args.output/'source.png')
    mask.save(args.output/'mask.png')
    alpha.save(args.output/'blend-alpha.png')
    atlas.save(args.output/'hand-pair-input.png')
    atlas_mask.save(args.output/'hand-pair-mask.png')
    overlay = source.copy()
    overlay.paste(Image.new('RGB', source.size, '#ff3355'), mask=mask.point(lambda x: 90 if x else 0))
    d = ImageDraw.Draw(overlay)
    for crop in CROPS:
        d.rectangle(crop, outline='#ffff00', width=2)
    overlay.save(args.output/'mask-crop-overlay.png')
    # Genuine local pixel test with conspicuous substitute patches, not model acceptance.
    test = composite(source, Image.new('RGB', atlas.size, 'magenta'), alpha)
    assert ImageChops.difference(source, test).getbbox() is not None
    manifest = dict(source=str(args.source), sourceSha256=SOURCE_SHA, crops=CROPS, maskBoxes=BOXES,
                    prompt=PROMPT, seed=args.seed, method='native-Flux2KleinInpaintPipeline-paired-crops-plus-exact-outside-mask-composite',
                    size=[1024,384], steps=4, guidance=1.0, strength=1.0, cpuOutsideMaskTest='pass', status='cpu-prepared')
    def record():
        (args.output/'generation.json').write_text(json.dumps(manifest, indent=2)+'\n')
    record()
    if not args.run:
        return
    assert socket.gethostname().split('.')[0] == 'dgx-spark-b'
    assert set(os.sched_getaffinity(0)) <= set(range(8))
    import torch
    from diffusers import Flux2KleinInpaintPipeline
    torch.set_num_threads(4)
    torch.set_num_interop_threads(1)
    manifest.update(pid=os.getpid(), started=time.strftime('%Y-%m-%dT%H:%M:%S%z'), status='started')
    record()
    start = time.monotonic()
    pipe = Flux2KleinInpaintPipeline.from_pretrained(str(Path.home()/'aerobeat-remix/klein-4b'), torch_dtype=torch.bfloat16, local_files_only=True).to('cuda')
    manifest['threadsAfterLoad'] = [{'tid':int(t.name), 'affinity':sorted(os.sched_getaffinity(int(t.name)))} for t in Path('/proc/self/task').iterdir()]
    assert all(set(t['affinity']) <= set(range(8)) for t in manifest['threadsAfterLoad'])
    raw = pipe(image=atlas, mask_image=atlas_mask, prompt=PROMPT, width=1024, height=384,
               strength=1.0, num_inference_steps=4, guidance_scale=1.0,
               generator=torch.Generator('cuda').manual_seed(args.seed)).images[0]
    raw.save(args.output/'raw-hand-pair.png')
    result = composite(source, raw, alpha)
    result.save(args.output/'front.png')
    manifest.update(status='generated-not-approved', elapsedSeconds=round(time.monotonic()-start,2),
                    outsideMaskPixelTest='pass-exact', resultSha256=hashlib.sha256((args.output/'front.png').read_bytes()).hexdigest(),
                    maxCudaAllocatedBytes=torch.cuda.max_memory_allocated(), finished=time.strftime('%Y-%m-%dT%H:%M:%S%z'))
    record()
    print(json.dumps(manifest), flush=True)


if __name__ == '__main__':
    main()
