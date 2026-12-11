// @ts-check

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { decode, encodeVorbis } from "../src/integration/generated-audio-codecs.js";

// Deterministic original synthetic audio, not music/provider data.
function fixture(sampleRate = 44100, count = 2) {
  return {
    sampleRate,
    channels: Array.from({ length: count }, (_, channel) => Float32Array.from(
      { length: Math.floor(sampleRate * 0.75) },
      (_, index) => 0.4 * Math.sin(2 * Math.PI * (channel ? 880 : 440) * index / sampleRate)
    ))
  };
}

function assertSignal(actual, expected) {
  assert.equal(actual.sampleRate, expected.sampleRate);
  assert.equal(actual.channels.length, expected.channels.length);
  for (let channel = 0; channel < expected.channels.length; channel++) {
    const original = expected.channels[channel];
    const decoded = actual.channels[channel];
    assert.equal(decoded.length, original.length, "exact PCM frame count / Ogg end granule");
    let squaredError = 0;
    let energy = 0;
    for (let index = 0; index < original.length; index++) {
      squaredError += (decoded[index] - original[index]) ** 2;
      energy += decoded[index] ** 2;
    }
    assert.ok(Math.sqrt(squaredError / original.length) < 0.015, "lossy signal remains aligned and recognisable");
    assert.ok(energy / decoded.length > 0.06, "not silence or fake container output");
  }
}

for (const [sampleRate, channels] of [[44100, 2], [48000, 1]]) {
  test(`actual browser WASM quality6 Ogg round trip: ${sampleRate}Hz / ${channels}ch`, async () => {
    const pcm = fixture(sampleRate, channels);
    const originals = pcm.channels.map((channel) => channel.slice());
    const bytes = await encodeVorbis(pcm, { quality: 6 });
    assert.ok(bytes instanceof Uint8Array);
    assert.equal(new TextDecoder().decode(bytes.subarray(0, 4)), "OggS");
    assert.ok(new TextDecoder("latin1").decode(bytes).includes("vorbis"));
    // Use an offset view to catch accidental decoding of the whole backing buffer.
    const padded = new Uint8Array(bytes.length + 16);
    padded.set(bytes, 8);
    assertSignal(await decode(padded.subarray(8, 8 + bytes.length)), pcm);
    assert.deepEqual(pcm.channels, originals, "caller PCM is never mutated");
  });
}

test("independent FFmpeg decodes actual browser output and browser decodes FFmpeg fixture", async (t) => {
  const available = spawnSync("ffmpeg", ["-version"]);
  if (available.error?.code === "ENOENT") return t.skip("optional local ffmpeg is unavailable");
  assert.equal(available.status, 0, available.stderr?.toString());
  const pcm = fixture(44100, 2);
  const encoded = await encodeVorbis(pcm, { quality: 6 });
  const decoded = spawnSync("ffmpeg", ["-v", "error", "-i", "pipe:0", "-f", "f32le", "-acodec", "pcm_f32le", "pipe:1"], { input: encoded, maxBuffer: 4 * 1024 * 1024 });
  assert.equal(decoded.status, 0, decoded.stderr?.toString());
  const interleaved = new DataView(decoded.stdout.buffer, decoded.stdout.byteOffset, decoded.stdout.byteLength);
  // FFmpeg's Vorbis decoder trims 128 tail frames here, unlike decodeFile.
  // Check that known difference and compare every common frame without shifting.
  const frames = decoded.stdout.length / 8;
  assert.equal(frames, pcm.channels[0].length - 128);
  const channels = pcm.channels.map((_, channel) => Float32Array.from({ length: frames }, (_, index) => interleaved.getFloat32((index * 2 + channel) * 4, true)));
  assertSignal({ sampleRate: 44100, channels }, { sampleRate: 44100, channels: pcm.channels.map((channel) => channel.subarray(0, frames)) });
  const external = spawnSync("ffmpeg", ["-v", "error", "-f", "lavfi", "-i", "sine=frequency=440:sample_rate=32000:duration=0.5", "-c:a", "libvorbis", "-q:a", "6", "-f", "ogg", "pipe:1"], { maxBuffer: 1024 * 1024 });
  assert.equal(external.status, 0, external.stderr?.toString());
  const source = await decode(new Uint8Array(external.stdout));
  assert.equal(source.sampleRate, 32000);
  assert.equal(source.channels.length, 1);
  assert.equal(source.channels[0].length, 16000);
  assert.ok(source.channels[0].some((sample) => Math.abs(sample) > 0.1));
});

// Reproduce VLC-style end granule ahead of physically decoded frames, as in
// verified BeatSaver5E. Change a synthetic container, never the real source.
function withEndGranule(source, frames) {
  const bytes = source.slice();
  let offset = 0, last = 0;
  while (offset < bytes.length) {
    last = offset;
    const segments = bytes[offset + 26];
    let length = 27 + segments;
    for (let index = 0; index < segments; index++) length += bytes[offset + 27 + index];
    offset += length;
  }
  assert.equal(offset, bytes.length);
  assert.ok(bytes[last + 5] & 4, "final page is end-of-stream");
  const view = new DataView(bytes.buffer);
  view.setBigUint64(last + 6, BigInt(frames), true);
  view.setUint32(last + 22, 0, true);
  let crc = 0;
  for (let index = last; index < bytes.length; index++) {
    crc ^= bytes[index] << 24;
    for (let bit = 0; bit < 8; bit++) crc = crc & 0x80000000 ? (crc << 1) ^ 0x04c11db7 : crc << 1;
  }
  view.setUint32(last + 22, crc >>> 0, true);
  return bytes;
}

test("decode real Vorbis with end granule63 frames ahead without rejecting or padding PCM (5E regression)", async () => {
  const original = fixture();
  // This bounded actual libvorbis fixture physically decodes33344 frames when
  // not trimmed by its end granule (independently confirmed with libvorbis).
  const bytes = withEndGranule(await encodeVorbis(original, { quality: 6 }), 33344 + 63);
  const pcm = await decode(bytes);
  assert.equal(pcm.sampleRate, 44100);
  assert.equal(pcm.channels.length, 2);
  assert.equal(pcm.channels[0].length, 33344, "return decoded frames, not invented end-granule padding");
  assert.equal(pcm.channels[1].length, 33344);
  assertSignal({ sampleRate: pcm.sampleRate, channels: pcm.channels.map(channel => channel.subarray(0, original.channels[0].length)) }, original);
});

test("quality is the native -1..10 scale, defaults to 6, and is not silently normalized", async () => {
  const pcm = fixture();
  const quality6 = await encodeVorbis(pcm);
  const quality0 = await encodeVorbis(pcm, { quality: 0 });
  // Vorbis identification header carries the quality-dependent nominal bitrate.
  const nominal = (bytes) => new DataView(bytes.buffer, bytes.byteOffset).getInt32(28 + 20, true);
  assert.equal(nominal(quality6), 192000);
  assert.ok(nominal(quality0) < nominal(quality6));
  for (const quality of [NaN, Infinity, -2, 11]) {
    await assert.rejects(encodeVorbis(pcm, { quality }), /quality/);
  }
});

test('actual chunked encoder stops at a browser-task cancellation boundary', async t => {
  const controller = new AbortController(), reason = new DOMException('fixture cancelled', 'AbortError');
  const timer = globalThis.setTimeout; let yields = 0;
  t.mock.method(globalThis, 'setTimeout', (callback, delay, ...args) => {
    if (delay === 0) { yields++; controller.abort(reason); }
    return timer(callback, delay, ...args);
  });
  await assert.rejects(encodeVorbis(fixture(), { quality: 6, signal: controller.signal }), error => error === reason);
  assert.ok(yields >= 1, 'actual encoder reached an event-loop yield, not a fake codec');
});

test("reject invalid PCM and unsupported/corrupt source instead of inventing playable output", async () => {
  for (const pcm of [
    { sampleRate: 44100, channels: [] },
    { sampleRate: 44100, channels: [new Float32Array(1), new Float32Array(2)] },
    { sampleRate: 0, channels: [new Float32Array(2)] },
    { sampleRate: 44100, channels: [Float32Array.of(NaN)] },
    { sampleRate: 44100, channels: [Float32Array.of(1.1)] }
  ]) await assert.rejects(encodeVorbis(pcm), /PCM/);
  await assert.rejects(decode(new Uint8Array()), /nonempty/);
  await assert.rejects(decode(new TextEncoder().encode("not Ogg Vorbis")), /decode Ogg Vorbis/);
});
