import { createWebGLPanel } from './webgl-panel.js';
import { aqua, aeroWhite, themes, borderOptions } from './styles.js';
import { environments } from './environments.js';
const nav = document.querySelector('#themes');
const borders = document.querySelector('#borders');
const reference = document.querySelector('#reference');
const variant = document.querySelector('#variant');
const aquaCanvas = document.querySelector('#aqua');
const extra = document.querySelector('#aqua-reference');
const motion = document.querySelector('#motion');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let paused = reduced.matches;
let seconds = 0, previous = 0, frame = 0, selection = 0;
let selected, option, leftPanel, rightPanel, aquaPanel;
const buttons = themes.map(theme => {
  const button = document.createElement('button');
  button.type = 'button'; button.textContent = theme.name; button.dataset.theme = theme.id;
  button.addEventListener('click', () => select(theme.id)); nav.append(button); return button;
});
function environment(stageId, id) {
  document.querySelector(stageId).dataset.environment = id;
  return { ...environments[id], src: new URL(environments[id].src, import.meta.url).href };
}
function paint() {
  for (const panel of [leftPanel, rightPanel, ...(extra.open ? [aquaPanel] : [])]) {
    panel?.setTime(seconds); panel?.render();
  }
}
function animate(now) {
  frame = 0;
  if (paused || document.hidden || !option?.animated) { previous = 0; return; }
  if (previous) seconds += Math.min((now - previous) / 1000, .1);
  previous = now; paint(); frame = requestAnimationFrame(animate);
}
function schedule() {
  cancelAnimationFrame(frame); frame = 0; previous = 0;
  if (!paused && !document.hidden && option?.animated) frame = requestAnimationFrame(animate);
}
async function setOption(id) {
  const version = ++selection;
  document.documentElement.dataset.ready = 'false';
  nav.querySelectorAll('button').forEach(button => button.disabled = true);
  option = borderOptions[selected.id].find(o => o.id === id) || borderOptions[selected.id][0];
  borders.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.border === option.id)));
  motion.hidden = !option.animated;
  motion.textContent = paused ? 'Play animation' : 'Pause animation';
  motion.setAttribute('aria-pressed', String(paused));
  document.querySelector('#finish').textContent = selected.id === 'aero' ? 'Frutiger Aero · ' + option.label : option.label;
  document.querySelector('#reference-finish').textContent = selected.id === 'aero' ? 'Frutiger Aero · ' + option.label : aqua.finish;
  const left = selected.id === 'aero' ? { ...aeroWhite, borderStyle: option.id } : aqua;
  const style = { ...selected, borderStyle: option.id };
  const leftEnv = environment('#reference-stage', selected.id === 'aero' ? 'aero' : 'aqua');
  const rightEnv = environment('#variant-stage', selected.id);
  borders.querySelectorAll('button').forEach(button => button.disabled = true);
  motion.disabled = true;
  if (!leftPanel) {
    [leftPanel, rightPanel] = await Promise.all([
      createWebGLPanel(reference, {tokens: left, environment: leftEnv, padding: 50}),
      createWebGLPanel(variant, {tokens: style, environment: rightEnv, padding: 50})
    ]);
  } else await Promise.all([leftPanel.setStyle(left, leftEnv), rightPanel.setStyle(style, rightEnv)]);
  if (version !== selection) return;
  document.documentElement.dataset.theme = selected.id;
  document.documentElement.dataset.border = option.id;
  document.documentElement.dataset.renderer = 'webgl';
  history.replaceState(null, '', `#${selected.id}/${option.id}`);
  paint(); schedule();
  for (const group of [nav,borders]) group.querySelectorAll('button').forEach(button => button.disabled = false);
  motion.disabled = false; document.documentElement.dataset.ready = 'true';
}
async function select(id, border) {
  selected = themes.find(t => t.id === id) || themes[0];
  buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.theme === selected.id)));
  const aero = selected.id === 'aero';
  document.querySelector('#reference-title').textContent = aero ? 'Original white' : aqua.name;
  document.querySelector('#theme-title').textContent = aero ? 'Current dark (Home v2)' : selected.name;
  reference.setAttribute('aria-label', `${aero ? 'Original white Aero' : aqua.name} Home panel in its theme environment`);
  variant.setAttribute('aria-label', `${aero ? 'Current dark Home v2 on Aero' : selected.name} Home panel in its theme environment`);
  extra.hidden = !aero; if (!aero) extra.open = false;
  document.querySelector('#comparison-note').textContent = aero ? 'Original white and current dark Home v2, both in the Aero world.' : 'Same Home layout. A frame made for each world.';
  borders.replaceChildren();
  for (const o of borderOptions[selected.id]) {
    const button = document.createElement('button'); button.type = 'button'; button.textContent = o.label; button.dataset.border = o.id;
    button.addEventListener('click', () => setOption(o.id)); borders.append(button);
  }
  await setOption(border);
}
motion.addEventListener('click', () => {
  paused = !paused;
  motion.textContent = paused ? 'Play animation' : 'Pause animation';
  motion.setAttribute('aria-pressed', String(paused)); schedule();
});
extra.addEventListener('toggle', async() => {
  if (!extra.open) return;
  if (!aquaPanel) aquaPanel = await createWebGLPanel(aquaCanvas, {tokens: aqua, environment: environment('#aqua-stage','aqua'), padding: 50});
  aquaPanel.resize(); aquaPanel.setTime(seconds); aquaPanel.render();
});
document.addEventListener('visibilitychange', schedule);
reduced.addEventListener('change', e => { if (e.matches && !paused) motion.click(); });
window.addEventListener('resize', () => { for (const panel of [leftPanel,rightPanel,aquaPanel]) panel?.resize(); paint(); });
await Promise.all([document.fonts.load('700 23px "Aqua Sans"'), document.fonts.load('400 18px "Aqua Sans"')]);
const [initialTheme, initialBorder] = location.hash.slice(1).split('/');
await select(initialTheme, initialBorder);
window.addEventListener('hashchange', () => { const [id,border] = location.hash.slice(1).split('/'); select(id,border); });
// Observation only: actual renderer counters/state, not a test-only control or injected result.
Object.defineProperty(window, 'themePanelReview', {get: () => ({paused,seconds,reference:leftPanel?.stats,variant:rightPanel?.stats,aqua:aquaPanel?.stats,uploadedParts:rightPanel?.parts,projectFace:(id,x,y) => ({reference:leftPanel,variant:rightPanel,aqua:aquaPanel})[id]?.projectFace(x,y)})});
