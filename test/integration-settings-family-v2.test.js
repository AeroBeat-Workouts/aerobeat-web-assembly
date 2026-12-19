import test from 'node:test';
import assert from 'node:assert/strict';
import { settingsFamilyAction } from '../src/integration/settings-family-v2.js';

test('Settings omits Family without a linked-parent service', () => {
  assert.equal(settingsFamilyAction(), undefined);
});
