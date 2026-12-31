// @ts-check
// Review-only chart provider swap page. The real menu world, kit, theme and Preview screen (renderPreviewV2 with
// previewScreenModel), with a silent local fixture playlist. One song is set to BeatSaver Hard; Swap shows the
// moment it has to play the AeroBeat chart instead, through the UI's opt-in view().providerSwap hook.
// ?option=a (flip + pulse) | b (cross-fade) | a-reduced (flip with Reduce Motion: instant). &short=1: short tip.
import "./isolate.js";
import * as pc from "playcanvas";
import frutigerAqua from "@aerobeat/theme-frutiger-aqua";
import * as primitives from "@aerobeat/theme-frutiger-aqua/primitives";
import { bindMenuTheme, createKit, setTheme, BRAND_PROVIDER_LOGO_URL } from "@aerobeat/web-ui/menu-kit";
import { createMenu } from "../menu/index.js";
import { renderPreviewV2 } from "../integration/preview-v2.js";
import { previewScreenModel } from "../integration/preview-screen-model.js";

const params = new URLSearchParams(location.search);
const OPTIONS = { a: { style: "flip", reduced: false, label: "A: flip" }, b: { style: "fade", reduced: false, label: "B: cross-fade" },
  "a-reduced": { style: "flip", reduced: true, label: "A, Reduce Motion" } };
const optionKey = /** @type {keyof typeof OPTIONS} */ (Object.hasOwn(OPTIONS, params.get("option") ?? "") ? params.get("option") : "a");
const option = OPTIONS[optionKey], short = params.get("short") === "1";
const TIP = short ? "No BeatSaver Hard chart. Playing AeroBeat." : "BeatSaver chart not available for Hard. Playing the AeroBeat chart instead.";
/** @type {HTMLElement} */ (document.querySelector("#label")).textContent = option.label + (short ? " · short tip" : "");

// ---------------------------------------------------------------------------
// Local fixture: drawn covers, fake songs, no network and no audio.
// ---------------------------------------------------------------------------
const cover = (/** @type {string} */ a, /** @type {string} */ b, /** @type {string} */ mark) => {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const g = /** @type {CanvasRenderingContext2D} */ (c.getContext("2d"));
  const grad = g.createLinearGradient(0, 0, 256, 256); grad.addColorStop(0, a); grad.addColorStop(1, b);
  g.fillStyle = grad; g.fillRect(0, 0, 256, 256);
  g.globalAlpha = .25; g.fillStyle = "#fff"; g.beginPath(); g.arc(190, 70, 90, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
  g.fillStyle = "rgba(255,255,255,.92)"; g.font = "800 96px system-ui,sans-serif"; g.textAlign = "center"; g.fillText(mark, 128, 160);
  return c;
};
const covers = { list: cover("#1d6fb8", "#56d4e0", "SB"), s1: cover("#ff8a3d", "#ffd36b", "N"), s2: cover("#5b3fd1", "#e46fd8", "G"),
  s3: cover("#118a6a", "#8be07a", "T"), s4: cover("#c2304f", "#ff9c7a", "H"), s5: cover("#26408f", "#7ab8ff", "L") };
const map = (/** @type {string} */ id, /** @type {string} */ songName, /** @type {string} */ artist, /** @type {number} */ seconds, extra = {}) =>
  ({ id, mapId: id, songName, artist, seconds, cover: id, provider: "aerobeat", ...extra });
const SWAP_ID = "s2";
const maps = [
  map(SWAP_ID, "Glass Orbit", "Marlo Vance", 187, { provider: "beatsaver", mapper: "skyline_maps", beatsaverDifficulties: [3, 4] }),
  map("s1", "Neon Tide Runner", "Kitesurf Echo", 204),
  map("s3", "Tidewater Pulse", "The Coral Lanes", 221),
  map("s4", "Heatline Sprint", "Juniper Static", 176),
  map("s5", "Lantern Drift", "Okoye & Wren", 233),
];
const playlist = { id: "provider-swap-fixture", name: "Sunrise Boost", owner: "AeroBeat", cover: "list", maps,
  description: "Five bright tracks to warm up and keep moving." };
// The athlete set this song to BeatSaver Hard; the playlist plays AeroBeat Medium.
const songEdits = new Map([[maps[0], { difficulty: 3, charts: "beatsaver" }]]);
/** @type {Map<string, HTMLImageElement | null>} */ const images = new Map();
let redraw = () => {};
const imageFor = (/** @type {string | null | undefined} */ key) => {
  if (!key) return null;
  if (Object.hasOwn(covers, key)) return covers[/** @type {keyof typeof covers} */ (key)];
  if (!images.has(key)) {
    images.set(key, null);
    const image = new Image(); image.onload = () => { images.set(key, image); redraw(); }; image.src = key;
  }
  return images.get(key) ?? null;
};
const modifiers = { oneHanded: null, earlySpawn: "off", speed: 1, noObstacles: false, noBombs: false, mirror: false, ghostNotes: false, noHop: false, beatEffects: true };
/** @type {null | {songId:string,style:string,startedAt:number,from:string,to:string,tip:string}} */ let providerSwap = null;
const view = () => {
  const model = previewScreenModel({ playlist, songEdits, mode: "flow", lane: "off", knees: false, difficulty: 2, charts: "aerobeat",
    modifiers, paid: true, signedIn: false, video: false, imageFor, providerLogo: imageFor(BRAND_PROVIDER_LOGO_URL),
    progress: { mine: null, last: null, friends: [], loading: false }, completionState: () => "not-completed", globalScores: { rows: [] } });
  return { model: providerSwap ? { ...model, providerSwap } : model, signedIn: false, previewReturn: "home" };
};

// ---------------------------------------------------------------------------
// The real menu world, Frutiger Aqua theme and shared kit, then the real Preview screen.
// ---------------------------------------------------------------------------
const holder = /** @type {HTMLElement} */ (document.querySelector("#menu"));
const canvas = document.createElement("canvas"); holder.append(canvas);
const placeholder = (/** @type {string} */ name) => ({ id: name, name, owner: "", source: "loading", cover: null, maps: [{ id: "", name, songName: name, artist: "", mapper: "", cover: null }] });
const menu = /** @type {any} */ (await createMenu({ pc, canvas, theme: frutigerAqua, stockUi: false, coverUrl: (/** @type {string} */ p) => p, deferProgramLinks: () => false,
  content: { playlistOfTheDay: placeholder("Preview"), recommended: [placeholder("a"), placeholder("b"), placeholder("c")] } }));
// The review bar sits above the menu: the canvas fills its own box, not the window.
menu.app.setCanvasFillMode(pc.FILLMODE_NONE);
const fit = () => { canvas.style.width = "100%"; canvas.style.height = "100%"; menu.app.resizeCanvas(holder.clientWidth, holder.clientHeight); };
fit(); addEventListener("resize", fit);
bindMenuTheme({ ...primitives, FONT: frutigerAqua.typeface || primitives.FONT });
setTheme(frutigerAqua.id);
const kit = /** @type {any} */ (createKit(menu, pc, { isReducedMotion: () => option.reduced }));
const noop = () => {};
const screen = kit.batch(() => renderPreviewV2(kit, view(), { previewActions: {}, back: noop, home: noop }));
screen.reveal({ delay: 0.15 });
redraw = () => screen.update(view());

// ---------------------------------------------------------------------------
// Review controls (page chrome only).
// ---------------------------------------------------------------------------
const FROM = "Hard • BeatSaver", TO = "Hard • AeroBeat ↺";
function swap() { providerSwap = { songId: SWAP_ID, style: option.style, startedAt: performance.now(), from: FROM, to: TO, tip: TIP }; redraw(); }
function reset() { providerSwap = null; redraw(); }
/** @type {HTMLElement} */ (document.querySelector("#swap")).addEventListener("click", swap);
/** @type {HTMLElement} */ (document.querySelector("#reset")).addEventListener("click", reset);
/** The swap row's on-screen box, in canvas pixels (for review automation). */
const rowBox = () => menu.hands.targetsOnScreen()[[...kit.items].find((/** @type {any} */ p) => p.name === `preview-song-${SWAP_ID}`)?.id] ?? null;
Object.assign(window, { __providerSwap: { swap, reset, rowBox, option: optionKey, short, get swap_() { return providerSwap; }, menu, kit, ready: true } });
