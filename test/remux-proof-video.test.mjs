import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { remuxProofVideo } from '../scripts/remux-proof-video.mjs';

const run = promisify(execFile);

test('lossless proof remux preserves raw frames and adds a finite seekable duration', async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'aerobeat-remux-'));
  try {
    const source = path.join(directory, 'actual.webm');
    await run('ffmpeg', ['-nostdin', '-y', '-v', 'error', '-f', 'lavfi', '-i',
      'testsrc2=size=128x80:rate=15', '-t', '1', '-c:v', 'libvpx', '-g', '5', '-live', '1', source]);
    const raw = await readFile(source);
    const before = JSON.parse((await run('ffprobe', ['-v', 'error', '-show_entries',
      'format=duration', '-of', 'json', source])).stdout);
    assert.equal(before.format.duration, undefined, 'fixture reproduces the unindexed MediaRecorder container');
    const result = await remuxProofVideo(source);
    assert.equal(result.path, path.join(directory, 'actual.seekable.webm'));
    assert.equal(result.rawPath, source);
    assert.equal(result.seekable, true);
    assert.ok(result.durationSeconds >= 0.9 && result.durationSeconds <= 1.1);
    assert.deepEqual(await readFile(source), raw, 'the genuine original capture remains unchanged');
    const hashes = async file => (await run('ffmpeg', ['-v', 'error', '-i', file,
      '-map', '0:v:0', '-f', 'framemd5', '-'])).stdout.split('\n')
      .filter(line => line && !line.startsWith('#')).map(line => line.split(',').at(-1).trim());
    const originalFrames = await hashes(source);
    assert.equal(originalFrames.length, 15);
    assert.deepEqual(await hashes(result.path), originalFrames, 'every decoded frame remains identical');
  } finally { await rm(directory, { recursive: true, force: true }); }
});

test('reject non-original inputs without starting a media conversion', async () => {
  for (const source of [null, '', 'proof.mp4', 'proof.seekable.webm']) {
    await assert.rejects(remuxProofVideo(source), /original proof WebM/);
  }
});
