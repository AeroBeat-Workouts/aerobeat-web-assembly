// Invoked by the existing e2e caller, once per wide/phone/IWER context.
// No browser/server runner, fixture injection, callback dispatch or clock writes.
// Requires the caller's existing __mlDrawnText paint observer and native helpers.
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const compact = text => text.replace(/\s/gu, '');
const project = readFileSync(new URL('../../../LICENSE', import.meta.url), 'utf8');
const engine = readFileSync(new URL('../../theme-demo/frutiger-aqua/lib/PLAYCANVAS-LICENSE', import.meta.url), 'utf8');
const codecs = readFileSync(new URL('../../../THIRD_PARTY_LICENSES.txt', import.meta.url), 'utf8');
const gpl = readFileSync(new URL('../src/info-gpl-3.txt', import.meta.url), 'utf8');
const adapter = readFileSync(new URL('../src/screens-info-v2.js', import.meta.url), 'utf8');
const longUrl = adapter.match(/export const INFO_SOURCE_URL = '([^']+)'/)?.[1];
if (!longUrl) throw new Error('Info source URL fixture is missing');

// Canvas wrapping changes line boundaries by profile. Verify that every supplied
// non-whitespace character belongs to an actual painted fragment across the native
// paging journey. Fragments must match contiguous source text, not bag-of-words.
function coverage(expected, fragments) {
  const text = compact(expected), covered = new Uint8Array(text.length);
  for (const fragment of fragments) {
    const line = compact(fragment);
    if (!line) continue;
    for (let at = text.indexOf(line); at !== -1; at = text.indexOf(line, at + 1)) covered.fill(1, at, at + line.length);
  }
  const missing = covered.indexOf(0);
  return { complete: missing === -1, missingAt: missing,
    missingText: missing < 0 ? null : text.slice(missing, missing + 100), characters: text.length };
}

/** navSettings/change must drive real input, including native XR input in IWER.
 * checkpoint supplies the existing text/legibility/root-retention checks.
 * This fixture intentionally omits optional openSource/back actions; Settings is
 * the existing persistent native exit, with no duplicate or inert body buttons.
 */
export async function checkInfo({ page, ok, change, checkpoint, navSettings, shotsOut, label = 'wide' }) {
  mkdirSync(shotsOut, { recursive: true });
  await navSettings();
  await change('v2-settings-data');
  await change('data-info');
  await checkpoint();
  const read = () => page.evaluate(() => {
    const ml = window.__ml, live = [...ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden);
    const copies = live.filter(i => i.key === 'info-copy'), copy = copies[0];
    const down = live.find(i => i.key === 'info-down'), up = live.find(i => i.key === 'info-up');
    const rects = ml.menu.hands.targetsOnScreen();
    const target = i => Boolean(i && !i.disabled && !i.hidden && rects[i.id]);
    return { route: ml.nav.current, copies: copies.length, copyId: copy?.id,
      observer: Boolean(window.__mlDrawnText), text: window.__mlDrawnText?.get(copy?.canvas) ?? [],
      box: copy && { x: copy.x, y: copy.y, w: copy.w, h: copy.h, pixels: [copy.canvas.width, copy.canvas.height] },
      centre: { ...ml.kit.layout.centre }, viewport: copy?.scrollViewports?.[0],
      optional: live.filter(i => i.key === 'info-back' || /^info-\d+-source$/.test(i.key ?? '')).map(i => i.key),
      down: target(down), up: target(up), infoParts: live.filter(i => /^info-/.test(i.key ?? '')).length,
      opened: window.__mlOpenedIssues?.length ?? null };
  });
  // Info scrolls pixels inside a fixed texture, not part x/y, so the host's
  // movement-based settle probe cannot see this tween. SDK scrollMotion disables
  // BOTH arrows while busy; a settled boundary always leaves at least one live
  // for this multi-page fixture (Up at the final stop). Observe that native state
  // before reading/capturing or requesting another arrow; never force readiness.
  const waitForInfoStop = () => page.waitForFunction(() => {
    const ml = window.__ml;
    if (ml.nav.current !== 'home-v2-info' || !ml.settled()) return false;
    const rects = ml.menu.hands.targetsOnScreen();
    return [...ml.kit.items].some(i => i.alive && !i.removing && !i.hidden
      && (i.key === 'info-up' || i.key === 'info-down') && !i.disabled && rects[i.id]);
  }, null, { timeout: 20000 });
  const frames = [], fragments = new Set();
  const capture = state => page.screenshot({ path: join(shotsOut, `info-${label}-${state}.png`) });
  await waitForInfoStop();
  let first = await read(), last = first, middle = false;
  if (!first.observer || first.route !== 'home-v2-info' || first.copies !== 1) throw new Error(`Info invalid context: ${JSON.stringify(first)}`);
  await capture('first');
  ok(!first.up && first.down, `${label}: native Info starts at first page with only Down live`);
  for (let step = 0; step < 600; step++) {
    const facts = step === 0 ? first : await read();
    const newPaint = [...new Set(facts.text)].filter(text => !fragments.has(text));
    frames.push({ ...facts, text: newPaint }); last = facts;
    for (const text of newPaint) fragments.add(text);
    const b = facts.box, c = facts.centre, v = facts.viewport;
    ok(facts.route === 'home-v2-info' && facts.copies === 1 && facts.copyId === first.copyId
      && JSON.stringify(b) === JSON.stringify(first.box) && facts.infoParts === first.infoParts,
    `${label}: Info stop ${step} retains one fixed viewport texture and bounded parts`);
    ok(Boolean(b && v && b.w <= c.w && b.h <= c.h && v.y >= c.top && v.y + v.h <= c.bottom
      && v.x >= c.x - c.w / 2 && v.x + v.w <= c.x + c.w / 2), `${label}: Info stop ${step} remains in centre bounds`);
    ok(!facts.optional.length && facts.opened === first.opened, `${label}: absent optional source/back callbacks add no inert targets or source success`);
    const progress = coverage(gpl, fragments);
    if (!middle && (progress.complete || progress.missingAt > progress.characters / 2)) {
      await capture('middle'); middle = true;
    }
    if (!facts.down) break;
    await change('info-down');
    await waitForInfoStop();
    if (step === 599) throw new Error('Info Down never reached final page');
  }
  await capture('final');
  const results = { project: coverage(project, fragments), engine: coverage(engine, fragments),
    codecs: coverage(codecs, fragments), gpl: coverage(gpl, fragments), longUrl: coverage(longUrl, fragments),
    gplUrl: coverage('GPL v3: https://www.gnu.org/licenses/gpl-3.0.txt', fragments) };
  for (const [name, result] of Object.entries(results)) ok(result.complete, `${label}: entire supplied ${name} painted through native paging${result.complete ? '' : `; missing ${result.missingText}`}`);
  ok(middle && !last.down && last.up, `${label}: middle capture and final native paging boundary reached`);
  await navSettings(); await checkpoint();
  ok(await page.evaluate(() => window.__ml.nav.current === 'home-v2' && window.__ml.homeV2State.panel === 'settings'
    && ![...window.__ml.kit.items].some(i => i.alive && !i.removing && /^info-/.test(i.key ?? ''))), `${label}: native Settings exit removes Info body/controls`);
  const result = { label, viewport: page.viewportSize(), results, middle, frames };
  writeFileSync(join(shotsOut, `info-${label}.json`), JSON.stringify(result, null, 2));
  return result;
}
