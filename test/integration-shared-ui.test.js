// Source boundary only. Exercise navigation and exits separately in flat and XR.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const root = new URL('../src/integration/', import.meta.url);
const read = name => readFileSync(new URL(name, root), 'utf8');

// Consume each known site once. Removing a legacy route is fine; duplicating it isn't.
const existing = {
  'app.js': [
    'import { createKitHost } from "./kit/adapter.js";',
    ...Array(2).fill('kitHost ??= createKitHost({ menu, pc })'),
    'createMusicKit({ host: kitHost, ...callbacks })', 'createFriendsOverlays({ kit: kitHost.ensureKit()',
    ...Array(2).fill('setPlace("settings", settingsPlace())'),
    ...Array(3).fill('setPlace("library", compactLibraryPlace())'),
    'of premiumPlaces()) await m.setPlace(id, spec)', 'of premiumPlaces()) await menu.setPlace(id, spec)',
    'intent.host.show(route, (kit) => (kit.paintBudget = null, renderOnboardingV2(', 'createMenu({ pc, canvas, theme,',
    ...Array(6).fill('setPlace("privacy", privacyPlace())'), 'goTo({ id: "privacy" })',
    'setPlace("removed-song", removedSongPlace(song))', 'goTo({ id: "removed-song" })',
    ...Array(2).fill('setPlace("inbox", inboxPlace(state.inbox))'), 'goTo({ id: "inbox" })',
    'setPlace("message", messagePlace(m, card))', 'goTo({ id: "message" })',
    'm.addTarget("playlist-theme-toggle", pill,',
    // Latest build identity, hosted HUD style and one-shot data download.
    'const version = document.createElement("button")', 'banner.prepend(version, " · ")',
    'root.appendChild(style)', 'const link = document.createElement("a")', 'document.body.appendChild(link); link.click(); link.remove()',
  ],
  'round5-host.js': ["import { createKit } from '../menu/kit/index.js';"],
  'research.js': ['setPlace(id, id === "library" ? withResearchItem(spec) : spec)'],
  'kit/adapter.js': ['from "./kit.js"', "export { FONT } from './kit.js';", 'function createKitHost(', 'host.ensureKit()', 'ensureKit() {', 'host.show(current)', 'menu.goTo(next)'],
  'kit/kit.js': ['menu.addTarget(it.id, root,'],
  'friends-screens.js': ['from "./kit/adapter.js"', 'function createFriendsOverlays('],
  'my-music-kit.js': ['from "./kit/adapter.js"', 'function createMusicKit(', 'host.show(build)', 'host.show(build)'],
  // Remaining playlist creation and sharing forms, not Upload Songs.
  'my-music.js': ['goTo({ id: "library" })', 'ensureRenderer().show("songs")', 'renderer?.show("playlists")',
    'card("New playlist")', 'card(`Share ${playlist?.title ?? "playlist"}`)', 'function card(',
    'doc.head.appendChild(style)', 'overlay = doc.createElement("div")', 'doc.body.appendChild(overlay)',
    'doc.createElement("form")', 'doc.createElement("h2")', 'c.appendChild(h)', 'overlay.appendChild(c)',
    'overlay.replaceChildren()', 'overlay.replaceChildren()', '(doc).createElement(tag)', 'parent.appendChild(e)',
    'function el(', 'el(c, "label"', 'el(c, "input"', ...Array(3).fill('el(c, "div"'),
    ...['el(c, "p"', 'el(row, "button"', 'el(list, "p"', 'el(list, "label"', 'el(row, "input"', 'el(row, "span"'].flatMap(site => [site, site])],
  'hosted-surroundings.js': ['retryDialog.showModal()'], // user gesture to resume XR
  'upload-v2.js': ["const input = document.createElement('input');\n    input.type = 'file'; input.accept = 'audio/*'; input.hidden = true;"],
  'gameplay-v2.js': ["element = document.createElement('video')"], // texture source
  'round5-issue.js': ["url.searchParams.append('songKey', key)"],
  // Only the temporary off-screen clipboard target, never a visible feedback mount.
  'preview-share.js': [`const area = doc.createElement('textarea');
  area.value = text; area.setAttribute('readonly', ''); area.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
  doc.body.appendChild(area);
  try { area.select(); return doc.execCommand('copy') === true; } catch { return false; } finally { area.remove(); }`],
};

test('Game integration adds no private kit, stock route or HTML UI mounts', () => {
  assert.match(read('app.js'), /createMenu\(\{[^}]*stockUi:\s*false\b/);
  const violations = [];
  for (const file of readdirSync(root, { recursive: true })) {
    if (!/\.[cm]?js$/.test(file)) continue;
    let source = read(file);
    for (const site of existing[file] ?? []) source = source.replace(site, '');
    const rules = [
      /['"`][^'"`\n]*\/(?:kit\/(?:adapter|kit|index)|kit)\.js|\b(?:createKitHost|createMusicKit|createFriendsOverlays|ensureKit)\s*\(/g,
      /\b(?:kitHost|host|renderer|ensureRenderer\(\))\s*\??\.\s*show\s*(?:\?\.)?\s*\(/g,
      /\b(?:createMenu|goTo|setPlace|setContent|addTarget)\s*(?:\?\.)?\s*\(|\bstockUi\s*:(?!\s*false\b)/g,
      /\bcreateElement(?:NS)?\s*\(\s*(?!["'](?:canvas|style)["'])|\b(?:appendChild|append|prepend|replaceChildren|insertBefore|insertAdjacentHTML|showModal|alert|confirm|prompt)\s*\(|\b(?:innerHTML|outerHTML)\s*\+?=/g,
    ];
    if (file === 'my-music.js') rules.push(/\b(?:card|el)\s*\(/g);
    for (const rule of rules) for (const match of source.matchAll(rule)) {
      violations.push(`${file}: ${source.slice(match.index, match.index + 70).split('\n')[0]}`);
    }
  }
  assert.deepEqual(violations, [], 'Use the shared menu host for new screens and feedback');
});

test('Game HTML only hosts the game, menu, XR retry gesture and hidden return button', () => {
  const body = read('../../integration.html').match(/<body>([\s\S]*?)<\/body>/i)[1];
  assert.equal(body.trim(),
    `<main id="game"><aero-game data-host-library></aero-game></main>
<div id="menu"></div>
<dialog id="xr-continue" closedby="any"><button type="button"></button></dialog>
<button id="back-to-menu" type="button" hidden>Menu</button>
<span id="menu-status" role="status" style="position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)"></span>
<script type="module" src="./src/integration/preparation-worker.js"></script>
<script type="module" src="./src/integration/audio-hash.js"></script>
<script type="module" src="./src/integration/song-package.js"></script>
<script type="module" src="./src/integration/package-gzip.js"></script>
<script type="module" src="./src/index.js"></script>
<script type="module" src="./src/integration/app.js"></script>`);
});
