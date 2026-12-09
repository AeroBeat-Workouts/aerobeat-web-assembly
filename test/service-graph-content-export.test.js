// @ts-check
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";

// Exercise the production callback without replacing pending supplier APIs/types.
const source = await readFile(new URL("../src/service-graph.js", import.meta.url), "utf8");
const start = source.indexOf("exportPackage:");
assert.ok(start >= 0, "native persistence export callback exists");
const callbackSource = source.slice(start, source.indexOf("\n", start)).replace(/^exportPackage:\s*/, "");

test("Root persistence export forwards exact optional signal/checkpoint object and SDK result", () => {
  const calls = [], result = Promise.resolve(new Uint8Array([1, 2, 3]));
  const authoring = { exportPackage(...args) { calls.push(args); return result; } };
  const exportPackage = vm.runInNewContext(`(${callbackSource})`, { authoring });
  const handle = { id: "existing-package" }, signal = new AbortController().signal;
  const options = { signal, beforeContentWork: () => Promise.resolve() };
  assert.equal(exportPackage(handle, options), result);
  assert.equal(calls[0][0], handle); assert.equal(calls[0][1], options);
  assert.equal(exportPackage(handle), result);
  assert.deepEqual(calls[1], [handle, undefined], "no-option callers remain supported");
});
