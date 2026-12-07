"""One disclosed manual height/center registration; no width fit, masks or scoring."""
from pathlib import Path
import json
from PIL import Image

ROOT = Path(__file__).resolve().parents[5]
OUT = Path(__file__).resolve().parent
REFERENCE = ROOT/'design/ghosts/evidence/round7-reference-001/trial-012-concept-b-pose-reference/front/front.png'
NATIVE = ROOT/'design/ghosts/evidence/round7-blender-001/trellis-hands-neutral-002/neutral-002/high-front.png'
# Manual image anchors, with confidence/limitations disclosed in README.md.
REF_TOP, REF_BOTTOM, REF_CENTER = 101.0, 1469.0, 768.0
NATIVE_TOP, NATIVE_BOTTOM, NATIVE_CENTER = 65.0, 699.0, 384.0


def main():
    reference = Image.open(REFERENCE).convert('RGB')
    native = Image.open(NATIVE).convert('RGB')
    assert reference.size == (1536,1536) and native.size == (768,768)
    scale = (NATIVE_BOTTOM-NATIVE_TOP)/(REF_BOTTOM-REF_TOP)
    tx = NATIVE_CENTER-scale*REF_CENTER
    ty = NATIVE_TOP-scale*REF_TOP
    # Pillow samples through the INVERSE of the disclosed reference→native transform.
    registered = reference.transform(native.size,Image.Transform.AFFINE,
        (1/scale,0,-tx/scale,0,1/scale,-ty/scale),
        resample=Image.Resampling.BICUBIC,fillcolor=(32,32,32))
    registered.save(OUT/'registered-reference.png')
    Image.blend(native,registered,.5).save(OUT/'overlay-50.png')
    print(json.dumps(dict(scale=scale,translate_x=tx,translate_y=ty,
        reference_top=REF_TOP,reference_bottom=REF_BOTTOM,reference_center=REF_CENTER,
        native_top=NATIVE_TOP,native_bottom=NATIVE_BOTTOM,native_center=NATIVE_CENTER,
        transform='x_native=s*x_ref+tx; y_native=s*y_ref+ty',alpha=.5),indent=2))


if __name__ == '__main__':
    main()
