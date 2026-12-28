// @ts-nocheck: a replacement for offline-worker.js that takes offline opening off players' devices.
// Publish it as offline-worker.js. Each device gets it on its next online open. It deletes only the
// stored game files: workouts, covers and sign-in stay.
const PREFIX = `aerobeat-game-v1:${new URL('./', self.location.href).pathname}:`;
self.addEventListener('install', () => { void self.skipWaiting(); });
self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const name of await caches.keys()) if (name.startsWith(PREFIX)) await caches.delete(name);
  await self.registration.unregister();
})()));
