// @ts-check
// Host XR mode intent only. The browser/renderer remain authoritative for the
// actual session. Request the next mode as soon as the old session ends.
export function createSurroundingsController({ available, entitled, mode, enter, end,
  prepareSwitch = () => {}, completeSwitch = async () => {}, changed = () => {} }) {
  let busy = false, pendingMode = null, status = "", disposed = false;
  const notify = () => { if (!disposed) changed(); };
  const view = () => ({ available: available(), active: mode() === "ar",
    locked: !entitled(), busy, status, pendingMode });
  async function request(wanted) {
    if (disposed || busy) return;
    if (wanted === "ar" && (!entitled() || !available())) return;
    if (mode() === wanted) return;
    busy = true; status = ""; notify();
    try {
      if (wanted === null) {
        pendingMode = null;
        await end();
        return;
      }
      if (mode() !== null) {
        prepareSwitch();
        pendingMode = wanted;
        await end();
        if (disposed) return;
        // Revocation also ends AR, but must never initiate a new session.
        if (!entitled()) {
          pendingMode = "vr";
          status = "Choose Enter VR to continue.";
          return;
        }
      }
      await enter(wanted);
      if (disposed) return;
      if (mode() !== wanted) throw new Error("xr_mode_not_presenting");
      await completeSwitch();
      pendingMode = null;
      status = wanted === "ar" ? "AR is on." : "VR is on.";
    } catch (error) {
      if (disposed) return;
      pendingMode = "vr";
      status = `${wanted === "ar" ? "AR unavailable" : "VR could not start"}: ${error?.message ?? error}. Choose Enter VR to retry in VR.`;
    } finally { busy = false; notify(); }
  }
  return {
    view,
    // This control always means AR on/off. After a refusal, only the separate
    // Enter VR action may accept the explicitly offered VR fallback.
    toggle() { return request(mode() === "ar" ? null : "ar"); },
    enterVr() { return request("vr"); },
    sync: notify,
    destroy() { disposed = true; },
  };
}
