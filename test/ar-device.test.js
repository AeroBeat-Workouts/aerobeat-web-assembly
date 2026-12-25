import test from 'node:test';
import assert from 'node:assert/strict';
import { createArDevice, defaultModes } from '../src/integration/ar-device.js';
const allowed = async (userAgent, more = {}) => { const d = createArDevice({ userAgent, ...more }); await d.ready; return d.allowed(); };
const factors = formFactors => ({ userAgentData: { getHighEntropyValues: async () => ({ formFactors }) } });
test('AR is offered on headsets and PCs, never on phones or tablets', async () => {
  const android = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 Chrome/140.0.0.0 Mobile Safari/537.36';
  assert.equal(await allowed(android), false);
  assert.equal(await allowed(android, factors(['Mobile'])), false);
  assert.equal(await allowed(android.replace(' Mobile', ''), factors(['Tablet'])), false);
  assert.equal(await allowed('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1'), false);
  assert.equal(await allowed('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1', { maxTouchPoints: 5 }), false);
  assert.equal(await allowed(android, factors(['XR'])), true, 'Android XR headset');
  const desktopMode = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/140.0.0.0 Safari/537.36';
  assert.equal(await allowed(desktopMode, { maxTouchPoints: 5, ...factors(['Tablet']) }), false, 'Android tablet in desktop mode');
  assert.equal(await allowed(desktopMode, { maxTouchPoints: 5, ...factors(['XR']) }), true, 'Android XR in desktop mode');
  assert.equal(await allowed(desktopMode, { maxTouchPoints: 0 }), true, 'Linux PC');
  assert.equal(await allowed('Mozilla/5.0 (X11; Linux x86_64; Quest 3) OculusBrowser/38.0 Chrome/132.0 VR Safari/537.36'), true);
  assert.equal(await allowed('Mozilla/5.0 (Linux; Android 12; Quest 2) OculusBrowser/38.0 Chrome/132.0 Mobile VR Safari/537.36'), true);
  assert.equal(await allowed('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140.0.0.0 Safari/537.36'), true);
});

test('each device type starts with the modes it can really use', async () => {
  const kind = async (userAgent, more = {}) => { const d = createArDevice({ userAgent, ...more }); await d.ready; return d.kind(); };
  assert.equal(await kind('Mozilla/5.0 (X11; Linux x86_64; Quest 3) OculusBrowser/38.0 Chrome/132.0 VR Safari/537.36'), 'headset');
  assert.equal(await kind('Mozilla/5.0 (Linux; Android 10; Pico 4) PicoBrowser/3.3 Chrome/105.0 VR Safari/537.36'), 'headset');
  assert.equal(await kind('Mozilla/5.0 (Linux; Android 14; K) Chrome/140.0 Mobile Safari/537.36', factors(['XR'])), 'headset');
  assert.equal(await kind('Mozilla/5.0 (Linux; Android 14; K) Chrome/140.0 Mobile Safari/537.36', factors(['Mobile'])), 'handheld');
  assert.equal(await kind('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140.0 Safari/537.36', { maxTouchPoints: 10 }), 'desktop', 'Legion Go on Windows');
  const linux = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/140.0.0.0 Safari/537.36';
  assert.equal(await kind(linux, { maxTouchPoints: 10, platform: 'Linux x86_64' }), 'desktop', 'Legion Go on Linux');
  assert.equal(await kind(linux, { maxTouchPoints: 5, platform: 'Linux armv81' }), 'handheld', 'Android tablet in desktop mode');
  assert.equal(await kind('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1', { maxTouchPoints: 5, platform: 'MacIntel' }), 'handheld', 'iPad');
  assert.deepEqual(defaultModes('headset', false), ['vr', 'ar']);
  assert.deepEqual(defaultModes('desktop', false), ['webcam', 'mouse']);
  assert.deepEqual(defaultModes('desktop', true), ['webcam', 'vr', 'mouse']);
  assert.deepEqual(defaultModes('handheld', true), ['webcam', 'mouse'], 'phones never lead with VR');
});
