// @ts-check
// Host XR mode intent only. The browser/renderer remain authoritative for the
// actual session. Ending a session NEVER chains a request across an awaited end.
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
      if (mode() !== null) {
        prepareSwitch();
        pendingMode = wanted;
        await end();
        if (disposed) return;
        status = wanted === "ar" ? "VR ended. Select Show Surroundings again to enter AR."
          : "AR ended. Choose Enter VR to continue.";
        return; // A fresh physical click/select is required for the next request.
      }
      // Called immediately, still inside this request's browser/XR user action.
      await enter(wanted);
      if (disposed) return;
      if (mode() !== wanted) throw new Error("xr_mode_not_presenting");
      await completeSwitch();
      pendingMode = null;
      status = wanted === "ar" ? "Show Surroundings is on." : "VR is on.";
    } catch (error) {
      if (disposed) return;
      pendingMode = "vr";
      status = `${wanted === "ar" ? "Show Surroundings unavailable" : "VR could not start"}: ${error?.message ?? error}. Choose Enter VR to retry in VR.`;
    } finally { busy = false; notify(); }
  }
  return {
    view,
    // This control always means AR on/off. After a refusal, only the separate
    // Enter VR action may accept the explicitly offered VR fallback.
    toggle() { return request(mode() === "ar" ? "vr" : "ar"); },
    enterVr() { return request("vr"); },
    sync: notify,
    destroy() { disposed = true; },
  };
}
