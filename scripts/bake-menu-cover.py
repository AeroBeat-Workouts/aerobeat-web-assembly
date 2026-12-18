"""Bake one version-pinned BeatSaver archive's artwork offline. Requires Pillow and ktx 4.4.2."""
import argparse
import io
import json
from pathlib import Path, PurePosixPath
import subprocess
import tempfile
import time
import zipfile

from PIL import Image, ImageCms, ImageOps


def artwork(archive):
    with zipfile.ZipFile(archive) as z:
        names = {n.lower(): n for n in z.namelist()}
        # Nested editor autosaves can precede the actual map in ZIP order.
        info = min((n for n in names if PurePosixPath(n).name == 'info.dat'), key=lambda n: n.count('/'))
        if z.getinfo(names[info]).file_size > 2_000_000:
            raise ValueError('Oversized map metadata')
        meta = json.loads(z.read(names[info]).decode('utf-8-sig'))
        image = meta.get('_coverImageFilename') or meta['coverImageFilename']
        name = names[str(PurePosixPath(info).parent / image).lower()]
        if z.getinfo(name).file_size > 50_000_000:
            raise ValueError('Oversized cover')
        with Image.open(io.BytesIO(z.read(name))) as src:
            rgb = ImageOps.exif_transpose(src).convert('RGB')
            profile = rgb.info.get('icc_profile')
            if profile:
                try:
                    rgb = ImageCms.profileToProfile(rgb, io.BytesIO(profile), ImageCms.createProfile('sRGB'))
                except ImageCms.PyCMSError:
                    # Some map art embeds an incompatible profile. Keep decoded RGB.
                    pass
            rgb.info.clear()
            return rgb


def bake(source, stem):
    result = {'source': source.size, 'files': {}}
    stem.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=stem.parent) as tmp:
        for size in (256, 512):
            png = Path(tmp) / f'{stem.name}.{size}.png'
            target = png.with_suffix('.ktx2')
            ImageOps.fit(source, (size, size), Image.Resampling.LANCZOS).save(png)
            codec = ['basis-lz', '--qlevel', '200'] if size == 256 else ['uastc', '--uastc-quality', '2', '--zstd', '9']
            start = time.monotonic()
            subprocess.run(['ktx', 'create', '--format', 'R8G8B8_SRGB', '--assign-tf', 'srgb', '--generate-mipmap', '--threads', '1',
                            '--encode', *codec, str(png), str(target)], check=True)
            subprocess.run(['ktx', 'validate', str(target)], check=True)
            result['files'][size] = {'pngBytes': png.stat().st_size, 'ktxBytes': target.stat().st_size,
                                     'seconds': round(time.monotonic() - start, 3)}
            target.replace(stem.parent / target.name)
            if size == 256:
                png.replace(stem.parent / png.name)
    return result


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('archive', type=Path)
    parser.add_argument('output_stem', type=Path)
    args = parser.parse_args()
    print(json.dumps(bake(artwork(args.archive), args.output_stem)))
