// @ts-check
// SOURCE ONLY: executes the actual standalone script with DOM/camera/recorder doubles.
// No browser, real camera, encoded-video validity or screenshot acceptance is claimed.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
const base = new URL('../design/webcam-capture/', import.meta.url);
const script = readFileSync(new URL('capture.js', base), 'utf8');
const html = readFileSync(new URL('index.html', base), 'utf8');

async function fixture(options = {}) {
  const elements = {}, windows = {}, intervals = new Map(), recorders = [], requests = [], urls = [], revoked = [], downloads = [];
  let now = 0, timerId = 0, trackStops = 0;
  const track = { stop() { trackStops++; }, addEventListener(name, fn) { this[name] = fn; } };
  const stream = { getTracks: () => [track] };
  for (const id of ['preview', 'record', 'download', 'status', 'step', 'timer']) {
    elements[id] = { disabled: ['record','download'].includes(id), textContent: '', dataset: {},
      addEventListener(name, fn) { this[name] = fn; },
      click() { if (!this.disabled) this['click-handler']?.(); },
      async play() { if (options.playError) throw new Error('blocked'); },
    };
    elements[id].addEventListener = function(name, fn) { this[name === 'click' ? 'click-handler' : name] = fn; };
  }
  class Recorder {
    static isTypeSupported(type) { return !options.unsupported && type === (options.mime ?? 'video/webm;codecs=vp8'); }
    constructor(input, config) {
      if (options.constructorError) throw new Error('unsupported');
      this.input = input; this.config = config; this.state = 'inactive'; recorders.push(this);
    }
    start(timeslice) { this.timeslice = timeslice; if (options.startError) throw new Error('start failed'); this.state = 'recording'; }
    stop() { this.state = 'inactive'; this.stopCalls = (this.stopCalls ?? 0) + 1; }
    finish(parts = ['original-camera-chunk']) {
      for (const value of parts) this.ondataavailable({ data: new Blob([value], { type: this.config.mimeType }) });
      this.onstop();
    }
  }
  const context = {
    document: { getElementById: id => elements[id], body: { appendChild() {} },
      createElement(tag) { assert.equal(tag, 'a'); return { click() { downloads.push({ href: this.href, download: this.download }); }, remove() {} }; } },
    window: { addEventListener(name, fn) { windows[name] = fn; } },
    navigator: options.noCameraApi ? {} : { mediaDevices: { async getUserMedia(request) {
      requests.push(request);
      if (options.denied) throw new Error('NotAllowedError');
      if (options.cameraPromise) return options.cameraPromise;
      return stream;
    } } },
    performance: { now: () => now },
    setInterval(fn) { const id = ++timerId; intervals.set(id, fn); return id; },
    clearInterval(id) { intervals.delete(id); },
    URL: { createObjectURL(blob) { const url = `blob:local/${urls.length+1}`; urls.push({ url, blob }); return url; }, revokeObjectURL(url) { revoked.push(url); } },
    Blob,
  };
  if (!options.noRecorder) context.MediaRecorder = Recorder;
  vm.runInNewContext(script, context);
  await new Promise(setImmediate);
  return { elements, stream, track, windows, intervals, recorders, requests, urls, revoked, downloads,
    stops: () => trackStops,
    advance(ms) { now += ms; for (const fn of [...intervals.values()]) fn(); },
  };
}

test('page has exactly the two requested controls, local assets, uncut preview and complete readable script', () => {
  const openingTags = [...html.matchAll(/<([a-z][a-z0-9-]*)\b/g)];
  assert.equal(openingTags.filter(([, name]) => name === 'button').length, 2);
  assert.match(html, /id="record"[^>]*disabled>Record/);
  assert.match(html, /id="download"[^>]*disabled>Download video/);
  assert.match(html, /<video[^>]*autoplay muted playsinline/);
  assert.match(html, /object-fit: contain/);
  assert.match(html, /aria-live="polite"/);
  for (const text of ['No upload', '4 seconds', '15 seconds', '20 seconds', '3 seconds', 'on each side', 'jabs, hooks and uppercuts']) assert.ok(html.includes(text), text);
  assert.match(html, /script src="\.\/capture\.js" defer/);
  assert.doesNotMatch(html, /https?:\/\/|<canvas|<iframe|<form/i);
  assert.doesNotMatch(script, /\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|localStorage|sessionStorage|indexedDB|captureStream|drawImage|OffscreenCanvas/);
});

test('front camera uses ideal landscape720p, no audio, and records original stream with supported WebM', async () => {
  const f = await fixture(), e = f.elements;
  assert.equal(f.requests.length, 1);
  const request = f.requests[0];
  assert.equal(request.audio, false); assert.equal(request.video.width.ideal, 1280); assert.equal(request.video.height.ideal, 720);
  assert.equal(request.video.aspectRatio.ideal, 16/9); assert.equal(request.video.facingMode.ideal, 'user');
  assert.equal(e.preview.srcObject, f.stream); assert.equal(e.record.disabled, false); assert.equal(e.download.disabled, true);
  e.record.click();
  const r = f.recorders[0];
  assert.equal(r.input, f.stream); assert.equal(r.config.mimeType, 'video/webm;codecs=vp8'); assert.equal(r.timeslice, 1000);
  assert.equal(e.record.textContent, 'Stop'); assert.equal(e.timer.textContent, '10'); assert.equal(e.download.disabled, true);
});

test('full wall-clock guide includes genuine4secondstill stage and auto-stops after70seconds', async () => {
  const f = await fixture(), e = f.elements;
  e.record.click();
  f.advance(10000); assert.match(e.step.textContent, /Get into a T-pose/); assert.equal(e.timer.textContent, '3');
  f.advance(3000); assert.equal(e.step.textContent, 'T-pose: hold STILL.'); assert.equal(e.timer.textContent, '4');
  f.advance(3999); assert.equal(e.timer.textContent, '1'); assert.match(e.step.textContent, /STILL/);
  f.advance(1); assert.match(e.step.textContent, /^Flow:/); assert.equal(e.timer.textContent, '15');
  f.advance(15000); assert.match(e.step.textContent, /^Boxing:/); assert.equal(e.timer.textContent, '15');
  f.advance(15000); assert.match(e.step.textContent, /5 on EACH side/); assert.equal(e.timer.textContent, '20');
  f.advance(20000); assert.match(e.step.textContent, /^Arms down/); assert.equal(e.timer.textContent, '3');
  f.advance(3000); assert.equal(f.recorders[0].stopCalls, 1); assert.equal(e.record.disabled, true); assert.equal(e.record.textContent, 'Stopping…');
  assert.equal(f.intervals.size, 0); assert.equal(e.download.disabled, true);
  f.recorders[0].finish(); assert.equal(e.download.disabled, false); assert.equal(e.record.textContent, 'Record');
});

test('manual Stop saves only received chunks, Download is local, re-record revokes stale clip, unload stops tracks', async () => {
  const f = await fixture(), e = f.elements;
  e.download.click(); assert.equal(f.downloads.length, 0);
  e.record.click(); f.advance(2500); e.record.click();
  f.recorders[0].finish(['camera-chunk-a', 'camera-chunk-b']);
  assert.equal(await f.urls[0].blob.text(), 'camera-chunk-acamera-chunk-b');
  assert.match(f.urls[0].blob.type, /^video\/webm/);
  e.download.click(); assert.deepEqual(f.downloads, [{ href: 'blob:local/1', download: 'webcam-capture.webm' }]);
  e.record.click(); assert.deepEqual(f.revoked, ['blob:local/1']); assert.equal(e.download.disabled, true);
  f.windows.beforeunload(); f.windows.pagehide();
  assert.equal(f.stops(), 1); assert.equal(f.recorders[1].stopCalls, 1); assert.equal(f.intervals.size, 0);
  assert.equal(e.preview.srcObject, null); assert.equal(e.record.disabled, true);
  f.recorders[1].finish(); assert.equal(f.urls.length, 1, 'late stop event cannot recreate a URL after unload');
});

test('saved clip URL is revoked on exit even without another recording', async () => {
  const f = await fixture(); f.elements.record.click(); f.elements.record.click(); f.recorders[0].finish();
  f.windows.pagehide(); assert.deepEqual(f.revoked, ['blob:local/1']); assert.equal(f.elements.download.disabled, true);
});

test('permission denial, unsupported WebM and missing camera API leave controls honestly disabled', async () => {
  for (const [options, message] of [[{denied:true}, /Could not open your webcam/], [{unsupported:true}, /cannot record WebM/], [{noRecorder:true}, /cannot record WebM/], [{noCameraApi:true}, /HTTPS/]]) {
    const f = await fixture(options);
    assert.equal(f.elements.record.disabled, true); assert.equal(f.elements.download.disabled, true);
    assert.match(f.elements.status.textContent, message); assert.equal(f.recorders.length, 0); assert.equal(f.urls.length, 0);
  }
});

test('recorder failures and empty recordings never expose a stale or fake download', async () => {
  for (const options of [{constructorError:true}, {startError:true}]) {
    const f = await fixture(options); f.elements.record.click();
    assert.equal(f.elements.download.disabled, true); assert.equal(f.elements.record.disabled, false);
    assert.match(f.elements.status.textContent, /could not start/); assert.equal(f.urls.length, 0);
  }
  const f = await fixture(); f.elements.record.click(); f.elements.record.click(); f.recorders[0].finish([]);
  assert.equal(f.elements.download.disabled, true); assert.match(f.elements.status.textContent, /No video/);
  f.elements.record.click(); f.recorders[1].onerror(); f.recorders[1].finish();
  assert.equal(f.urls.length, 0); assert.equal(f.intervals.size, 0); assert.equal(f.elements.record.textContent, 'Record');
});

test('an inactive recorder error cannot re-arm Record before its final stop drains', async () => {
  const f = await fixture(); f.elements.record.click();
  const r = f.recorders[0]; r.state = 'inactive'; r.onerror();
  assert.equal(f.elements.record.disabled, true); assert.equal(f.intervals.size, 0);
  f.elements.record.click(); assert.equal(f.recorders.length, 1);
  r.finish(); assert.equal(f.urls.length, 0); assert.equal(f.elements.download.disabled, true);
  assert.equal(f.elements.record.disabled, false);
});

test('lost camera stops recording, permits the received clip download, and disables re-record until reload', async () => {
  const f = await fixture(); f.elements.record.click(); f.track.ended(); f.recorders[0].finish();
  assert.equal(f.recorders[0].stopCalls, 1); assert.equal(f.elements.download.disabled, false);
  assert.equal(f.elements.record.disabled, true); assert.match(f.elements.status.textContent, /Camera stopped/);
});

test('camera permission resolving after exit cannot leak a camera track or re-enable controls', async () => {
  let resolve;
  const cameraPromise = new Promise(r => { resolve = r; });
  const f = await fixture({ cameraPromise }); f.windows.pagehide(); resolve(f.stream); await new Promise(setImmediate);
  assert.equal(f.stops(), 1); assert.equal(f.elements.record.disabled, true); assert.equal(f.elements.preview.srcObject, null);
});
