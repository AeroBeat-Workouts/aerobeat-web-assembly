// Review samples only. No account data, uploads or playlist writes.
import { createAuthoringScreen, createDraft } from '@aerobeat/web-ui/screens';

const catalog = [
  { id: 'cat-0', source: 'aerobeat', title: 'Blue Horizon', artist: 'Lumen Choir' },
  { id: 'bs-0', source: 'beatsaver', title: 'Tidal Drift', artist: 'Ocean Glass', mapper: 'Skyline' },
  { id: 'cat-1', source: 'aerobeat', title: 'Sunrise Run', artist: 'Glass Garden' },
  { id: 'bs-1', source: 'beatsaver', title: 'Paper Comet', artist: 'Soft Static', mapper: 'North Star' },
];
const playlists = [
  { name: 'Harbour Mornings', songs: catalog.slice(0, 2) },
  { name: 'Evening Ride', songs: catalog.slice(2) },
];

function cover(index) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const g = canvas.getContext('2d');
  g.fillStyle = `hsl(${index * 45} 70% 40%)`;
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = 'white';
  g.font = 'bold 84px sans-serif';
  g.fillText('♫', 24, 94);
  return canvas;
}

export function createReviewBody(kit, textEntry) {
  const draft = createDraft({ catalog, playlists, textEntry, cover, refresh: () => body.update(draft.model()) });
  const body = createAuthoringScreen({ kit }, { model: draft.model(), actions: draft.actions });
  return { ...body, update: () => body.update(draft.model()) };
}
