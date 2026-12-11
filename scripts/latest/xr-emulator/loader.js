// Loads the 2D emulated Quest 3 (IWER + DevUI) before the app when the URL has ?vr=emulate (alias ?view=vr-desktop).
// Without it the page is untouched, so a real headset uses its own native WebXR.
const emulate = /[?&](vr=emulate|view=vr-desktop)\b/.test(location.search);
if (emulate) document.write('<script src="./xr-emulator.js"><\/script>');
// Flip the banner link so the same spot leaves the emulator again.
addEventListener('DOMContentLoaded', () => {
  const a = document.querySelector('#aerobeat-latest-banner a');
  if (a && emulate) { a.href = location.pathname; a.textContent = 'Exit 2D VR emulator'; }
});
// Show this build's latest e2e result in the label (status.json is written after each test run).
addEventListener('DOMContentLoaded', async () => {
  const label = document.querySelector('#aerobeat-latest-banner'); if (!label) return;
  try {
    const [b, t] = await Promise.all(['latest.json', 'status.json'].map((f) => fetch(`./${f}?t=${Date.now()}`).then((r) => r.ok ? r.json() : null)));
    if (!b || !label.firstChild) return;
    const same = t && !t.pending && t.source === b.source && t.ui === b.ui && Number.isFinite(t.pass);
    label.firstChild.textContent = label.firstChild.textContent.replace('latest, untested', same
      ? `latest — e2e ${t.pass} pass / ${t.fail} fail (${t.testedAt})` : 'latest, tests running or pending');
    if (same && t.fail) label.title = t.failures.join('\n');
  } catch {}
});
