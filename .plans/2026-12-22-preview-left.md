# Playlist Preview: completion and Scoreboard

In progress · aerobeat-web-assembly-fmzs2 · session-1916e207-b959-47b5-9d19-a0b68fb43901 · Goal cap: Maximum safe integer

**Decision:** Keep the approved left panel. Completion must agree with covers even when scores cannot load. Next: compare the v3 inventory and workout save/read paths with the service contract. Send causes to bb75 before changing code.

## Tasks and references

1. Diagnose Derrick's Dec 22, 2:11 PM ET Quest 3 report (verbatim in fmzs2). Inspect Game 06b64673 and UI efdc0303 on isolated fix/preview-left branches. Read-only research launched and verified running: 0164f2f6-dff7-4f68-b8ff-8c9708e70943 inventories UI elements and roles; 26faef91-c174-478d-b300-e1060af941e8 traces client persistence and keys. a647 checks service source and existing records only.
2. Integrate cs2px from 992441ca via view.completionState(kind, originalRecord). Preserve 5ba9's readNow sharing and account retry work. Distinguish loading, failure, empty and real scores in existing space. Retry without bursts and refresh on finish. Update component contracts and check affected README guidance.
3. Validate song and playlist, Guest/Free/Pro, Personal/Friends/Global, finish → reopen, failed reads and recovery. Use real flat and IWER builds with stub responses and production blocked. Spark D only under Backend3 claim, CPU only, nice 19, ≤4 cores, <8 GiB, one headless browser under /tmp/aerobeat-sparkd-browser.lock. No Pico runs, headset or glitch. Tracker keys preview-flat, preview-iwer, preview-latest in owner session above.
4. Fresh independent artifact review; push pins and evidence to bb75. Only 81cf publishes after bb75 GO. No RC or Live. Close after Derrick accepts Latest; record results and verify pushes. Home stays deferred until live checks cleared.

## UI Fidelity

```yaml
ui_fidelity:
  design_truth:
    repo: AeroBeat review
    files: [preview-progress-design-v3]
    approved: 2026-12-16 # 8:45 PM ET
    revision: 3
  states:
    - {state: Preview Scoreboard flat, tier: structural, mockup: {file: preview-progress-design-v3}, drive: Open Preview in flat mode, selectors: {board: preview-results-board}}
    - {state: Preview Scoreboard VR, tier: structural, mockup: {file: preview-progress-design-v3}, drive: Open Preview in IWER, selectors: {board: preview-results-board}}
  real_app: {build: Local Game with pinned UI and stub API}
  human_gate: Derrick accepts Latest before closure
```

Visual anchors: flat and VR board. Dynamic score content and failure/retry are interaction checks. Preserve existing approved baseline and v3; locate reference captures and framing before comparison. Record token table, diff and composite, metric and residuals. No new visible controls.

## Initial evidence

Game src/integration/app.js:1635–1668 clears signed progress on entry, rereads independently and reduces failed reads to missing history. preview-screen-model.js:73–113 consumes score fields for completion. UI src/screens/menu/preview.js:464–486 only draws a circle for untitled or playlist boards; a titled song with no score always says No results yet. This path can misrepresent a failed request. It does not establish the cause of any specific network failure.
