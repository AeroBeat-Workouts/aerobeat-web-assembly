// Video is a display preference, not a chart or scoring modifier.
export function videoPreference(storage) {
  const overrides = new Map();
  const key = id => `aerobeat.video.${id ? `athlete.${id}` : 'guest'}`;
  return {
    enabled(id) {
      if (overrides.has(id)) return overrides.get(id);
      try { return storage?.getItem(key(id)) !== 'off'; } catch { return true; }
    },
    set(id, enabled) {
      overrides.set(id, enabled);
      try { storage?.setItem(key(id), enabled ? 'on' : 'off'); } catch { /* session only */ }
    },
    clear(id) {
      overrides.delete(id);
      try { storage?.removeItem(key(id)); } catch { /* unavailable */ }
    },
  };
}
