// @ts-check
// Source-only transport fixture: valid bounded provider ZIP, synthetic (not playable) Ogg.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { unzipSync, zipSync } from 'fflate';
import { inspectBeatSaverArchive, computeBeatSaverMapHash } from '@aerobeat/web-vendor-beatsaver';
import { createSyntheticBeatSaverZip } from '../node_modules/@aerobeat/web-vendor-beatsaver/scripts/fixture-helpers.js';
import { serverFinalFixture } from './server-final-fixture.js';

export const sourceDownloadUrl = 'https://cdn.beatsaver.com/unit-source.zip';
export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

export async function sourceAudioFixture(id = 'unit-selected-package', mapId = '2144') {
  const { bundle, audio } = await serverFinalFixture(id);
  const entries = unzipSync(createSyntheticBeatSaverZip(2));
  entries['Audio/Song.egg'] = audio;
  // A decoy makes extension-first or first-entry selection fail the audio digest.
  entries['decoy.ogg'] = Uint8Array.of(79, 103, 103, 83, 99);
  const archive = zipSync(entries, { level: 0, mtime: new Date('2020-01-01T00:00:00Z') });
  const inspected = await inspectBeatSaverArchive(archive);
  const sourceVersionHash = await computeBeatSaverMapHash(inspected);
  bundle.audioManifest.source = { provider: 'beatsaver', mapId, serverDelivered: false,
    archiveSha256: sha256(archive), sourceVersionHash, sourceDownloadUrl, entry: inspected.manifest.audioPath };
  assert.equal(sourceVersionHash.length, 40);
  assert.equal(bundle.audioManifest.verify.sha256, sha256(audio));
  return { bundle, audio, archive, sourceDownloadUrl };
}

/** Explicit injected-fetch route, never a global fetch or SDK replacement. */
export function providerZipResponse(input, options, archive) {
  if (String(input) !== sourceDownloadUrl) return null;
  assert.equal(new Headers(options?.headers).get('authorization'), null, 'provider ZIP must not receive the API bearer');
  assert.notEqual(options?.credentials, 'include');
  return new Response(archive, { headers: { 'content-type': 'application/zip', 'content-length': String(archive.length) } });
}
