// Order belongs to one opening of Preview. Keep the catalog and map identities intact.
export function shufflePreview(maps, random = Math.random) {
  const next = maps.slice();
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  if (next.length > 1 && next.every((map, i) => map === maps[i])) next.push(next.shift());
  return next;
}

export function previewQueue(maps, edits) {
  const included = maps.filter(map => !map.removed && !edits?.get(map)?.skipped);
  return included.length === maps.length ? maps : included;
}
