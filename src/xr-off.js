// @ts-check
// DIAGNOSTIC BUILD ONLY (aerobeat-web-assembly-cg4q6), never installed.
// ?xroff=hud,judge,notes,hands turns off parts of a playing VR song to find what costs refreshes.
// judge runs the game logic on one frame in four; the others turn their part off fully.
const parts = new Set((new URLSearchParams(globalThis.location?.search ?? "").get("xroff") ?? "").split(",").filter(Boolean));
/** Times each switch acted, so a run can prove it took effect. @type {Record<string, number>} */
const counts = {};
if (parts.size) /** @type {any} */ (globalThis).__xrOff = { parts: [...parts], counts };
/** @param {"hud"|"judge"|"notes"|"hands"} part */
export function xrOff(part) {
  if (!parts.has(part)) return false;
  counts[part] = (counts[part] ?? 0) + 1;
  return true;
}
