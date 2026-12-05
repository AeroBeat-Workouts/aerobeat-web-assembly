import { renderPanel } from './panel.js';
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
let seconds = 0, lastPaint = 0;
let selected, option;
const buttons = themes.map(theme => {
  const button = document.createElement('button');
  button.type = 'button'; button.textContent = theme.name;
  button.dataset.theme = theme.id;
  button.addEventListener('click', () => select(theme.id));
  nav.append(button); return button;
});
function setEnvironment(stageId, id) {
  const stage = document.querySelector(stageId);
  stage.style.backgroundImage = `url("${environments[id].src}")`;
  stage.dataset.environment = id;
}
function draw() {
  if (!selected) return;
  const style = { ...selected, borderStyle: option.id };
  const left = selected.id === 'aero' ? { ...aeroWhite, borderStyle: option.id } : aqua;
  renderPanel(reference, left, seconds);
  renderPanel(variant, style, seconds);
  if (extra.open && selected.id === 'aero') renderPanel(aquaCanvas, aqua, seconds);
}
function setOption(id) {
  option = borderOptions[selected.id].find(o => o.id === id) || borderOptions[selected.id][0];
  borders.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed',String(b.dataset.border === option.id)));
  motion.hidden = !option.animated;
  motion.textContent = paused ? 'Play twinkle' : 'Pause twinkle';
  motion.setAttribute('aria-pressed',String(paused));
  document.querySelector('#finish').textContent = selected.id === 'aero' ? 'Frutiger Aero · ' + option.label : option.label;
  document.querySelector('#reference-finish').textContent = selected.id === 'aero' ? 'Frutiger Aero · ' + option.label : aqua.finish;
  document.documentElement.dataset.theme = selected.id;
  document.documentElement.dataset.border = option.id;
  history.replaceState(null,'',`#${selected.id}/${option.id}`);
  draw();
}
function select(id, border) {
  selected = themes.find(t => t.id === id) || themes[0];
  buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.theme === selected.id)));
  const aero = selected.id === 'aero';
  document.querySelector('#reference-title').textContent = aero ? 'Original white' : aqua.name;
  document.querySelector('#theme-title').textContent = aero ? 'Current dark (Home v2)' : selected.name;
  reference.setAttribute('aria-label',`${aero ? 'Original white Aero' : aqua.name} Home panel with workout rows on its actual environment`);
  variant.setAttribute('aria-label',`${aero ? 'Current dark Home v2 on Aero' : selected.name} Home panel with workout rows on its actual environment`);
  setEnvironment('#reference-stage',aero ? 'aero' : 'aqua');
  setEnvironment('#variant-stage',selected.id);
  extra.hidden = !aero;
  if (!aero) extra.open = false;
  document.querySelector('#comparison-note').textContent = aero ? 'Original white and current dark Home v2, both in the Aero world.' : 'Same layout. Real theme environments. Borders made for each world.';
  borders.replaceChildren();
  for (const o of borderOptions[selected.id]) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = o.label; b.dataset.border = o.id;
    b.addEventListener('click',() => setOption(o.id)); borders.append(b);
  }
  setOption(border);
}
motion.addEventListener('click',() => { paused = !paused; setOption(option.id); });
extra.addEventListener('toggle',draw);
await Promise.all([document.fonts.load('700 23px "Aqua Sans"'),document.fonts.load('400 18px "Aqua Sans"')]);
await Promise.all(Object.values(environments).map(env => new Promise((resolve,reject) => { const image = new Image(); image.onload = resolve; image.onerror = () => reject(new Error(`Environment failed: ${env.src}`)); image.src = env.src; })));
setEnvironment('#aqua-stage','aqua');
const [initialTheme,initialBorder] = location.hash.slice(1).split('/');
select(initialTheme,initialBorder);
window.addEventListener('hashchange',() => {const [id,border] = location.hash.slice(1).split('/'); select(id,border);});
document.documentElement.dataset.ready = 'true';
function animate(now) {
  if (!paused && !document.hidden && option.animated && now-lastPaint >= 80) { seconds += (now-lastPaint)/1000; lastPaint = now; draw(); }
  else if (paused || !option.animated || document.hidden) lastPaint = now;
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
