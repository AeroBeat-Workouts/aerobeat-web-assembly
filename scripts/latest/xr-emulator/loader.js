// Loads the 2D emulated Quest 3 (IWER + DevUI) before the app when the URL has ?vr=emulate (alias ?view=vr-desktop).
// Without it the page is untouched, so a real headset uses its own native WebXR.
const emulate = /[?&](vr=emulate|view=vr-desktop)\b/.test(location.search);
if (emulate) document.write('<script src="./xr-emulator.js"><\/script>');
addEventListener('DOMContentLoaded', () => {
  const banner = document.querySelector('#aerobeat-latest-banner');
  const link = banner?.querySelector('a');
  if (!link) return;
  // A running deploy loop may still emit the old build label alongside the link.
  banner.replaceChildren(link);
  if (emulate) { link.href = location.pathname; link.textContent = 'Exit 2D VR emulator'; }
});
