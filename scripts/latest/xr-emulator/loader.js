// Loads the 2D emulated Quest 3 (IWER + DevUI) before the app when the URL has ?vr=emulate (alias ?view=vr-desktop).
// Without it the page is untouched, so a real headset uses its own native WebXR.
const emulate = /[?&](vr=emulate|view=vr-desktop)\b/.test(location.search);
if (emulate) document.write('<script src="./xr-emulator.js"><\/script>');
// Flip the banner link so the same spot leaves the emulator again.
addEventListener('DOMContentLoaded', () => {
  const a = document.querySelector('#aerobeat-latest-banner a');
  if (a && emulate) { a.href = location.pathname; a.textContent = 'Exit 2D VR emulator'; }
});
