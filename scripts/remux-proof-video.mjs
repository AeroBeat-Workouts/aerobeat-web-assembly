#!/usr/bin/env node
// Preserve the genuine MediaRecorder capture and index a lossless delivery copy.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const run = promisify(execFile);

export async function remuxProofVideo(source) {
  if (typeof source !== 'string' || !source.endsWith('.webm') || source.endsWith('.seekable.webm')) {
    throw new TypeError('An original proof WebM path is required');
  }
  const destination = source.slice(0, -5) + '.seekable.webm';
  await run('ffmpeg', ['-nostdin', '-y', '-v', 'error', '-i', source,
    '-map', '0', '-c', 'copy', '-cues_to_front', '1', destination], { timeout: 120000 });
  const { stdout } = await run('ffprobe', ['-v', 'error', '-show_entries',
    'format=duration', '-of', 'json', destination], { timeout: 30000 });
  const durationSeconds = Number(JSON.parse(stdout).format?.duration);
  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) throw new Error('Remuxed proof has no finite duration');
  // Exercise a real demuxer seek, rather than calling a successful copy seekable.
  const seek = await run('ffmpeg', ['-nostdin', '-v', 'error', '-ss', String(durationSeconds * 0.75),
    '-i', destination, '-an', '-frames:v', '1', '-f', 'framemd5', '-'], { timeout: 30000 });
  if (!seek.stdout.split('\n').some(line => line && !line.startsWith('#'))) throw new Error('Proof seek decoded no frame');
  return { path: destination, rawPath: source, durationSeconds, seekable: true };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  if (process.argv.length < 3) {
    console.error('Usage: node scripts/remux-proof-video.mjs original.webm [...]');
    process.exitCode = 1;
  } else {
    for (const source of process.argv.slice(2)) {
      try { console.log(JSON.stringify(await remuxProofVideo(source))); }
      catch (error) { console.error(`Proof remux failed: ${error.message}`); process.exitCode = 1; }
    }
  }
}
