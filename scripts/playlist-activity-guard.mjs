// Warm-only workout runs observe the normal playlist start and finish without
// writing either to the service. Other requests remain subject to the caller's guard.
export function playlistActivityGuard(playlist) {
  let count = 0;
  return {
    get count() { return count; },
    assertComplete() {
      if (count !== 2) throw new Error(`Expected playlist start and finish; intercepted ${count} of 2`);
    },
    async intercept(route) {
      const request = route.request();
      if (request.method() !== 'POST' || request.url() !== 'https://api.aerobeat-workouts.com/v1/activity') return false;
      const body = request.postDataJSON();
      if (body?.kind !== 'playlist_play' || body.playlist !== playlist) return false;
      if (count === 0 ? body.completed !== undefined || body.partial !== undefined
        : count !== 1 || body.completed !== true || body.partial !== false) return false;
      count++;
      await route.abort('blockedbyclient');
      return true;
    }
  };
}
