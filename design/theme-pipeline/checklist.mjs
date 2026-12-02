// Checklist runner: fills in the theme kit common-issues checklist (plan 2026-12-01-theme-kit.md,
// section 4, 25 lines) for one theme, with evidence per line. Writes checklist.md and checklist.json.
//
//   node design/theme-pipeline/checklist.mjs --theme <theme-repo-dir> --manifest <theme.json> [options]
//     --pano FILE        the panorama (default: the manifest's quest-tier panorama, relative to the theme)
//     --url URL|DIR      page for the browser checks (default: the theme repo's demo, served locally)
//     --brief FILE       the theme brief (text scanned for blocked names)
//     --prompts F1,F2    prompt files (JSON or text) used to make the art (scanned for blocked names, "no people")
//     --out DIR          where to write (default: design/theme-pipeline/out/<theme id>)
//     --skip a,b         skip checks: crops, contrast, xr, budget, quest2, text (their lines become "not-run")
//     --map id=a+b,...   passed to budget.mjs (scene entity names per manifest element)
//     --quest2-result F  use a quest2-frame.mjs JSON made on a GPU assigned by the Coordinator, for line 14
//     --e2e-result F     the e2e.json written by theme-e2e.mjs (step 8), for line 11 (without it line 11 is manual)
//   Exit 0 when no line is fail/not-run/no-verdict (manual lines are expected: the adversarial reviewer
//   judges them from the attached crops), 1 otherwise, 2 when it cannot run (missing or broken input, a crash).
//
//   node design/theme-pipeline/checklist.mjs --scan --brief brief.md [--prompts F1,F2]
//     Step 1 scan, before any theme repo or theme.json exists: rows 7 (blocked names) and 15 (living
//     things, prompts missing "no people"/"no animals") over the given text only. Exit 0 clean, 1 hits, 2 bad input.
//
// Statuses: pass, fail (automatic check failed or its tool is missing), manual (needs the reviewer's
// eyes; crop sheets attached), no-verdict (the check ran but could not measure, e.g. no real GPU),
// not-run (skipped).
// Browser checks run one at a time under the shared lock (flock .browser.lock) when flock exists. Do not wrap
// this script in flock: it locks each browser check itself. If it is wrapped anyway (or run from a tool that
// holds the lock), it notices and does not lock again, so it cannot deadlock on itself.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, resolve, relative, basename } from 'node:path';
import { here, projectsDir, arg, browserLock, browserLockHeld } from './lib.mjs';
import { overflowProblems, droppedWithoutEllipsis, cutLines, backing, cornersOutside, rowsOf, twoRowCoverage, PADDING_PX } from './textcheck.mjs';

// --- negation-aware text scans (lines 7 and 15) ---
// A word is not a hit when a negation ("no", "not", "without", "never", "avoid", "exclude", "free of") comes before
// it in the same clause, within 6 words, or opens a comma list that runs up to it ("no trademarks, brands, people or
// animals"). Clauses end at . ; : ! ? newlines, brackets and quotes; a list item that starts with an article
// ("no clouds, a deer") or "but" ends the negation.
const NEGATIONS = new Set(['no', 'not', 'without', 'never', 'avoid', 'avoiding', 'exclude', 'excluding', 'freeof', 'nor', 'none']);
const LIST_BREAK = new Set(['a', 'an', 'the', 'one', 'two', 'some', 'this', 'that', 'these', 'those', 'there', 'with', 'its', 'their']);
const MAX_GAP = 6, MAX_ITEM = 4;
/** True when the hit at `index` in `text` sits inside a negation. */
export function isNegated(text, index) {
  const start = Math.max(...[...'.;:!?\n\r()[]{}"'].map((c) => text.lastIndexOf(c, index - 1)));
  const tokens = text.slice(start + 1, index).toLowerCase().replace(/\bfree\s+of\b/g, ' freeof ').match(/[a-z0-9'’-]+|,/g) ?? [];
  // Walk back from the hit. An article or "with" in the stretch means a new, un-negated phrase started.
  let words = 0, itemWords = 0, crossedComma = false;
  for (let i = tokens.length - 1; i >= 0; i--) {
    const t = tokens[i];
    if (t === ',') {
      if (itemWords > MAX_ITEM) return false;
      crossedComma = true; itemWords = 0;
    } else if (NEGATIONS.has(t)) {
      return crossedComma ? itemWords <= MAX_ITEM : words <= MAX_GAP;
    } else if (t === 'but' || LIST_BREAK.has(t)) return false;
    else { words++; itemWords++; }
  }
  return false;
}
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Blocked names (`candidates`) with at least one occurrence in `text` that is not negated. */
export function blockedHits(text, candidates) {
  return [...new Set(candidates)].filter((w) => {
    const body = w.split(/[^a-z0-9™®]+/i).filter(Boolean).map(escapeRe).join('[^a-z0-9]+');
    const re = new RegExp(`${/^[a-z0-9]/i.test(w) ? '\\b' : ''}${body}`, 'gi');
    return [...text.matchAll(re)].some((m) => !isNegated(text, m.index));
  });
}
// 15: living things a text asks for.
const LIVING = ['person', 'people', 'human', 'humans', 'man', 'men', 'woman', 'women', 'child', 'children', 'kid', 'kids', 'crowd',
  'couple', 'figure', 'figures', 'silhouette', 'skier', 'skater', 'santa', 'elf', 'elves', 'snowman', 'animal', 'animals',
  'creature', 'creatures', 'dog', 'cat', 'bird', 'birds', 'deer', 'reindeer', 'horse', 'fish', 'duck', 'swan', 'gull', 'seagull', 'squirrel',
  'owl', 'fox', 'rabbit', 'bear', 'penguin', 'butterfly', 'butterflies', 'insect'];
const livingRe = new RegExp(`\\b(${LIVING.join('|')})s?\\b`, 'gi');
// "from a standing person's height / eye level" places the camera; it does not paint a person.
const viewpointAfter = /^['’]s\s+(height|eye[- ]?level|eye[- ]?height|eyes?|point of view|viewpoint|perspective)\b/i;
/** Living-thing words in `text` that are neither negated nor a camera-height phrase. */
export function livingHits(text) {
  const hits = new Set();
  for (const m of text.matchAll(livingRe)) {
    if (isNegated(text, m.index) || viewpointAfter.test(text.slice(m.index + m[0].length))) continue;
    hits.add(m[0].toLowerCase());
  }
  return [...hits];
}
/** The prompts a file really sends: in JSON, every *prompt string plus the style that applies to it (as klein360.py does). */
export function effectivePrompts(s) {
  let json;
  try { json = JSON.parse(s); } catch { /* not JSON */ }
  const out = [];
  const walk = (o, style) => {
    if (Array.isArray(o)) { o.forEach((v) => walk(v, style)); return; }
    if (!o || typeof o !== 'object') return;
    const st = typeof o.style === 'string' ? o.style : style;
    for (const [k, v] of Object.entries(o)) {
      if (typeof v === 'string' && /prompt$/i.test(k) && !/negative/i.test(k)) out.push(st ? `${v} ${st}` : v);
      else if (v && typeof v === 'object') walk(v, st);
    }
  };
  if (json !== undefined) walk(json, '');
  if (out.length) return out;
  const found = [...s.matchAll(/"(?:prompt|style)"\s*:\s*"((?:[^"\\]|\\.)*)"/gi)].map((m) => m[1]);
  return found.length ? found : [s];
}

if (process.argv.includes('--selftest')) {
  const cases = [
    // [kind, text, expected hits]
    ['living', 'no people', []], ['living', 'no person', []], ['living', 'No animals.', []], ['living', 'no birds', []],
    ['living', 'without people', []], ['living', 'no people, animals, birds', []], ['living', 'free of people', []],
    ['living', 'avoid animals', []], ['living', 'never any people near the tree', []], ['living', 'exclude all birds', []],
    ['living', 'Generic: no trademarks, brands, named characters, real landmarks, people or animals.', []],
    ['living', 'No falling snow, no smoke, no people, no animals, no birds, no text.', []],
    ['living', 'Photographed at eye level from a standing person\'s height, camera level.', []],
    ['living', 'a person walking', ['person']], ['living', 'a deer by the frozen pond', ['deer']],
    ['living', 'No smoke, a deer by the pond', ['deer']], ['living', 'No snow. A person walks the path', ['person']],
    ['living', 'no clouds but a flock of birds', ['birds']], ['living', 'Rudolph the red-nosed reindeer', ['reindeer']],
    ['living', 'snowy hills with no lights in the forest and a fox at the edge of the long frozen creek', ['fox']],
    ['blocked', 'no trademarks', []], ['blocked', 'NO trademarks, brands, named characters', []],
    ['blocked', 'Christmas week. Generic: no trademarks, brands, named characters, real landmarks, people or animals.', []],
    ['blocked', 'no Rudolph, no logos', []],
    ['blocked', 'Rudolph pulls the sleigh', ['rudolph']], ['blocked', 'a trademark on the sign', ['trademark']],
    ['blocked', 'Snowy Brand™ cocoa', ['™']], ['blocked', 'no logos. Rudolph on the roof', ['rudolph']],
  ];
  let failed = 0;
  for (const [kind, text, want] of cases) {
    const got = kind === 'living' ? livingHits(text) : blockedHits(text, ['rudolph', 'trademark', '™', '®']);
    const ok = JSON.stringify([...got].sort()) === JSON.stringify([...want].sort());
    if (!ok) failed++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${kind} ${JSON.stringify(text)} -> ${JSON.stringify(got)}${ok ? '' : ` (want ${JSON.stringify(want)})`}`);
  }
  const ep = effectivePrompts(JSON.stringify({ style: 'No people, no animals.', views: { N: { prompt: 'A tree.' } }, pano_prompt: 'A village.' }));
  const epOk = ep.length === 2 && ep.every((p) => p.endsWith('No people, no animals.'));
  if (!epOk) failed++;
  console.log(`${epOk ? 'ok  ' : 'FAIL'} effectivePrompts joins each prompt with its style -> ${JSON.stringify(ep)}`);
  // overflow math (line 24), menu-layouts kit.js rules: a recorded fillText as textcheck.mjs stores it
  // (x, alphabetic baseline ya, advance width, font size; T is the context transform; cw/ch the canvas in px)
  const R = (o) => ({ x: 100, ya: 50, align: 'left', width: 80, size: 20, maxWidth: null, T: [1, 0, 0, 1, 0, 0], cw: 400, ch: 200, round: false, ...o });
  const ov = [
    ['fits', R({}), 0],
    ['squeezed by maxWidth', R({ maxWidth: 60 }), 1],
    ['maxWidth within 0.5 px', R({ maxWidth: 79.6 }), 0],
    ['past the right edge', R({ x: 350 }), 1],
    ['0.5 px over is tolerated', R({ x: 320.4 }), 0],
    ['0.6 px over is not', R({ x: 320.6 }), 1],
    ['centred past the left edge', R({ x: 30, align: 'center' }), 1],
    ['right-aligned inside', R({ x: 390, align: 'right' }), 0],
    ['end-aligned past the left edge', R({ x: 60, align: 'end' }), 1],
    ['above the top (size*0.8)', R({ ya: 15.4 }), 1],
    ['top exactly 0.5 px over is tolerated', R({ ya: 15.5 }), 0],
    ['top just inside', R({ ya: 16 }), 0],
    ['below the bottom (size*0.25)', R({ ya: 195.6 }), 1],
    ['2x canvas, text fits in design px', R({ x: 100, T: [2, 0, 0, 2, 0, 0], cw: 800, ch: 400 }), 0],
    ['2x canvas, past the right edge', R({ x: 330, T: [2, 0, 0, 2, 0, 0], cw: 800, ch: 400 }), 1],
    ['translated off the canvas', R({ T: [1, 0, 0, 1, 300, 0] }), 1],
    ['squeezed and off the edge', R({ x: 380, maxWidth: 50 }), 2],
    ['disc: centred label inside', R({ x: 86, ya: 90, align: 'center', width: 100, size: 24, cw: 172, ch: 172, round: true }), 0],
    ['disc: wide label out of the disc', R({ x: 86, ya: 90, align: 'center', width: 166, size: 24, cw: 172, ch: 172, round: true }), 1],
    ['disc: label low in the disc', R({ x: 86, ya: 160, align: 'center', width: 60, size: 24, cw: 172, ch: 172, round: true }), 1],
    ['same label on a square plate', R({ x: 86, ya: 90, align: 'center', width: 166, size: 24, cw: 172, ch: 172, round: false }), 0],
  ];
  for (const [name, r, want] of ov) {
    const got = overflowProblems(r).length, ok = got === want;
    if (!ok) failed++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} overflow ${name} -> ${got} problems${ok ? '' : ` (want ${want})`}`);
  }
  const dr = [
    ['ellipsis kept', ['Supercalifr…'], ['Supercalifragilistic', 'Supercalifr…'], 0],
    ['cut without ellipsis', ['Supercalifr'], ['Supercalifragilistic'], 1],
    ['word wrap continues', ['The Longest', 'Song Title'], ['The Longest Song Title', 'The Longest'], 0],
    ['wrap continues into an ellipsised line', ['The Longest', 'Song Ti…'], ['The Longest Song Title Ever', 'Song Ti…'], 0],
    ['three dots count as an ellipsis', ['Long Tit...'], ['Long Title'], 0],
    ['whole string drawn', ['Short'], ['Short'], 0],
    ['last wrap line cut without ellipsis', ['The Longest', 'Song'], ['The Longest Song', 'Song Title', 'The Longest Song Title'], 1],
    ['wrap candidate measured, rest on the next line', ['The Longest', 'Song Title'], ['The Longest Song', 'The Longest Song Title'], 0],
    ['another string drawn after a cut line', ['Supercalifr', '13 songs'], ['Supercalifragilistic', '13 songs'], 1],
  ];
  for (const [name, drawn, measured, want] of dr) {
    const got = droppedWithoutEllipsis(drawn, measured).length, ok = got === want;
    if (!ok) failed++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} truncation ${name} -> ${got} dropped${ok ? '' : ` (want ${want})`}`);
  }
  const cu = [
    ['ellipsised cut', ['Supercalifr…'], ['Supercalifragilistic', 'Supercalifr…'], 1],
    ['three-dot cut', ['Long Tit...'], ['Long Title'], 1],
    ['uncut label', ['Short'], ['Short'], 0],
    ['content that ends in an ellipsis', ['Wait for it…'], ['Wait for it…'], 0],
    ['last wrap line ellipsised', ['The Longest', 'Song Ti…'], ['The Longest Song Title Ever', 'Song Title Ever…', 'Song Ti…'], 1],
  ];
  for (const [name, drawn, measured, want] of cu) {
    const got = cutLines(drawn, measured).length, ok = got === want;
    if (!ok) failed++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} cut ${name} -> ${got} cut${ok ? '' : ` (want ${want})`}`);
  }
  // backing (line 23): pixel counts under a text box before it is drawn
  const bk = [
    [{ total: 100, inside: 100, fill: 100, image: 0 }, 'backed'], [{ total: 100, inside: 100, fill: 99, image: 1 }, 'backed'],
    [{ total: 100, inside: 100, fill: 0, image: 90 }, 'on-image'], [{ total: 100, inside: 100, fill: 10, image: 0 }, 'clear'],
    [{ total: 100, inside: 60, fill: 60, image: 0 }, 'off-canvas'], [{ total: 0, inside: 0, fill: 0, image: 0 }, 'unknown'],
  ];
  for (const [u, want] of bk) {
    const got = backing(u), ok = got === want;
    if (!ok) failed++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} backing ${JSON.stringify(u)} -> ${got}${ok ? '' : ` (want ${want})`}`);
  }
  const sq = [[0, 0], [100, 0], [100, 50], [0, 50]];
  const pc = [[{ left: 10, top: 10, right: 90, bottom: 40 }, 0], [{ left: 80, top: 10, right: 120, bottom: 40 }, 2], [{ left: -5, top: -5, right: 105, bottom: 55 }, 4]];
  for (const [rect, want] of pc) {
    const got = cornersOutside(rect, sq).length, ok = got === want;
    if (!ok) failed++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} panel outline ${JSON.stringify(rect)} -> ${got} corners outside${ok ? '' : ` (want ${want})`}`);
  }
  // inner padding (line 24): a panel 0..200 x 0..100; line 23's outline sits 4 px outside it, the padding outline
  // PADDING_PX inside. A text 6 px from the edge passes line 23 and fails padding; 8 px or more passes both.
  const box = (o) => [[-o, -o], [200 + o, -o], [200 + o, 100 + o], [-o, 100 + o]];
  const outer = box(4), inner = box(-PADDING_PX);
  const pd = [
    ['6 px from the left edge: line 23 ok', { left: 6, top: 30, right: 120, bottom: 50 }, outer, 0],
    ['6 px from the left edge: padding fails', { left: 6, top: 30, right: 120, bottom: 50 }, inner, 2],
    ['8.5 px in on every side: padding ok', { left: 8.5, top: 8.5, right: 191.5, bottom: 91.5 }, inner, 0],
    ['7.5 px from the bottom: padding fails', { left: 20, top: 60, right: 120, bottom: 92.5 }, inner, 2],
    ['past the edge: both fail', { left: -6, top: 30, right: 120, bottom: 50 }, outer, 2],
  ];
  for (const [name, rect, poly, want] of pd) {
    const got = cornersOutside(rect, poly).length, ok = got === want;
    if (!ok) failed++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} padding ${name} -> ${got} corners outside${ok ? '' : ` (want ${want})`}`);
  }
  // two rows (line 24): how a string is drawn on a canvas, and per-panel coverage
  const S2 = 'Snow Day Cardio With Friends';
  const rw = [
    ['two complete rows', ['Snow Day Cardio', 'With Friends', '12 songs'], S2, { rows: 2, complete: true }],
    ['one row', ['Snow Day Cardio With Friends'], S2, { rows: 1, complete: true }],
    ['three rows', ['Snow Day', 'Cardio With', 'Friends'], S2, { rows: 3, complete: true }],
    ['cut on row two', ['Snow Day Cardio', 'With Fri…'], S2, { rows: 2, complete: false }],
    ['cut on row one', ['Snow Day Car…'], S2, { rows: 1, complete: false }],
    ['rows after another label', ['Today', 'Snow Day Cardio', 'With Friends'], S2, { rows: 2, complete: true }],
    ['not drawn', ['Holiday Mix'], S2, null],
    ['extra spaces', ['Snow  Day Cardio ', ' With Friends'], S2, { rows: 2, complete: true }],
  ];
  for (const [name, drawn, str, want] of rw) {
    const got = rowsOf(drawn, str), ok = JSON.stringify(got) === JSON.stringify(want);
    if (!ok) failed++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} rows ${name} -> ${JSON.stringify(got)}${ok ? '' : ` (want ${JSON.stringify(want)})`}`);
  }
  const cv = twoRowCoverage(['A b', 'C d', 'E f', 'G h'], [
    { string: 'A b', rows: 2, complete: true, targets: ['hero'] },
    { string: 'C d', rows: 1, complete: true, targets: ['rec-1'] },
    { string: 'E f', rows: 2, complete: false, targets: ['rec-2'] },
    { string: 'A b', rows: 2, complete: true, targets: ['rec-3'] },
  ], ['hero', 'rec-1', 'rec-2', 'rec-3']);
  const cvOk = JSON.stringify(cv.perTarget) === JSON.stringify({ hero: 1, 'rec-1': 0, 'rec-2': 0, 'rec-3': 1 })
    && JSON.stringify(cv.uncovered) === JSON.stringify(['rec-1', 'rec-2']) && cv.cut.length === 1 && cv.otherRows.length === 1
    && JSON.stringify(cv.missing) === JSON.stringify(['G h']);
  if (!cvOk) failed++;
  console.log(`${cvOk ? 'ok  ' : 'FAIL'} two-row coverage: one row and a cut do not count; per panel ${JSON.stringify(cv.perTarget)}, uncovered ${JSON.stringify(cv.uncovered)}, cut ${cv.cut.length}, other rows ${cv.otherRows.length}, missing ${JSON.stringify(cv.missing)}`);
  const total = cases.length + 1 + ov.length + dr.length + cu.length + bk.length + pc.length + pd.length + rw.length + 1;
  console.log(failed ? `${failed} of ${total} failed` : `all ${total} passed`);
  process.exit(failed ? 1 : 0);
}

// A crash is exit 2 (harness error), never 0 and never confused with 1 (checklist not ready).
process.on('uncaughtException', (e) => { console.error(`checklist.mjs crashed: ${e?.stack ?? e}`); process.exit(2); });
/** Reads an input file, or stops with exit 2 and a plain message naming it. */
function readInput(path, what) {
  try { return readFileSync(path, 'utf8'); } catch (e) { console.error(`checklist.mjs: cannot read ${what} ${path} (${e.code ?? e.message})`); process.exit(2); }
}

// --- contract (blocklist and validator), when it can be imported ---
let contract = null;
// The contract is on aerobeat-web-contracts main; the old theme-kit worktree is a fallback.
for (const p of ['../../../aerobeat-web-contracts/src/theme-kit-contracts.js', '../../../aerobeat-web-contracts-theme-kit/src/theme-kit-contracts.js']) {
  try { contract = await import(p); if (contract.themeKitProblems) break; contract = null; } catch { /* next */ }
}
const LOCAL_BLOCK = ['trademark', '™', '®'];   // extra words beyond the contract seed list

// --- scan mode (pipeline step 1): brief and prompts only, before any theme repo or theme.json exists ---
//   node checklist.mjs --scan --brief brief.md [--prompts a.json,b.txt]
// Prints blocked names (row 7) and living-thing words (row 15) found in the text; with --prompts, also
// each prompt missing "no people" or "no animals". Exit 0 clean, 1 with hits, 2 on a bad input.
if (process.argv.includes('--scan')) {
  const files = [arg('--brief'), ...(arg('--prompts', '') || '').split(',')].filter(Boolean);
  if (!files.length) { console.error('usage: node checklist.mjs --scan --brief brief.md [--prompts F,F]'); process.exit(2); }
  const hits = [];
  for (const f of files) {
    const s = readInput(f, 'file');
    const words = contract?.themeKitBlockedNames ? contract.themeKitBlockedNames(s) : [];
    for (const w of blockedHits(s, [...words, ...LOCAL_BLOCK])) hits.push(`row 7  ${f}: blocked name "${w}"`);
    for (const w of livingHits(s)) hits.push(`row 15 ${f}: living thing "${w}"`);
    if (f !== arg('--brief')) for (const p of effectivePrompts(s)) {
      const miss = [!/no (people|person|humans)|without (people|humans)/i.test(p) && '"no people"', !/no (animals|creatures)|without (animals|creatures)/i.test(p) && '"no animals"'].filter(Boolean);
      if (miss.length) hits.push(`row 15 ${f}: prompt lacks ${miss.join(' and ')}: "${p.slice(0, 70)}…"`);
    }
  }
  console.log(hits.length ? hits.join('\n') : `clean: ${files.join(', ')} (${contract ? 'contract blocklist' : 'NO contract blocklist found: clone aerobeat-web-contracts next to this repo'} + ${LOCAL_BLOCK.length} local words; negated mentions such as "no people" are ignored)`);
  process.exit(hits.length ? 1 : 0);
}

const themeDir = arg('--theme') && resolve(arg('--theme'));
const manifestPath = arg('--manifest') && resolve(arg('--manifest'));
if (!themeDir || !manifestPath) { console.error('usage: node checklist.mjs --theme <theme-repo-dir> --manifest <theme.json> [--pano F] [--url U] [--brief F] [--prompts F,F] [--out D] [--skip a,b] [--quest2-result F] [--e2e-result F]\n       node checklist.mjs --scan --brief brief.md [--prompts F,F]   (step 1, before theme.json exists)'); process.exit(2); }
let manifest;
try { manifest = JSON.parse(readInput(manifestPath, 'manifest')); } catch (e) { console.error(`checklist.mjs: manifest ${manifestPath} is not valid JSON (${e.message})`); process.exit(2); }
const outDir = resolve(arg('--out', join(here, 'out', manifest.id ?? basename(themeDir))));
mkdirSync(outDir, { recursive: true });
const skip = new Set((arg('--skip', '') || '').split(',').filter(Boolean));
const url = arg('--url') ? (/^https?:/.test(arg('--url')) ? arg('--url') : resolve(arg('--url'))) : themeDir;
const LOCK = browserLock;
const hasFlock = spawnSync('sh', ['-c', 'command -v flock']).status === 0;
const lockAbove = browserLockHeld();     // already under the lock (wrapped by hand): never take it again
const python = process.env.THEME_PIPELINE_PYTHON ?? [join(projectsDir, '.theme-pipeline-venv/bin/python')].find(existsSync) ?? 'python3';
const rel = (p) => relative(outDir, p) || '.';

/** Runs a command (browser ones under the shared lock); returns {status, stdout, stderr}. */
function run(cmd, args, { cwd = here, browser = false, timeout = 1800000 } = {}) {
  const [c, a] = browser && hasFlock && !lockAbove ? ['flock', [LOCK, cmd, ...args]] : [cmd, args];
  console.error(`$ ${[c, ...a].join(' ')}`);
  // a browser child runs under the lock (ours or the caller's): tell it, so a self-locking tool does not lock again
  const env = browser ? { ...process.env, BROWSER_LOCK_HELD: '1' } : process.env;
  const r = spawnSync(c, a, { cwd, env, encoding: 'utf8', timeout, maxBuffer: 64 * 1024 * 1024 });
  return { status: r.status, stdout: r.stdout ?? '', stderr: (r.stderr ?? '') + (r.error ? String(r.error) : '') };
}
const tail = (s, n = 6) => s.trim().split('\n').slice(-n).join('\n');

// --- contract validator ---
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
if (arg('--brief')) texts.push([arg('--brief'), readInput(arg('--brief'), 'brief')]);
const promptFiles = (arg('--prompts', '') || '').split(',').filter(Boolean);
const prompts = [];
for (const f of promptFiles) {
  const s = readInput(f, 'prompt file');
  texts.push([f, s]);
  // every prompt in the file as sent (JSON: each *prompt plus its style), or the whole file as one prompt
  prompts.push(...effectivePrompts(s).map((p) => ({ file: f, p })));
}
const blocked = [];
for (const [where, s] of texts) {
  const words = contract?.themeKitBlockedNames ? contract.themeKitBlockedNames(s) : [];
  for (const w of blockedHits(s, [...words, ...LOCAL_BLOCK])) blocked.push(`${where}: "${w}"`);
}
const promptsNoPeople = prompts.filter((x) => !/no (people|person|humans)|without (people|humans)/i.test(x.p));
// 15: no humans or animals. Every prompt says "no people" and "no animals"; no brief/prompt/manifest text asks
// for one (negated mentions such as "no people, animals or birds" do not count); no scene entity is named like one.
const livingText = [];
for (const [where, t] of texts) for (const m of livingHits(t)) livingText.push(`${where}: "${m}"`);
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
  const f = resolve(arg('--quest2-result')), q = JSON.parse(readInput(f, '--quest2-result'));
  results.quest2 = { status: q.pass === true ? 'pass' : q.pass === false ? 'fail' : 'no-verdict',
    note: `${q.host ?? '?'} ${q.renderer ?? ''}: frame p95 ${q.frameMs} ms (cpu ${q.cpuMs}, gpu scaled ${q.gpuMsScaled}) vs ${q.budgetMs} ms`, evidence: [f] };
} else if (!skip.has('quest2')) {
  const out = join(outDir, 'quest2-frame.json');
  const r = run('node', [join(here, 'quest2-frame.mjs'), url, '--out', out], { browser: true });
  results.quest2 = { status: r.status === 0 ? 'pass' : r.status === 3 ? 'no-verdict' : 'fail', note: tail(r.stderr, 1), evidence: [out] };
}
// 23, 24, 25: text on a background, text overflow, preview with no UI (textcheck.mjs, theme's tools/states.mjs)
let textcheck = null;
if (!skip.has('text')) {
  const out = join(outDir, 'textcheck.json');
  const r = run('node', [join(here, 'textcheck.mjs'), '--theme', themeDir, '--manifest', manifestPath, '--out', outDir], { browser: true });
  try { textcheck = JSON.parse(readFileSync(out, 'utf8')); if (r.status === 2) textcheck = { error: tail(r.stderr) }; } catch { textcheck = { error: tail(r.stderr || r.stdout) }; }
  if (!textcheck.error) for (const n of [23, 24, 25]) textcheck['line' + n].evidence = [out, ...(textcheck['line' + n].evidence ?? [])];
}
const textLine = (n) => (skip.has('text') ? notRun('text') : textcheck?.error ? { status: 'fail', note: `textcheck.mjs failed: ${textcheck.error}` } : textcheck['line' + n]);
function notRun(k) { return { status: 'not-run', note: `skipped (--skip ${k})` }; }
let livingEntities = [];
try { livingEntities = Object.keys(JSON.parse(readFileSync(join(outDir, 'budget.json'), 'utf8')).detail.sceneryByEntity).filter((n) => n.split(/[^a-z]+/i).some((w) => LIVING.includes(w.toLowerCase()))); } catch { /* budget not run */ }

// --- the 25 lines ---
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
  [11, 'Verbs reach menu targets, or menu targets miss input', (() => {
    const declared = (manifest.verbs ?? []).map((v) => v.name).join(', ') || 'none';
    if (!arg('--e2e-result')) return { status: 'manual', note: `Run theme-e2e.mjs (step 8) and pass its e2e.json with --e2e-result: it uses each declared verb (${declared}) with mouse, touch and emulated VR, and presses next to and over each menu target. Not run by this script.` };
    const f = resolve(arg('--e2e-result')), e = JSON.parse(readInput(f, '--e2e-result'));
    if (e.partial) return { status: 'manual', note: `${f} is a partial run (${e.partial}); pass the full e2e.json`, evidence: [f] };
    const fails = (e.results ?? []).filter((r) => !r.ok);
    return { status: e.theme && e.theme !== manifest.id ? 'fail' : fails.length || !e.total ? 'fail' : 'pass',
      note: `theme-e2e.mjs ${e.at ?? ''}: ${e.passed}/${e.total} checks pass (verbs exercised: ${(e.exercised ?? []).join(', ') || 'none'}; declared: ${declared})${e.theme && e.theme !== manifest.id ? `; result is for theme ${e.theme}, not ${manifest.id}` : ''}${fails.length ? '. Failed: ' + fails.map((r) => r.label).join('; ') : ''}`,
      evidence: [f] };
  })()],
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
    `validator: hud styles all ${contract?.themeKitHudParts?.length ?? '?'} contract parts (${(contract?.themeKitHudParts ?? []).join(', ')}), every slot and state valid. Screenshot of the HUD panel and level indicator in the theme: not captured by this script; attach it from the gameplay E2E in the game repo. The end card has no manifest field yet (no hud part styles it), so its screenshot is a look only, not a check of theme styles.`)],
  [18, 'Seam shows duplicated/cloned objects or patch rectangles', skip.has('crops') ? notRun('crops') : seamcheck?.sheet ? { status: 'manual',
    note: `Reviewer: in the seam sheet, look for duplicated or cloned objects (the same tree or cloud on both sides of the joint) and patch rectangles (a block of different texture or sharpness). A bad seam is fixed only by re-outpainting with the wrap-aware 360 LoRA, never by clone or patch.${seamcheck.check.length ? ' Bands flagged CHECK: ' + seamcheck.check.length + '.' : ''}`,
    evidence: [seamcheck.sheet] } : { status: 'fail', note: `seamcheck.py failed: ${seamcheck?.error ?? 'panorama not found'}` }],
  [19, 'Cloud and sky type changes between horizon and zenith', skip.has('crops') ? notRun('crops') : visual('Reviewer: in the sky sheet, read each column from the horizon (+10) through +45 and +60 to UP: the same cloud and sky type all the way up (no cirrus fan at the zenith over cumulus, no swirl or radial streaks, no change of cloud scale or colour).', sheetLinks('sky', 'crops'))],
  [20, 'Theme changes gameplay shapes, or sets colours beyond noteColors/playfieldColor', fromValidator('gameplay',
    `validator: gameplay sets only ${(contract?.themeKitGameplayKeys ?? ['noteColors', 'playfieldColor']).join(' and ')} (left ${manifest.gameplay?.noteColors?.left}, right ${manifest.gameplay?.noteColors?.right}, playfield ${manifest.gameplay?.playfieldColor}).`)],
  [21, 'No floor, floor rotates, or the playfield track does not run onto the floor', fromValidator('floor',
    `validator: floor "${manifest.floor?.elementId}" (${manifest.floor?.shape}, radius ${manifest.floor?.radius} m, top ${manifest.floor?.topHeight} m) is geometry, never rotates, track joins at north (${manifest.floor?.trackJoin?.width} m wide). Reviewer: VR screenshot looking down the track at the floor join (theme tools/floor-shots.mjs).`)],
  [22, 'No preview image, or preview not representative (wrong theme, menu missing)', fromValidator('preview',
    `validator: preview ${manifest.preview?.url} (${manifest.preview?.width}x${manifest.preview?.height}, ${manifest.preview?.bytes} bytes) within limits and listed in assets as core with the same bytes and hash. Line 25 compares it with real captures of the theme.`)],
  [23, 'Text floats free (not on a panel, mat or pill)', textLine(23)],
  [24, 'Text overflows or is clipped (long titles and song names included)', textLine(24)],
  [25, 'Preview image shows UI (menu targets, content, wrist marker or Exit VR)', textLine(25)],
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
