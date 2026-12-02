// Checklist runner: fills in the theme kit common-issues checklist (plan 2026-12-01-theme-kit.md,
// section 4, 22 lines) for one theme, with evidence per line. Writes checklist.md and checklist.json.
//
//   node design/theme-pipeline/checklist.mjs --theme <theme-repo-dir> --manifest <theme.json> [options]
//     --pano FILE        the panorama (default: the manifest's quest-tier panorama, relative to the theme)
//     --url URL|DIR      page for the browser checks (default: the theme repo's demo, served locally)
//     --brief FILE       the theme brief (text scanned for blocked names)
//     --prompts F1,F2    prompt files (JSON or text) used to make the art (scanned for blocked names, "no people")
//     --out DIR          where to write (default: design/theme-pipeline/out/<theme id>)
//     --skip a,b         skip checks: crops, contrast, xr, budget, quest2 (their lines become "not-run")
//     --map id=a+b,...   passed to budget.mjs (scene entity names per manifest element)
//     --quest2-result F  use a quest2-frame.mjs JSON made on a GPU assigned by the Coordinator, for line 14
//   Exit 0 when no line is fail/not-run/no-verdict (manual lines are expected: the adversarial reviewer
//   judges them from the attached crops), 1 otherwise.
//
// Statuses: pass, fail (automatic check failed or its tool is missing), manual (needs the reviewer's
// eyes; crop sheets attached), no-verdict (the check ran but could not measure, e.g. no real GPU),
// not-run (skipped).
// Browser checks run one at a time under the shared lock (flock .browser.lock) when flock exists.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, resolve, relative, basename } from 'node:path';
import { here, projectsDir, arg } from './lib.mjs';

const themeDir = arg('--theme') && resolve(arg('--theme'));
const manifestPath = arg('--manifest') && resolve(arg('--manifest'));
if (!themeDir || !manifestPath) { console.error('usage: node checklist.mjs --theme <theme-repo-dir> --manifest <theme.json> [--pano F] [--url U] [--brief F] [--prompts F,F] [--out D] [--skip a,b]'); process.exit(2); }
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const outDir = resolve(arg('--out', join(here, 'out', manifest.id ?? basename(themeDir))));
mkdirSync(outDir, { recursive: true });
const skip = new Set((arg('--skip', '') || '').split(',').filter(Boolean));
const url = arg('--url') ? (/^https?:/.test(arg('--url')) ? arg('--url') : resolve(arg('--url'))) : themeDir;
const LOCK = join(projectsDir, '.browser.lock');
const hasFlock = spawnSync('sh', ['-c', 'command -v flock']).status === 0;
const python = process.env.THEME_PIPELINE_PYTHON ?? [join(projectsDir, '.theme-pipeline-venv/bin/python')].find(existsSync) ?? 'python3';
const rel = (p) => relative(outDir, p) || '.';

/** Runs a command (browser ones under the shared lock); returns {status, stdout, stderr}. */
function run(cmd, args, { cwd = here, browser = false, timeout = 1800000 } = {}) {
  const [c, a] = browser && hasFlock ? ['flock', [LOCK, cmd, ...args]] : [cmd, args];
  console.error(`$ ${[c, ...a].join(' ')}`);
  const r = spawnSync(c, a, { cwd, encoding: 'utf8', timeout, maxBuffer: 64 * 1024 * 1024 });
  return { status: r.status, stdout: r.stdout ?? '', stderr: (r.stderr ?? '') + (r.error ? String(r.error) : '') };
}
const tail = (s, n = 6) => s.trim().split('\n').slice(-n).join('\n');

// --- contract validator (when the contract can be imported) ---
let contract = null;
// The contract is on aerobeat-web-contracts main; the old theme-kit worktree is a fallback.
for (const p of ['../../../aerobeat-web-contracts/src/theme-kit-contracts.js', '../../../aerobeat-web-contracts-theme-kit/src/theme-kit-contracts.js']) {
  try { contract = await import(p); if (contract.themeKitProblems) break; contract = null; } catch { /* next */ }
}
const validator = contract ? contract.themeKitProblems(manifest) : null;
// Lines 17, 20, 21, 22 come straight from the validator: its problems about one top-level manifest field.
const fieldProblems = (field) => (validator ?? []).filter((p) => new RegExp(`^(missing key |unknown key )?${field}\\b`).test(p));
/** Pass when the validator reports no problem about `field`; fail (listing them) otherwise, or when the contract is missing. */
function fromValidator(field, passNote) {
  if (!contract) return { status: 'fail', note: 'contract not found (clone aerobeat-web-contracts next to aerobeat-web-assembly)' };
  const ps = fieldProblems(field);
  return ps.length ? { status: 'fail', note: `validator: ${ps.join('; ')}` } : { status: 'pass', note: passNote };
}

// --- 1, 3, 4, 8, 9, 12: crops and numbers ---
let crops = null;
const quest = (manifest.environment?.panorama ?? []).find((p) => p.tier === 'quest');
const pano = arg('--pano') ? resolve(arg('--pano')) : quest ? join(themeDir, quest.url) : null;
if (!skip.has('crops')) {
  if (!pano || !existsSync(pano)) crops = { error: `panorama not found: ${pano} (pass --pano)` };
  else {
    const r = run(python, [join(here, 'crops.py'), pano, join(outDir, 'pano')]);
    try { crops = JSON.parse(r.stdout.trim().split('\n').pop()); } catch { crops = { error: tail(r.stderr || r.stdout) }; }
  }
}
// 16, 18: the wrap joint as seen on the skybox (seamcheck.py: heading S, 30 deg FOV, pitch +15/0/-15)
// and the colour step across the joint per row band (CHECK when the step is over 2.5x its neighbours)
let seamcheck = null;
if (!skip.has('crops') && pano && existsSync(pano)) {
  const sheet = join(outDir, 'seam_sheet.jpg');
  const r = run(python, [join(here, 'seamcheck.py'), pano, sheet]);
  const bands = r.stdout.split('\n').filter((l) => l.startsWith('rows'));
  seamcheck = r.status === 0 ? { sheet, bands, check: bands.filter((l) => l.includes('CHECK')).map((l) => l.replace(/\s+/g, ' ').trim()) } : { error: tail(r.stderr || r.stdout) };
}
const sheets = crops?.sheets ? { crops: crops.sheets[0], floor: crops.sheets[1], seam: crops.sheets[2], sky: crops.sheets[3] } : {};
const sheetLinks = (...k) => k.map((x) => sheets[x]).filter(Boolean);

// --- 7, 9: text scans of brief, prompts, manifest ---
const texts = [['manifest', JSON.stringify(manifest)]];
if (arg('--brief')) texts.push([arg('--brief'), readFileSync(arg('--brief'), 'utf8')]);
const promptFiles = (arg('--prompts', '') || '').split(',').filter(Boolean);
const prompts = [];
for (const f of promptFiles) {
  const s = readFileSync(f, 'utf8');
  texts.push([f, s]);
  // every "prompt" string in a JSON prompt file, or the whole file as one prompt
  const found = [...s.matchAll(/"(?:prompt|style|negative[_a-z]*)"\s*:\s*"((?:[^"\\]|\\.)*)"/gi)].map((m) => m[1]);
  if (found.length) prompts.push(...found.map((p) => ({ file: f, p }))); else prompts.push({ file: f, p: s });
}
const LOCAL_BLOCK = ['trademark', '™', '®'];   // extra words beyond the contract seed list
const blocked = [];
for (const [where, s] of texts) {
  const words = contract?.themeKitBlockedNames ? contract.themeKitBlockedNames(s) : [];
  for (const w of LOCAL_BLOCK) if (s.toLowerCase().includes(w)) words.push(w);
  for (const w of words) blocked.push(`${where}: "${w}"`);
}
const promptsNoPeople = prompts.filter((x) => !/no (people|person|humans)|without (people|humans)/i.test(x.p));
// 15: no humans or animals. Every prompt says "no people" and "no animals"; no brief/prompt/manifest text asks
// for one (negated mentions such as "no people, no birds" are removed first); no scene entity is named like one.
const LIVING = ['person', 'people', 'human', 'humans', 'man', 'men', 'woman', 'women', 'child', 'children', 'kid', 'kids', 'crowd',
  'couple', 'figure', 'figures', 'silhouette', 'skier', 'skater', 'santa', 'elf', 'elves', 'snowman', 'animal', 'animals',
  'creature', 'creatures', 'dog', 'cat', 'bird', 'birds', 'deer', 'reindeer', 'horse', 'fish', 'duck', 'swan', 'gull', 'seagull', 'squirrel',
  'owl', 'fox', 'rabbit', 'bear', 'penguin', 'butterfly', 'butterflies', 'insect'];
const livingRe = new RegExp(`\\b(${LIVING.join("|")})s?\\b`, "gi");
const stripNegated = (t) => t.replace(/\b(no|without|not any|never)\s+[a-z-]+(\s*(,|and|or|nor)\s*(no\s+)?[a-z-]+)*/gi, ' ');
const livingText = [];
for (const [where, t] of texts) for (const m of new Set((stripNegated(t).match(livingRe) ?? []).map((w) => w.toLowerCase()))) livingText.push(`${where}: "${m}"`);
const promptsNoAnimals = prompts.filter((x) => !/no (animals|creatures)|without (animals|creatures)/i.test(x.p));

// --- browser checks ---
const results = {};
if (!skip.has('contrast')) {
  if (!existsSync(join(themeDir, 'tools/contrast.mjs'))) results.contrast = { status: 'fail', note: 'theme repo has no tools/contrast.mjs' };
  else {
    const r = run('node', ['tools/contrast.mjs'], { cwd: themeDir, browser: true });
    results.contrast = { status: r.status === 0 ? 'pass' : 'fail', note: tail(r.stdout, 3), evidence: [join(themeDir, 'shots/contrast.md'), join(themeDir, 'shots/contrast')] };
  }
}
if (!skip.has('xr')) {
  if (!existsSync(join(themeDir, 'tools/xr.mjs'))) results.xr = { status: 'fail', note: 'theme repo has no tools/xr.mjs' };
  else {
    const r = run('node', ['tools/xr.mjs', ...(arg('--url') ? [arg('--url')] : [])], { cwd: themeDir, browser: true });
    const fails = r.stdout.split('\n').filter((l) => l.startsWith('FAIL'));
    const shots = existsSync(join(themeDir, 'shots')) ? readdirSync(join(themeDir, 'shots')).filter((f) => /^xr-2-look-/.test(f)).map((f) => join(themeDir, 'shots', f)) : [];
    results.xr = { status: r.status === 0 ? 'pass' : 'fail', note: fails.length ? fails.join('; ') : `${r.stdout.split('\n').filter((l) => l.startsWith('OK')).length} asserts OK`, evidence: shots };
  }
}
if (!skip.has('budget')) {
  const out = join(outDir, 'budget.json');
  const r = run('node', [join(here, 'budget.mjs'), manifestPath, url, '--assets', themeDir, '--out', out, ...(arg('--map') ? ['--map', arg('--map')] : [])], { browser: true });
  results.budget = { status: r.status === 0 ? 'pass' : r.status === 1 ? 'fail' : 'fail', note: tail(r.stderr, 1), evidence: [out] };
}
if (arg('--quest2-result')) {             // a gate result from the GPU machine the Coordinator assigned, when this host has no GPU
  const f = resolve(arg('--quest2-result')), q = JSON.parse(readFileSync(f, 'utf8'));
  results.quest2 = { status: q.pass === true ? 'pass' : q.pass === false ? 'fail' : 'no-verdict',
    note: `${q.host ?? '?'} ${q.renderer ?? ''}: frame p95 ${q.frameMs} ms (cpu ${q.cpuMs}, gpu scaled ${q.gpuMsScaled}) vs ${q.budgetMs} ms`, evidence: [f] };
} else if (!skip.has('quest2')) {
  const out = join(outDir, 'quest2-frame.json');
  const r = run('node', [join(here, 'quest2-frame.mjs'), url, '--out', out], { browser: true });
  results.quest2 = { status: r.status === 0 ? 'pass' : r.status === 3 ? 'no-verdict' : 'fail', note: tail(r.stderr, 1), evidence: [out] };
}
const notRun = (k) => ({ status: 'not-run', note: `skipped (--skip ${k})` });
let livingEntities = [];
try { livingEntities = Object.keys(JSON.parse(readFileSync(join(outDir, 'budget.json'), 'utf8')).detail.sceneryByEntity).filter((n) => n.split(/[^a-z]+/i).some((w) => LIVING.includes(w.toLowerCase()))); } catch { /* budget not run */ }

// --- the 22 lines ---
const cropNote = crops?.error ? `crops failed: ${crops.error}` : null;
const visual = (note, ev) => cropNote ? { status: 'fail', note: cropNote } : { status: 'manual', note, evidence: ev };
const moving = (manifest.elements ?? []).filter((e) => e.moves);
const movingSky = moving.filter((e) => e.placement === 'skybox');
const floorGeometry = (manifest.elements ?? []).some((e) => e.placement === 'geometry' && /ground|floor|y\s*=\s*0/i.test(e.anchor ?? ''));
const vrShots = results.xr?.evidence ?? [];
let seam;
if (skip.has('crops')) seam = notRun('crops');
else if (crops?.error) seam = { status: 'fail', note: cropNote };
else {
  const seamOk = crops.seamEdge <= crops.seamInner * 1.1, zenithOk = crops.poleTopStd <= 4, nadirOk = crops.poleBottomStd <= 4 || floorGeometry;
  seam = { status: seamOk && zenithOk && nadirOk ? 'pass' : 'fail',
    note: `seam step ${crops.seamEdge} vs inside detail ${crops.seamInner} (needs <= 1.1x: ${seamOk ? 'ok' : 'too strong'}); zenith row spread ${crops.poleTopStd} (needs <= 4: ${zenithOk ? 'ok' : 'smeared'}); nadir row spread ${crops.poleBottomStd}, ${floorGeometry ? 'hidden by floor geometry' : 'no floor geometry in elements'} (${nadirOk ? 'ok' : 'visible'})`,
    evidence: sheetLinks('seam', 'crops') };
}
const lines = [
  [1, 'Unrelated regions blend together in the panorama', skip.has('crops') ? notRun('crops') : visual('Reviewer: check every join in the 10-direction sheet for hard edges, invented ponds, objects cut in half.', sheetLinks('crops'))],
  [2, 'Menu text contrast against the real background', results.contrast ?? notRun('contrast')],
  [3, 'Painted objects that should move', skip.has('crops') ? notRun('crops') : visual(`Reviewer: look for painted copies of the moving elements: ${moving.map((e) => e.id).join(', ') || 'none listed'}.`, sheetLinks('crops'))],
  [4, 'Floors smeared with non-floor content', skip.has('crops') ? notRun('crops') : visual('Reviewer: the floor sheet (8 headings 45 deg down, plus straight down) must show one floor material.', sheetLinks('floor', 'crops'))],
  [5, 'Effects floating off their surfaces', skip.has('crops') ? notRun('crops') : visual(`Reviewer: each effect sits on its anchor: ${moving.map((e) => `${e.id} @ ${e.anchor}`).join('; ') || 'none listed'}.`, [...sheetLinks('crops'), ...vrShots])],
  [6, 'VR scale and height', results.xr ?? notRun('xr')],
  [7, 'Trademarks and real names', { status: blocked.length ? 'fail' : 'pass',
    note: blocked.length ? `blocked names: ${blocked.join('; ')}` : `text scan clean (${texts.map(([w]) => w).join(', ')}; ${contract ? 'contract blocklist' : 'NO contract blocklist found'} + ${LOCAL_BLOCK.length} local words). Reviewer still checks images for logos, characters, real landmarks and people.`,
    evidence: sheetLinks('crops') }],
  [8, 'Seam and poles', seam],
  [9, 'People or creatures the brief did not ask for', skip.has('crops') ? notRun('crops') : visual(
    `Reviewer: look for people and animals in every crop. ${promptFiles.length ? `${promptsNoPeople.length} of ${prompts.length} prompts lack "no people"${promptsNoPeople.length ? ' (add it)' : ''}.` : 'No prompt files given (--prompts).'}` +
    `${(manifest.elements ?? []).some((e) => ['person', 'human', 'animal', 'creature'].includes(String(e.kind).toLowerCase())) ? ' Manifest lists a person/animal element.' : ''}`, sheetLinks('crops'))],
  [10, 'Over budget on Quest 2', results.budget ?? notRun('budget')],
  [11, 'Verbs reach menu targets, or menu targets miss input', { status: 'manual', note: `End-to-end test presses each verb (${(manifest.verbs ?? []).map((v) => v.name).join(', ') || 'none'}) next to and over each target; attach its result. Not run by this script.` }],
  [12, 'Moving thing baked into the skybox', { status: movingSky.length || (validator?.some((p) => p.includes('skybox'))) ? 'fail' : 'pass',
    note: `${moving.length} moving elements, ${movingSky.length} in the skybox${movingSky.length ? ': ' + movingSky.map((e) => e.id).join(', ') : ''}. Reviewer checks the crops for painted copies (line 3).`, evidence: sheetLinks('crops') }],
  [13, 'Panorama viewpoint height or scale does not match the athlete', manifest.viewpoint ? { status: 'manual',
    note: `Recorded: panorama camera ${manifest.viewpoint.panoramaEyeHeight} m vs athlete eye 1.6 m; ${manifest.viewpoint.scale} Reviewer: check horizon and near-ground scale in the VR shots.`, evidence: vrShots } : { status: 'fail', note: 'manifest has no viewpoint' }],
  [14, 'Frame time over budget on emulated Quest 2', results.quest2 ?? notRun('quest2')],
  [15, 'Humans or animals anywhere (painted or modelled)', (() => {
    const forbidden = (manifest.elements ?? []).filter((e) => ['person', 'human', 'animal', 'creature'].includes(String(e.kind).toLowerCase())).map((e) => e.id);
    const problems = [
      forbidden.length && `manifest elements of a person/animal kind: ${forbidden.join(', ')}`,
      livingText.length && `text asks for living things: ${livingText.join('; ')}`,
      livingEntities.length && `scene entities named like animals/people: ${livingEntities.join(', ')}`,
      promptFiles.length && (promptsNoPeople.length || promptsNoAnimals.length) && `${promptsNoPeople.length} of ${prompts.length} prompts lack "no people", ${promptsNoAnimals.length} lack "no animals"`,
      !promptFiles.length && 'no prompt files given (--prompts)',
    ].filter(Boolean);
    return { status: problems.length ? 'fail' : skip.has('crops') ? 'not-run' : 'manual',
      note: (problems.length ? problems.join('. ') + '. ' : 'Text, manifest and scene-entity scans clean. ') + 'Reviewer: look for people, faces, figures, animals, birds and fish in every crop and VR shot, however small or distant.',
      evidence: [...sheetLinks('crops', 'floor'), ...vrShots] };
  })()],
  [16, 'Smear at the equirect wrap seam once on the skybox', skip.has('crops') ? notRun('crops') : seamcheck?.sheet ? { status: 'manual',
    note: `Reviewer: the joint at heading S (bearing 180, where the panorama's left and right edges meet), 30 deg FOV, pitch +15/0/-15: look for smeared trees, clouds or ground. Joint step per row band: ${seamcheck.check.length ? 'CHECK in ' + seamcheck.check.join('; ') : 'no band over 2.5x its neighbours'}.`,
    evidence: [seamcheck.sheet, ...sheetLinks('seam')] } : { status: 'fail', note: `seamcheck.py failed: ${seamcheck?.error ?? 'panorama not found'}` }],
  [17, 'Gameplay HUD parts missing or unstyled', fromValidator('hud',
    `validator: hud styles all ${contract?.themeKitHudParts?.length ?? '?'} contract parts (${(contract?.themeKitHudParts ?? []).join(', ')}), every slot and state valid. Screenshot of the HUD panel, level indicator and end card in the theme: not captured by this script; attach it from the gameplay E2E.`)],
  [18, 'Seam shows duplicated/cloned objects or patch rectangles', skip.has('crops') ? notRun('crops') : seamcheck?.sheet ? { status: 'manual',
    note: `Reviewer: in the seam sheet, look for duplicated or cloned objects (the same tree or cloud on both sides of the joint) and patch rectangles (a block of different texture or sharpness). A bad seam is fixed only by re-outpainting with the wrap-aware 360 LoRA, never by clone or patch.${seamcheck.check.length ? ' Bands flagged CHECK: ' + seamcheck.check.length + '.' : ''}`,
    evidence: [seamcheck.sheet] } : { status: 'fail', note: `seamcheck.py failed: ${seamcheck?.error ?? 'panorama not found'}` }],
  [19, 'Cloud and sky type changes between horizon and zenith', skip.has('crops') ? notRun('crops') : visual('Reviewer: in the sky sheet, read each column from the horizon (+10) through +45 and +60 to UP: the same cloud and sky type all the way up (no cirrus fan at the zenith over cumulus, no swirl or radial streaks, no change of cloud scale or colour).', sheetLinks('sky', 'crops'))],
  [20, 'Theme changes gameplay shapes, or sets colours beyond noteColors/playfieldColor', fromValidator('gameplay',
    `validator: gameplay sets only ${(contract?.themeKitGameplayKeys ?? ['noteColors', 'playfieldColor']).join(' and ')} (left ${manifest.gameplay?.noteColors?.left}, right ${manifest.gameplay?.noteColors?.right}, playfield ${manifest.gameplay?.playfieldColor}).`)],
  [21, 'No floor, floor rotates, or the playfield track does not run onto the floor', fromValidator('floor',
    `validator: floor "${manifest.floor?.elementId}" (${manifest.floor?.shape}, radius ${manifest.floor?.radius} m, top ${manifest.floor?.topHeight} m) is geometry, never rotates, track joins at north (${manifest.floor?.trackJoin?.width} m wide). Reviewer: VR screenshot looking down the track at the floor join (theme tools/floor-shots.mjs).`)],
  [22, 'No preview image, or preview not representative (wrong theme, menu missing)', fromValidator('preview',
    `validator: preview ${manifest.preview?.url} (${manifest.preview?.width}x${manifest.preview?.height}, ${manifest.preview?.bytes} bytes) within limits and listed in assets as core with the same bytes and hash. Reviewer: compare it with a real capture of the theme.`)],
];

const bad = lines.filter(([, , r]) => ['fail', 'not-run', 'no-verdict'].includes(r.status));
const result = {
  tool: 'checklist', theme: manifest.id, themeDir, manifest: manifestPath, url, generated: new Date().toISOString(),
  validator: validator === null ? 'contract not found' : validator.length ? validator : 'valid',
  crops, seamcheck, lines: lines.map(([n, issue, r]) => ({ line: n, issue, status: r.status, note: r.note ?? '', evidence: r.evidence ?? [] })),
  summary: Object.fromEntries(['pass', 'fail', 'manual', 'no-verdict', 'not-run'].map((s) => [s, lines.filter(([, , r]) => r.status === s).length])),
  ready: bad.length === 0,
};
writeFileSync(join(outDir, 'checklist.json'), JSON.stringify(result, null, 1) + '\n');
const cell = (s) => String(s).replace(/\|/g, '/').replace(/\n/g, ' ');
const md = [
  `# Checklist: ${manifest.name ?? manifest.id}`, '',
  `Generated ${result.generated} by \`design/theme-pipeline/checklist.mjs\` from \`${manifestPath}\`.`,
  `Manifest validator: ${Array.isArray(result.validator) ? '**' + result.validator.length + ' problems**: ' + result.validator.join('; ') : result.validator}.`,
  `Summary: ${Object.entries(result.summary).map(([k, v]) => `${v} ${k}`).join(', ')}. ${result.ready ? 'No automatic line failed; the manual lines go to the adversarial reviewer (reviewer-prompt.md).' : '**Not ready**: fix the fail / no-verdict / not-run lines first.'}`,
  '', '| # | Issue | Status | Evidence | Note |', '|---|---|---|---|---|',
  ...result.lines.map((l) => `| ${l.line} | ${l.issue} | ${l.status === 'pass' ? 'pass' : '**' + l.status + '**'} | ${l.evidence.map((e) => `[${basename(e)}](${rel(e)})`).join('<br>') || '-'} | ${cell(l.note)} |`),
  '',
].join('\n');
writeFileSync(join(outDir, 'checklist.md'), md);
console.log(md);
console.error(`written: ${join(outDir, 'checklist.md')} and checklist.json`);
process.exit(result.ready ? 0 : 1);
