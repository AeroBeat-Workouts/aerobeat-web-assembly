// @ts-check
// aerobeat-web-assembly-cg4q6: snapshot() hands out the same frozen record until ownership changes.
import assert from "node:assert/strict";
import test from "node:test";
import { AeroGameMediaLeaseCoordinator } from "../src/media-lease-coordinator.js";

const participant = (/** @type {string} */ instanceId, activateLease = () => {}) => ({ instanceId, pauseForLease() {}, activateLease, releaseLease() {} });

test("lease snapshot is reused until the owner, state, generation or resources change", async () => {
  const leases = new AeroGameMediaLeaseCoordinator(), idle = leases.snapshot();
  assert.equal(leases.snapshot(), idle);
  /** @type {any} */ let during;
  const a = participant("a", () => { during = leases.snapshot(); }), b = participant("b");
  leases.register(a); leases.register(b);
  const owned = await leases.requestResources(a, ["audio"]);
  assert.equal(during.state, "transferring");
  assert.deepEqual([owned.ownerInstanceId, owned.state, [...owned.resources]], ["a", "owned", ["audio"]]);
  assert.ok(Object.isFrozen(owned) && Object.isFrozen(owned.resources), "gameplay only reuses fully frozen records");
  assert.equal(leases.snapshot(), owned);
  const renewed = await leases.requestActionResources(a, ["audio"]);
  assert.ok(renewed !== owned && renewed.generation > owned.generation);
  const both = await leases.request(a);
  assert.deepEqual([...both.resources], ["camera", "audio"]);
  const moved = await leases.request(b);
  assert.equal(moved.ownerInstanceId, "b");
  assert.equal(leases.snapshot(), moved);
  assert.equal(idle.state, "idle", "an old record never changes");
});
