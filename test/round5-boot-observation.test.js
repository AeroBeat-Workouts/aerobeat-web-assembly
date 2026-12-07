// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { installRound5BootObserver, assessRound5Boot } from '../scripts/round5-boot-observation.mjs';

// Driver fixtures only: not product/installed evidence. Run the exact browser init function.
function fixture({ late = 0, hiddenGame = true } = {}) {
  const callbacks = [], listeners = new Map();
  const rect = { width: 1280, height: 720, right: 1280, bottom: 720, left: 0, top: 0 };
  const element = (extra = {}) => ({ isConnected: true, tagName: 'DIV', className: '', parentElement: null,
    getRootNode: () => ({}), getBoundingClientRect: () => rect, ...extra });
  const host = element(), outer = element({ css: { visibility: hiddenGame ? 'hidden' : 'visible' } });
  host.parentElement = outer;
  const drawer = element({ tagName: 'ASIDE', className: 'drawer', getRootNode: () => ({ host }) });
  const canvas = element({ parentElement: element({ id: 'menu' }), toDataURL: () => 'data:image/png;base64,cG5n' });
  const app = { frame: late, graphicsDevice: { canvas }, root: { children: [] },
    on: (name, fn) => listeners.set(name, fn), off: name => listeners.delete(name) };
  const game = { shadowRoot: { querySelectorAll: () => [drawer] }, graph: { renderer: { app: { constructor: { getApplication: () => app } } } } };
  const window = { requestAnimationFrame: cb => { callbacks.push(cb); return callbacks.length; } };
  const sandbox = { window, document: { querySelector: selector => selector === 'aero-game' ? game : null },
    getComputedStyle: n => ({ display: 'block', visibility: 'visible', opacity: '1', ...n.css }),
    innerWidth: 1280, innerHeight: 720, performance: { now: () => 10 } };
  vm.runInNewContext(`(${installRound5BootObserver.toString()})();`, sandbox);
  return { app, window, canvas, outer, callbacks, listeners,
    frame() { app.frame++; listeners.get('postrender')?.(); },
    start() { return window.requestAnimationFrame(() => {}); },
    kit() { window.__integration = { menu: { app, hands: { targets: [] } }, round5: { route: 'setup', kit: { items: [{ alive: true, show: 1, root: { enabled: true } }] } } }; },
    state() { return window.__round5Boot; } };
}
const meshNode = (name, extra = {}) => ({ name, enabled: true, children: [], render: { meshInstances: [{ visible: true, material: { opacity: 1 } }] }, ...extra });

test('captures first native frame before integration readiness and passes only after visible Setup', () => {
  const f = fixture(); assert.equal(f.start(), 1); f.frame();
  assert.equal(f.state().attachedAtFrame, 0);
  assert.equal(f.state().frames[0].frame, 1);
  assert.equal(f.state().frames[0].route, null);
  assert.equal(assessRound5Boot(f.state()).pass, false);
  f.kit(); f.frame(); assert.equal(assessRound5Boot(f.state()).pass, true);
});
test('one native legacy frame still fails after common kit replaces it', () => {
  const f = fixture(); f.start(); f.app.root.children = [meshNode('hero')]; f.frame();
  f.app.root.children = []; f.kit(); f.frame();
  assert.ok(assessRound5Boot(f.state()).problems.includes('legacy native canvas UI rendered during boot'));
  assert.equal(f.state().images[0].reason, 'legacy');
});
test('disabled stock roots still fail zero-node contract even when not visually rendered', () => {
  const f = fixture(); f.start();
  f.app.root.children = [meshNode('hero', { enabled: false }), { name: 'library', enabled: true, children: [meshNode('hit')] }];
  f.kit(); f.frame(); assert.equal(assessRound5Boot(f.state()).pass, false);
  assert.equal(f.state().frames[0].legacy.length, 0);
  assert.ok(assessRound5Boot(f.state()).problems.includes('stock target nodes exist during host-owned boot'));
});
test('transparent stock geometry is ignored, disabled input is NOT a visibility exemption', () => {
  const f = fixture(); f.start(); const node = meshNode('more'); node.render.meshInstances[0].material.opacity = 0;
  f.app.root.children = [node]; f.kit(); f.frame(); assert.equal(assessRound5Boot(f.state()).pass, false);
  assert.equal(f.state().frames[0].legacy.length, 0, 'transparent node is not a visible legacy frame but still violates zero-node contract');
  node.disabled = true; node.render.meshInstances[0].material.opacity = 1;
  f.frame(); assert.equal(assessRound5Boot(f.state()).pass, false);
});
test('DOM visibility follows shadow host AND outer game visibility, not drawer CSS alone', () => {
  const f = fixture(); f.start(); f.kit(); f.frame(); assert.equal(assessRound5Boot(f.state()).pass, true);
  assert.equal(f.state().frames[0].gamePanelPresent, true);
  assert.equal(f.state().frames[0].gameHostVisible, false);
  f.outer.css.visibility = 'visible'; f.frame();
  assert.ok(assessRound5Boot(f.state()).problems.includes('legacy DOM UI visible during boot'));
  f.outer.css.visibility = 'hidden'; f.frame(); assert.equal(assessRound5Boot(f.state()).pass, false);
});
test('late scene attachment and missing or truncated observations cannot pass', () => {
  const f = fixture({ late: 2 }); f.start(); f.kit(); f.frame();
  assert.ok(assessRound5Boot(f.state()).problems.includes('first native render not observed'));
  assert.equal(assessRound5Boot(null).pass, false);
  const g = fixture(); g.start(); g.kit(); g.frame(); g.state().dropped = 1;
  assert.equal(assessRound5Boot(g.state()).pass, false);
});
test('frame readback failures are recorded, not thrown into native rendering', () => {
  const f = fixture(); f.start(); f.canvas.toDataURL = () => { throw new Error('tainted'); };
  f.kit(); assert.doesNotThrow(() => f.frame()); assert.equal(assessRound5Boot(f.state()).pass, false);
});
test('observer preserves rAF id, timestamp, result and stops without changing app state', () => {
  const f = fixture(); const original = f.window.requestAnimationFrame;
  let time; assert.equal(f.window.requestAnimationFrame(t => { time = t; return 42; }), 1);
  assert.equal(f.callbacks[0](123), 42); assert.equal(time, 123);
  f.state().stop(); assert.equal(f.listeners.size, 0);
  assert.notEqual(f.window.requestAnimationFrame, original); assert.equal(f.app.frame, 0);
});
test('zero-node contract requires observed zero stock hands registrations; positive disabled registrations fail', () => {
  const f = fixture(); f.start(); f.kit(); f.frame();
  assert.equal(f.state().frames[0].stockRegistrations, 0);
  assert.equal(assessRound5Boot(f.state()).pass, true);
  f.state().frames[0].stockRegistrations = null;
  assert.ok(assessRound5Boot(f.state()).problems.includes('zero stock hands registrations not observed'));
  f.window.__integration.menu.hands.targets.push({ name: 'hero', disabled: true });
  f.frame();
  assert.ok(assessRound5Boot(f.state()).problems.includes('stock hands registrations exist during host-owned boot'));
});
