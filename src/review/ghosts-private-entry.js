// Private review uses the real game/menu, normal local import and strict personal bests.
const game = document.querySelector('aero-game');
if (!game) throw new Error('Missing normal game element');
const ready = new Promise(resolve => {
 const listener = event => { if (event.detail?.type === 'ready') { game.removeEventListener('aero-game-event', listener); resolve(); } };
 game.addEventListener('aero-game-event', listener);
});
const toolbar = document.createElement('section');
toolbar.id = 'ghost-review-controls'; toolbar.setAttribute('aria-label', 'Ghost surface review');
toolbar.innerHTML = `<strong>Ghost surface review · Aqua</strong><div class="ghost-review-actions"><button type="button" data-role="ghost-review-import" disabled>Import local ZIP</button><button type="button" data-role="ghost-review-style" aria-pressed="false" disabled>Ghost surface: Particles</button></div><p>VR: left stick ← Particles · Shader →, including while paused. Stick press and A/B keep their normal actions.</p><p>No song or recording is bundled. Complete Play once, then replay the same chart, mode and setup for your personal-best ghost.</p><output role="status">Preparing the normal game…</output>`;
const css = document.createElement('style');
css.textContent = `#ghost-review-controls{position:fixed;z-index:35;left:12px;bottom:86px;width:min(470px,calc(100vw - 48px));padding:12px;border:1px solid #0b4566;border-radius:16px;background:rgba(255,255,255,.94);color:#0b4566;font:13px/1.35 system-ui,sans-serif;box-shadow:0 3px 16px #0b456622}#ghost-review-controls strong{font-size:15px}.ghost-review-actions{display:flex;gap:8px;margin-top:8px;flex-wrap:wrap}#ghost-review-controls button{min-height:44px;border:1px solid #0b4566;border-radius:22px;padding:8px 14px;background:#e1f8f6;color:#0b4566;font:600 14px system-ui,sans-serif;cursor:pointer}#ghost-review-controls button:focus-visible{outline:3px solid #008caa;outline-offset:2px}#ghost-review-controls p{margin:7px 0}#ghost-review-controls output{display:block;font-weight:600}@media(max-width:500px){#ghost-review-controls{font-size:11px;padding:9px;left:8px;width:calc(100vw - 36px)}#ghost-review-controls p{margin:5px 0}}`;
document.head.append(css); document.body.append(toolbar);
const input = document.createElement('input'); input.type = 'file'; input.accept = '.zip,application/zip'; input.hidden = true; input.dataset.role = 'ghost-review-file'; toolbar.append(input);
const importButton = toolbar.querySelector('[data-role="ghost-review-import"]');
const styleButton = toolbar.querySelector('[data-role="ghost-review-style"]');
const status = toolbar.querySelector('output');
let style = 'particles', actor = null;
function setStyle(next) {
 style = next;
 const current = game.graph?.renderer?.ghostActor;
 current?.setStyle(style); actor = current;
 styleButton.textContent = `Ghost surface: ${style === 'particles' ? 'Particles' : 'Shader'}`;
 styleButton.setAttribute('aria-pressed', String(style === 'shader'));
}
styleButton.addEventListener('click', () => setStyle(style === 'particles' ? 'shader' : 'particles'));
importButton.addEventListener('click', () => input.click());
input.addEventListener('change', async () => {
 const file = input.files?.[0]; if (!file) return;
 importButton.disabled = true; status.textContent = `Importing ${file.name} in this browser…`;
 try {
  await game.importLocalZip(file);
  // Keep the normal input Setup and menu layers in charge.
  status.textContent = 'Imported. Finish input setup, then Settings → More → Library and choose your map to Play. No matching ghost appears until you finish a run.';
 } catch (error) { status.textContent = `Import failed: ${error instanceof Error ? error.message : String(error)}`; }
 finally { importButton.disabled = false; input.value = ''; }
});
await import('../index.js'); await ready;
await import('../integration/app.js');
game.ghost.setMode('personal_best'); game.renderPresenters(); setStyle(style);
// The normal hosted game shares this same menu application/world. No extra scene.
window.__integration.menu.app.on('update', () => {
 const renderer = game.graph?.renderer;
 if (renderer?.ghostActor !== actor) setStyle(style);
 if (!game.xrPresentation) return;
 const left = renderer?.app?.xr?.input?.inputSources?.find(source => source.handedness === 'left');
 const axes = left?.inputSource?.gamepad?.axes;
 const horizontal = axes?.[2] ?? axes?.[0] ?? 0;
 const next = horizontal < -.7 ? 'particles' : horizontal > .7 ? 'shader' : null;
 if (next && next !== style) setStyle(next);
});
importButton.disabled = false; styleButton.disabled = false;
status.textContent = 'Ready. Import a local Beat Saber ZIP, or use a map already in this browser’s Library.';
