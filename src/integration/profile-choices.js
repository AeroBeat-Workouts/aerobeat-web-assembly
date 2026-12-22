// One instance per signed-in session. Keep the latest selection visible while
// serializing writes so a slow response cannot undo a newer choice.
export function profileChoices(api, current, failed) {
  const confirmed = {}, pending = {}, revision = {};
  return {
    get(key) { return pending[key] ?? confirmed[key]; },
    async load() {
      const before = { ...revision };
      const { status, body } = await api.request('/v1/me');
      if (!current() || status !== 200) return;
      for (const key of ['profileIconId', 'avatar']) {
        if (revision[key] === before[key] && !pending[key]) confirmed[key] = body?.prefs?.[key];
      }
      return body?.prefs;
    },
    async choose(key, value) {
      const saving = key in pending;
      pending[key] = value;
      if (saving) return;
      while (current()) {
        const choice = pending[key];
        let saved = false;
        try {
          const { status, body } = await api.request('/v1/me/prefs', { method: 'PUT', body: { [key]: choice } });
          const echo = body?.prefs?.[key];
          saved = status === 200 && (key === 'avatar'
            ? Object.keys(choice).every(field => echo?.[field] === choice[field]) : echo === choice);
        } catch { /* Restore the last confirmed choice below. */ }
        if (!current()) return;
        revision[key] = (revision[key] ?? 0) + 1;
        if (saved) confirmed[key] = choice;
        if (pending[key] !== choice) continue;
        delete pending[key];
        if (!saved) failed(key);
        return;
      }
    },
  };
}
