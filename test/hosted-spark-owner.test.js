// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../scripts/run-hosted-on-spark.cjs', import.meta.url), 'utf8');
const spawnExpression = source.match(/spawn\(process\.execPath, (\[[\s\S]*?\]),\n/u)?.[1];
assert.ok(spawnExpression, 'use the actual owner spawn argument array');
const command = (runnerArgs) => Array.from(vm.runInNewContext(spawnExpression, {
  runner: 'runner.mjs', runnerArgs,
  flag: (name) => runnerArgs.find((arg) => arg.startsWith(`--${name}=`))?.slice(name.length + 3),
  browser: { wsEndpoint: () => 'ws://private-owner' },
}));
const values = (args, name) => args.filter((arg) => arg.startsWith(`--${name}=`));

test('owner retains the existing default local runner target', () => {
  const args = command([]);
  assert.deepEqual(values(args, 'url'), ['--url=http://localhost:5173/review/integration.html']);
  assert.deepEqual(values(args, 'local-port'), ['--local-port=5173']);
});

test('a shared-host port is not shadowed by the owner default', () => {
  const args = command(['--local-port=5184']);
  assert.deepEqual(values(args, 'url'), ['--url=http://localhost:5184/review/integration.html']);
  assert.deepEqual(values(args, 'local-port'), ['--local-port=5184']);
});

test('the accepted public baseline URL is not shadowed by a local candidate', () => {
  const url = '--url=https://www.aerobeat-workouts.com/releases/0.1.2/';
  const args = command(['--local-port=5184', url, '--integration']);
  assert.deepEqual(values(args, 'url'), [url]);
  assert.deepEqual(values(args, 'local-port'), ['--local-port=5184']);
  assert.ok(args.includes('--integration'));
});
