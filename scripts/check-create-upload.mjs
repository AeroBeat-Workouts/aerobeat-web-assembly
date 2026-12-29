import assert from 'node:assert/strict';

// Start in signed-in desktop Create with the upload category visible. Do not submit.
export async function checkCreateUpload(page, { tap, state, shot }) {
  const assertForm = async open => {
    const { signedIn, route, keys } = await state();
    assert(signedIn && route === 'create');
    assert(!keys.includes('create-upload'), 'unexpected second upload launcher');
    for (const key of ['upload-link', 'upload-add', 'upload-close']) assert.equal(keys.includes(key), open, key);
  };
  await tap('search-radio-3');
  await assertForm(true);
  await shot('initial');
  await tap('upload-link');
  const input = page.locator('input:focus');
  await input.waitFor({ state: 'attached' });
  await shot('focused');
  const value = 'https://example.invalid/test';
  await page.keyboard.type(value);
  assert.deepEqual(await input.evaluate(el => [el.value, el.selectionStart, el.selectionEnd]),
    [value, value.length, value.length]);
  await shot('typed');
  await page.keyboard.press('Enter');
  await input.waitFor({ state: 'detached' });
  await assertForm(true);
  await shot('done');
  await tap('upload-close');
  await assertForm(false);
  assert((await state()).keys.includes('search-radio-3'));
}
