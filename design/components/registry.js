// The component registry: every entry the gallery lists, in order. See README.md for the format.
// Another Lead adds an entry by importing its builder and pushing an object here.
import * as A from './parts/aero.js';
import * as Q from './parts/aqua.js';
import * as F from './parts/effects.js';
import kit from './kit/entries.js';
import * as FL from './parts/floor.js';

const AERO = 'frutiger-aero', AQUA = 'frutiger-aqua';

/**
 * @typedef {Object} ComponentInstance
 * @property {import('playcanvas').Entity} root  Everything the component draws, centred on its own origin; +Z faces the athlete.
 * @property {(state: string) => void} setState  Shows one of the entry's states.
 * @property {() => void} dispose                Releases anything outside `root` (poppables, listeners). The gallery destroys `root`.
 * @property {(dt: number) => void} [update]     Per frame (seconds).
 * @property {() => void} [action]               A one-shot verb (pop, flick): the Action button, space, or a VR trigger.
 * @property {string} [actionLabel]              The Action button's text.
 * @property {(kind: 'down'|'move'|'up', x: number, y: number) => void} [pointer]  Canvas drag (CSS px), flat only.
 *
 * @typedef {Object} ComponentEntry
 * @property {string} id       Stable kebab-case id (used in ?id= and shot file names).
 * @property {string} name     Shown in the list and the approval line.
 * @property {string} theme    Theme id: 'frutiger-aero', 'frutiger-aqua', or another loaded theme.
 * @property {string} group    List heading.
 * @property {string[]} states The state buttons, first is the default.
 * @property {(ctx: object) => ComponentInstance} build
 * @property {number} [zoom]   Flat-view magnification for small parts (1 = true 40 degree view).
 * @property {string} [status] Approval status (default "candidate").
 * @property {string} [note]   What is a stand-in or TODO.
 * @property {{pitch: number}} [view]  Theme kit format: built as build(themeCtx, { palette: theme }), kept at its own
 *                             world placement, the flat camera pitched to view.pitch, the night backdrop.
 * @property {'aero'|'aqua'|'night'} [backdrop]  Backdrop to open on (default: the reviewer's choice; night for kit entries).
 * @property {number} [farClip] Camera far clip (m) while shown, at least the design value.
 */

/** @type {ComponentEntry[]} */
export const registry = [
  // frutiger-aero frosted panels (the menu)
  { id: 'aero-hero', name: 'Hero panel', theme: AERO, group: 'Frutiger aero panels', states: A.PANEL_STATES, build: A.heroPanel },
  { id: 'aero-recommendation', name: 'Recommendation card', theme: AERO, group: 'Frutiger aero panels', states: A.PANEL_STATES, build: A.recommendationCard, zoom: 2 },
  { id: 'aero-song', name: 'Song card', theme: AERO, group: 'Frutiger aero panels', states: A.PANEL_STATES, build: A.songCard, zoom: 2 },
  { id: 'aero-bars', name: 'Bars: Library, More, Back', theme: AERO, group: 'Frutiger aero panels', states: A.PANEL_STATES, build: A.barSet, zoom: 1.5 },
  { id: 'aero-play', name: 'Play gel', theme: AERO, group: 'Frutiger aero panels', states: A.PANEL_STATES, build: A.playGel, zoom: 2 },
  // frutiger-aero HUD parts (gameplay HUD proposal)
  { id: 'aero-hud-panel', name: 'HUD plain panel', theme: AERO, group: 'Frutiger aero HUD', states: A.PANEL_STATES, build: A.hudPlainPanel, zoom: 2.5 },
  { id: 'aero-hud-button', name: 'HUD button', theme: AERO, group: 'Frutiger aero HUD', states: A.PANEL_STATES, build: A.hudButton, zoom: 5 },
  { id: 'aero-hud-row', name: 'HUD list row', theme: AERO, group: 'Frutiger aero HUD', states: A.LIST_ROW_STATES, build: A.hudListRow, zoom: 2.4 },
  { id: 'aero-hud-timeline', name: 'HUD timeline', theme: AERO, group: 'Frutiger aero HUD', states: A.TIMELINE_STATES, build: A.hudTimeline, zoom: 2.4 },
  { id: 'aero-hud-pips', name: 'HUD level pips', theme: AERO, group: 'Frutiger aero HUD', states: A.PIP_STATES, build: A.hudPips, zoom: 5 },
  // frutiger-aqua glass bubbles (the menu)
  { id: 'aqua-ring', name: 'Ring (hero)', theme: AQUA, group: 'Aqua bubbles', states: Q.GLASS_STATES, build: Q.aquaRing },
  { id: 'aqua-sphere', name: 'Sphere (recommendation, song)', theme: AQUA, group: 'Aqua bubbles', states: Q.GLASS_STATES, build: Q.aquaSphere, zoom: 2.5 },
  { id: 'aqua-dome', name: 'Dome (secondary)', theme: AQUA, group: 'Aqua bubbles', states: Q.GLASS_STATES, build: Q.aquaDome, zoom: 1.5 },
  // pointers
  { id: 'aero-wrist', name: 'Wrist marker', theme: AERO, group: 'Pointers', states: F.WRIST_STATES, build: F.wristMarker(AERO), zoom: 8 },
  { id: 'aero-cursor', name: 'VR ray cursor', theme: AERO, group: 'Pointers', states: F.CURSOR_STATES, build: F.wristMarker(AERO, { ray: true }), zoom: 2 },
  { id: 'aqua-wrist', name: 'Wrist marker', theme: AQUA, group: 'Pointers', states: F.WRIST_STATES, build: F.wristMarker(AQUA), zoom: 8 },
  { id: 'aqua-cursor', name: 'VR ray cursor', theme: AQUA, group: 'Pointers', states: F.CURSOR_STATES, build: F.wristMarker(AQUA, { ray: true }), zoom: 2 },
  // things in the world
  { id: 'aero-bubble', name: 'Poppable bubble', theme: AERO, group: 'World', states: F.POP_STATES, build: F.aeroBubble, zoom: 2.5 },
  { id: 'aqua-bubble', name: 'Poppable bubble', theme: AQUA, group: 'World', states: F.POP_STATES, build: F.aquaBubble, zoom: 2.5 },
  { id: 'aero-train', name: 'Sprite mover: monorail', theme: AERO, group: 'World', states: F.TRAIN_STATES, build: F.spriteMover, zoom: 1 },
  { id: 'aqua-spinner', name: 'Spinnable glass shape', theme: AQUA, group: 'World', states: Q.SPIN_STATES, build: Q.spinnable, zoom: 3 },
  // floors under the athlete (world-placed at the origin: the camera looks down at them)
  { id: 'aqua-floor', name: 'Floor: glass disc', theme: AQUA, group: 'Floors', states: FL.FLOOR_STATES, view: { pitch: -58 }, backdrop: 'aqua', build: FL.aquaFloorEntry },
  { id: 'aero-floor', name: 'Floor (TODO)', theme: AERO, group: 'Floors', states: ['placeholder'], view: { pitch: -58 }, backdrop: 'aero', build: FL.aeroFloorPlaceholder,
    status: 'TODO', note: 'built later by another worker; a placeholder card for now' },
  // the theme kit Lead's components (kit/entries.js, kit format: `view` and build(themeCtx, options));
  // aurora and fireworks stand 420 m and 150-400 m out, so the camera's far clip goes to 900 m
  ...kit.map((e) => ({ ...e, group: 'Theme kit', ...(['aurora', 'fireworks'].includes(e.id) ? { farClip: 900 } : {}) })),
];
