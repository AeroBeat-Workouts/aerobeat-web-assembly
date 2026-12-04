import { renderPanel } from './panel.js';
import { aqua, themes } from './styles.js';
const nav = document.querySelector('#themes');
const variant = document.querySelector('#variant');
const buttons = themes.map(theme => {
  const button = document.createElement('button');
  button.type = 'button'; button.textContent = theme.name;
  button.dataset.theme = theme.id;
  button.addEventListener('click', () => select(theme.id));
  nav.append(button); return button;
});
function select(id) {
  const theme = themes.find(t => t.id === id) || themes[0];
  buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.theme === theme.id)));
  document.querySelector('#theme-title').textContent = theme.name;
  document.querySelector('#finish').textContent = theme.finish;
  variant.setAttribute('aria-label', `${theme.name} Home panel with For You, Popular and Newest workout rows`);
  renderPanel(variant, theme);
  history.replaceState(null, '', `#${theme.id}`);
}
await document.fonts.load('700 23px "Aqua Sans"');
await document.fonts.load('400 18px "Aqua Sans"');
renderPanel(document.querySelector('#aqua'), aqua);
select(location.hash.slice(1));
window.addEventListener('hashchange', () => select(location.hash.slice(1)));
document.documentElement.dataset.ready = 'true';
