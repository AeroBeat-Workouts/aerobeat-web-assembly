// Loads the 2D emulated Quest 3 (IWER + DevUI) before the app when the URL has ?vr=emulate.
// Without it the page is untouched, so a real headset uses its own native WebXR.
if (/[?&]vr=emulate\b/.test(location.search)) document.write('<script src="./xr-emulator.js"><\/script>');
// Flip the banner link so the same spot leaves the emulator again.
addEventListener('DOMContentLoaded', () => {
  const a = document.querySelector('#aerobeat-latest-banner a');
  if (a && /[?&]vr=emulate\b/.test(location.search)) { a.href = location.pathname; a.textContent = 'Exit 2D VR emulator'; }
});
