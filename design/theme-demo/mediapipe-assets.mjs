// Puts the MediaPipe files a camera review page needs into <reviewCopy>/lib/mediapipe/.
//   node design/theme-demo/mediapipe-assets.mjs [reviewCopyDir]   (default: design/theme-demo/aqua-360)
// Also called by aerobeat-theme-helvetica-aqua tools/review-copy.mjs --camera.
//
// The review server is rooted at design/, and the MediaPipe worker only loads files from the page's
// own origin, so the files must sit inside the review copy. They are large (about 18 MB) and are
// git-ignored (see .gitignore); run this after a fresh clone or a review-copy regeneration.
//
// Files and licences (all Apache License 2.0, Copyright Google LLC; LICENSE is written next to them):
//   vision_bundle.js, wasm/*  @mediapipe/tasks-vision 1.0.1 (npm, "license": "Apache-2.0"), copied
//                             from aerobeat-web-vendor-mediapipe/node_modules, the version the game pins.
//   pose_landmarker_lite.task Pose Landmarker Lite float16 v1, SHA-256 checked. The BlazePose GHUM 3D
//                             model card says "Licensed under Apache License, Version 2.0", and Google
//                             confirmed it for the .task bundles (google-ai-edge/mediapipe issue 6306).
//                             Copied from aerobeat-vendor-mediapipe-python/models when present, else
//                             downloaded from Google's model storage (the game's default URL).
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const assembly = resolve(here, '../..');
const projects = resolve(assembly, '..');
const MODEL_SHA256 = '59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a';
const MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

/** @param {string} reviewCopy */
export async function placeMediaPipeAssets(reviewCopy) {
  const out = join(reviewCopy, 'lib/mediapipe');
  mkdirSync(join(out, 'wasm'), { recursive: true });
  const tv = join(projects, 'aerobeat-web-vendor-mediapipe/node_modules/@mediapipe/tasks-vision');
  const pkg = JSON.parse(readFileSync(join(tv, 'package.json'), 'utf8'));
  if (pkg.version !== '1.0.1' || pkg.license !== 'Apache-2.0') throw new Error(`unexpected @mediapipe/tasks-vision ${pkg.version} ${pkg.license}`);
  cpSync(join(tv, 'vision_bundle.js'), join(out, 'vision_bundle.js'));
  for (const f of readdirSync(join(tv, 'wasm'))) cpSync(join(tv, 'wasm', f), join(out, 'wasm', f));
  cpSync(join(tv, 'package.json'), join(out, 'tasks-vision-package.json'));

  const local = join(projects, 'aerobeat-vendor-mediapipe-python/models/pose_landmarker_lite.task');
  let model = existsSync(local) ? readFileSync(local) : null;
  if (!model || sha256(model) !== MODEL_SHA256) {
    const res = await fetch(MODEL_URL);
    if (!res.ok) throw new Error(`model download failed: ${res.status}`);
    model = Buffer.from(await res.arrayBuffer());
  }
  if (sha256(model) !== MODEL_SHA256) throw new Error('pose_landmarker_lite.task SHA-256 mismatch');
  writeFileSync(join(out, 'pose_landmarker_lite.task'), model);

  const apache = '/usr/share/common-licenses/Apache-2.0';
  writeFileSync(join(out, 'LICENSE'), existsSync(apache) ? readFileSync(apache) : 'Apache License, Version 2.0: https://www.apache.org/licenses/LICENSE-2.0\n');
  writeFileSync(join(out, 'NOTICE.md'), `# MediaPipe files (Apache License 2.0, Copyright Google LLC)

- vision_bundle.js, wasm/: @mediapipe/tasks-vision 1.0.1 (npm), unmodified.
- pose_landmarker_lite.task: MediaPipe Pose Landmarker Lite float16 v1, SHA-256 ${MODEL_SHA256}, unmodified.
  Model card: BlazePose GHUM 3D, licensed under Apache License, Version 2.0. Not for surveillance or identity recognition.

Placed by aerobeat-web-assembly design/theme-demo/mediapipe-assets.mjs. Git-ignored; regenerate, do not edit.
`);
  return out;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const target = resolve(process.argv[2] ?? join(here, 'aqua-360'));
  console.log(`MediaPipe files placed in ${await placeMediaPipeAssets(target)}`);
}
