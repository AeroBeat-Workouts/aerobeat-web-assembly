// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, chmodSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const publisher = resolve('scripts/release/publish.sh');
const bucket = 's3://aerobeat-site-843645575621';
const kept = { product: '0.1.1', commit: 'a'.repeat(40) };
const newer = { product: '0.1.2', commit: 'b'.repeat(40) };

function fixture(t, mode = '') {
  const dir = mkdtempSync(join(tmpdir(), 'aerobeat-publish-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const bin = join(dir, 'bin');
  mkdirSync(bin);
  mkdirSync(join(dir, 'website', 'ops'), { recursive: true });
  writeFileSync(join(dir, 'kept.json'), JSON.stringify(kept));
  writeFileSync(join(dir, 'live.json'), JSON.stringify(newer));
  writeFileSync(join(dir, 'calls'), '');
  function executable(path, body) {
    writeFileSync(path, `#!${process.execPath}\n${body}`);
    chmodSync(path, 0o755);
  }
  executable(join(bin, 'aws'), `
    const fs = require('node:fs'), p = require('node:path');
    const d = process.env.PUBLISH_FIXTURE;
    let a = process.argv.slice(2);
    fs.appendFileSync(p.join(d, 'calls'), JSON.stringify(a)+'\\n');
    a = a.slice(2); // --profile aerobeat
    if (a[0] === 's3' && a[1] === 'ls') process.exit(0);
    if (a[0] === 's3' && a[1] === 'sync') {
      fs.copyFileSync(p.join(d, 'kept.json'), p.join(a[3], 'version.json'));
      fs.writeFileSync(p.join(a[3], 'index.html'), '<html>kept</html>');
      process.exit(0);
    }
    if (a[0] === 's3' && a[1] === 'cp') {
      if (process.env.PUBLISH_MODE === 'copy-fail') process.exit(9);
      if (process.env.PUBLISH_MODE !== 'stale') {
        const value = JSON.parse(fs.readFileSync(p.join(d, 'kept.json')));
        if (process.env.PUBLISH_MODE === 'wrong-commit') value.commit = 'c'.repeat(40);
        fs.writeFileSync(p.join(d, 'live.json'), JSON.stringify(value));
      }
      process.exit(0);
    }
    if (a[0] === 'cloudfront' && a[1] === 'create-invalidation') {
      console.log('{}'); process.exit(0);
    }
    throw Error('Unexpected AWS call: '+JSON.stringify(a));
  `);
  executable(join(bin, 'curl'), `
    const fs = require('node:fs'), p = require('node:path');
    const a = process.argv.slice(2), d = process.env.PUBLISH_FIXTURE;
    fs.appendFileSync(p.join(d, 'calls'), JSON.stringify(['curl', ...a])+'\\n');
    fs.copyFileSync(p.join(d, 'live.json'), a[a.indexOf('-o')+1]);
  `);
  // Reproduce the observed website sync: success, but an older same-size file
  // does not replace current root contents. Only explicit COPY can restore it.
  executable(join(dir, 'website', 'ops', 'deploy.sh'), `
    const fs = require('node:fs'), p = require('node:path');
    fs.appendFileSync(p.join(process.env.PUBLISH_FIXTURE, 'calls'), '["website-sync-skipped"]\\n');
  `);
  const env = {
    ...process.env, PATH: `${bin}:${process.env.PATH}`,
    AWS: join(bin, 'aws'), WEBSITE: join(dir, 'website'),
    PUBLISH_FIXTURE: dir, PUBLISH_MODE: mode,
  };
  return {
    run: (args = ['--apply', '--stable-approved']) => spawnSync('bash', [publisher, 'promote-stable', '0.1.1', ...args], { env, encoding: 'utf8' }),
    live: () => JSON.parse(readFileSync(join(dir, 'live.json'), 'utf8')),
    calls: () => readFileSync(join(dir, 'calls'), 'utf8').trim().split('\n').filter(Boolean).map(line => JSON.parse(line)),
  };
}

test('rollback force-copies kept objects despite successful older same-size sync and verifies root', t => {
  assert.equal(JSON.stringify(kept).length, JSON.stringify(newer).length);
  const f = fixture(t);
  const r = f.run();
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(f.live(), kept);
  const copies = f.calls().filter(a => a.includes('cp'));
  assert.equal(copies.length, 1);
  assert.deepEqual(copies[0], ['--profile', 'aerobeat', 's3', 'cp', `${bucket}/releases/0.1.1/`, `${bucket}/`, '--recursive', '--exclude', 'assets/*', '--only-show-errors']);
  assert.ok(f.calls().some(a => a[0] === 'curl'));
  assert.match(r.stdout, /Verified promoted root: 0\.1\.1/);
});

for (const mode of ['stale', 'wrong-commit']) {
  test(`promotion refuses success when actual root readback is ${mode}`, t => {
    const r = fixture(t, mode).run();
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /promoted version mismatch/);
    assert.doesNotMatch(r.stdout, /^Promoted /m);
  });
}

test('failed forced copy stops before readback or promotion success', t => {
  const f = fixture(t, 'copy-fail');
  const r = f.run();
  assert.equal(r.status, 9);
  assert.ok(!f.calls().some(a => a[0] === 'curl'));
  assert.doesNotMatch(r.stdout, /^Promoted /m);
});

test('standing approval remains required before public actions', t => {
  const f = fixture(t);
  const r = f.run(['--apply']);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /needs --stable-approved/);
  assert.deepEqual(f.calls(), []);
});

test('dry run prints forced copy and readback but performs no external action', t => {
  const f = fixture(t);
  const r = f.run([]);
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(f.calls(), []);
  assert.deepEqual(f.live(), newer);
  assert.match(r.stdout, /s3 cp/);
  assert.match(r.stdout, /live-version\.json/);
});
