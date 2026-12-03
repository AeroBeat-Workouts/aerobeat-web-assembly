// @ts-check
// Format the existing compiled package version and integration source identity; no network or state.
/** @typedef {{product?: unknown, commit?: unknown}} BuildIdentity */
/** @param {BuildIdentity | null | undefined} identity */
export function buildIdentityText(identity) {
  const product = identity?.product, commit = identity?.commit;
  if (typeof product !== 'string' || !/^\d+\.\d+\.\d+(?:[-+][\w.-]+)?$/u.test(product)
    || typeof commit !== 'string' || !/^[a-f\d]{7,64}\+?$/iu.test(commit)) return '';
  return `Version ${product} (build ${commit.replace(/\+$/u, '').slice(0, 8)}${commit.endsWith('+') ? '+' : ''})`;
}
