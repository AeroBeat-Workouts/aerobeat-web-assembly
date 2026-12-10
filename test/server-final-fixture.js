// @ts-check
// Source-only FINAL v1 metadata with synthetic Ogg bytes; not playable audio/live proof.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { validateAuthoredPackage } from '@aerobeat/web-content-authoring';

export async function serverFinalFixture(id = 'unit-selected-package') {
  const bundle = JSON.parse(readFileSync(new URL('../design/integration-research/b2b-shadowboxr.json', import.meta.url), 'utf8'));
  const audio = new Uint8Array(128);
  audio.set([0x4f, 0x67, 0x67, 0x53]);
  audio.set(new TextEncoder().encode('vorbis'), 30);
  const digest = createHash('sha256').update(audio).digest('hex');
  bundle.audioManifest.source.serverDelivered = true;
  bundle.audioManifest.edits = { leadSeconds: 0, gainDb: 0 };
  bundle.audioManifest.verify = { kind: 'sha256', sha256: digest };
  delete bundle.audioContentHash; // Research-only extra; not in the existing ConvertedBundle v1 contract.
  bundle.packages[0].package.packageId = bundle.packages[0].packageId = id;
  for (const entry of bundle.packages) {
    entry.package.song.audio = { filePath: bundle.songFilename, contentHash: `sha256:${digest}` };
    const validation = await validateAuthoredPackage(entry.package);
    assert.equal(validation.valid, true, JSON.stringify(validation.errors));
    entry.packageHash = validation.packageHash;
  }
  return { bundle, audio };
}
