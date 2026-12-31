// @ts-check
// cg4q6: the media element is cached, and looked up again once replaced or removed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
const method = source.slice(source.indexOf('  videoElement() {'), source.indexOf('\n  }\n', source.indexOf('  videoElement() {')) + 4);

test('videoElement reuses the attached element and finds its replacement', () => {
  class HTMLVideoElement { constructor(root) { this.isConnected = true; this.root = root; } getRootNode() { return this.root; } }
  const context = vm.createContext({ HTMLVideoElement });
  const Game = vm.runInContext(`(class { ${method} })`, context);
  const game = new Game();
  let current = null, lookups = 0;
  game.shadowRoot = { querySelector: () => (lookups++, current) };
  assert.throws(() => game.videoElement(), /Media surface missing/);
  const first = current = new HTMLVideoElement(game.shadowRoot);
  assert.equal(game.videoElement(), first);
  const found = lookups;
  assert.equal(game.videoElement(), first);
  assert.equal(lookups, found);
  first.isConnected = false;
  const second = current = new HTMLVideoElement(game.shadowRoot);
  assert.equal(game.videoElement(), second);
  second.root = {};
  current = null;
  assert.throws(() => game.videoElement(), /Media surface missing/, 'moved out of this game');
});
