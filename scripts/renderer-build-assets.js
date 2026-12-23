// @ts-check

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
// Approved renderer metadata (C19), source dcad70e416c9e443221971c0fd7bb043ff272272.
// These assets are additive; the immutable 0.0.13 inventory remains exactly eleven GLBs.
const kneeAssets = Object.freeze([
  { path: "assets/knee-strike/dcad70e4/grabber.glb", bytes: 444468, sha256: "2e659e1dcbb7098bdd9ab64ac8c78ab23fcc9b090206a296293df61a8886b072" },
  { path: "assets/knee-strike/dcad70e4/target.glb", bytes: 174444, sha256: "64f7b7e069b590a6b472e409e8ad41371ff335d4039f18b55131e009b392efcd" },
  { path: "assets/knee-strike/dcad70e4/trail.glb", bytes: 25740, sha256: "5649696805a7a86e35f4ebaeea6a8787961aab237c7239022556ba1a00cd2fa8" }
]);
// a21gi: lane-change ">>" final note and its follow-through orb (additive, beside 0.0.13).
const laneChangeAssets = Object.freeze([
  { path: "assets/lane-change/v1/double-chevron-v1.glb", bytes: 198812, sha256: "332d89e2bb1c3ed4635a674befe884aebd6fd9f2ec42e0c4f735580cb997aedf" },
  { path: "assets/lane-change/v1/outlined-orb-v1.glb", bytes: 13512, sha256: "f1191cb09df83db48e14bd4944cf224349fd34863fafba334dfa4cb9c3eae334" }
]);

/** Collect checked bytes from the build's selected renderer, never another checkout.
 * @param {string} rendererPath
 * @param {{includeMetadata?: boolean}} [options]
 * @returns {Array<[string, Buffer]>}
 */
export function collectRendererBuildAssets(rendererPath, { includeMetadata = false } = {}) {
  const gameplayPath = resolve(rendererPath, "assets/gameplay/0.0.13");
  const inventoryBytes = readFileSync(resolve(gameplayPath, "inventory.v1.json"));
  if (sha256(inventoryBytes) !== "77e90badd35b8e21460045f05ab669d624bd6249b1b248609f32778b48660123") throw new Error("Linked renderer gameplay inventory hash drifted");
  const proofBytes = readFileSync(resolve(gameplayPath, "proof.v1.json"));
  if (sha256(proofBytes) !== "0bbf78d723babd15150b8dfbf544f5b289673bdf98f9ddc738c46fa682d1ebdb") throw new Error("Linked renderer gameplay proof hash drifted");
  const inventory = JSON.parse(inventoryBytes.toString("utf8"));
  const glbs = inventory.payload.filter((entry) => entry.path.endsWith(".glb"));
  if (inventory.expected_asset_count !== 11 || inventory.immutable !== true || glbs.length !== 11) throw new Error("Linked renderer gameplay GLB inventory drifted");
  const legacy = (includeMetadata ? inventory.payload : glbs).map((entry) => ({ ...entry, path: `assets/gameplay/0.0.13/${entry.path}` }));
  return [...legacy, ...kneeAssets, ...laneChangeAssets].map((entry) => {
    const source = readFileSync(resolve(rendererPath, entry.path));
    if (source.byteLength !== entry.bytes || sha256(source) !== entry.sha256) throw new Error(`Linked renderer gameplay asset drifted: ${entry.path}`);
    return [entry.path, source];
  });
}
