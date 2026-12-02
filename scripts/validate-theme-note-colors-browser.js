// @ts-check
// m5ix.22 (Derrick's rule): left/right note colours and the playfield (track)
// colour come from the active THEME, never from the song. Proof on the REAL
// connected <aero-game> (Vite dev server, vite.config.js, direct 844x390 webcam/
// flat embedding, Visual Test — no camera needed):
//  1. Two songs authored from the SAME small Flow chart (left+right notes) with
//     DIFFERENT real aerobeat/source_note_palette v1 records (song A red/green,
//     song B magenta/yellow) through the real authoring Worker + persistence;
//     each persisted package carries its own notePalette and still validates.
//  2. Song A selected in the library, Visual Test, frame loop stopped, seeked to
//     a deterministic song time with a left and right note approaching: note
//     fill pixels are the theme's frutiger-aero colours (#1C9BE8 / #7CD43A), not
//     the song's; frame targets and lastModel objects carry no song colour.
//  3. Song B at the same song time renders the identical play area (pixel diff).
//  4. setThemeKit(frutiger-aqua) -> aqua note fills (#20C4D8 / #F2C14E) and the
//     playfield tint changes; setThemeKit(null) -> back to aero (pixel-identical).
//  5. Screenshots: ../logs/theme-colors-songA.png, -songB.png, -aqua.png.
//
// Usage (one browser at a time on this machine; /tmp is private per shell):
//   flock /home/derrick/.dsh/projects/aerobeat/.browser.lock node scripts/validate-theme-note-colors-browser.js
// vite.config.js enforces sibling release provenance (scripts/release-fingerprint.js pins).
import assert from "node:assert/strict";
import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { createServer as createViteServer } from "vite";
import { isExpectedReadPixelsWarning, isExpectedPlaycanvasMeshWarning } from "./readpixels-console-policy.js";

const root = fileURLToPath(new URL("../", import.meta.url));
const logs = path.resolve(process.env.AEROBEAT_THEME_COLORS_LOGS ?? path.join(root, "..", "logs"));
const kit = name => JSON.parse(readFileSync(path.join(root, "..", "aerobeat-web-contracts", "test", "fixtures", "theme-kit", `${name}.json`), "utf8"));
const aeroKit = kit("frutiger-aero"), aquaKit = kit("frutiger-aqua");
const AERO = { left: "#1C9BE8", right: "#7CD43A", playfield: "#E8F6FF" }, AQUA = { left: "#20C4D8", right: "#F2C14E", playfield: "#DFF7FA" };
assert.deepEqual({ left: aeroKit.gameplay.noteColors.left.toUpperCase(), right: aeroKit.gameplay.noteColors.right.toUpperCase(), playfield: aeroKit.gameplay.playfieldColor.toUpperCase() }, AERO, "frutiger-aero kit fixture colours");
assert.deepEqual({ left: aquaKit.gameplay.noteColors.left.toUpperCase(), right: aquaKit.gameplay.noteColors.right.toUpperCase(), playfield: aquaKit.gameplay.playfieldColor.toUpperCase() }, AQUA, "frutiger-aqua kit fixture colours");
const SONG_A = { songName: "Theme Colour QA A", sourceId: "THEME-QA-A", sourceHash: "a1".repeat(20), palette: { left: "#FF0000", right: "#00FF00" } };
const SONG_B = { songName: "Theme Colour QA B", sourceId: "THEME-QA-B", sourceHash: "b2".repeat(20), palette: { left: "#FF00FF", right: "#FFFF00" } };
// Notes at beat 12 (cut direction 8, any) -> 6000 ms at 120 BPM; seek 700 ms
// before: both notes approaching, large enough to sample their fills.
const BEAT_MS = 6000, SONG_MS = 5300;

const hueOf = hex => { const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16), max = Math.max(r, g, b), d = max - Math.min(r, g, b); let h = 0; if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4; return (h * 60 + 360) % 360; };
const hueDistance = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
// Lit/antialiased GLB fills drift a few degrees from the flat token; the fill
// must sit within HUE_TOLERANCE of the theme colour AND be nearer to it than to
// every song palette colour (some are close: aero right 95deg vs green 120deg).
const HUE_TOLERANCE = 20;

const results = [];
const check = (name, condition, detail) => { results.push({ name, pass: Boolean(condition) }); console.log(`${condition ? "PASS" : "FAIL"} ${name}${detail === undefined ? "" : ` ${typeof detail === "string" ? detail : JSON.stringify(detail)}`}`); return Boolean(condition); };
/** Fill hue matches `expected` and is nearer to it than to every `forbidden` colour. */
const fillMatches = (stats, expected, forbidden) => stats.fillPixels >= 30 && stats.hue !== null && hueDistance(stats.hue, hueOf(expected)) <= HUE_TOLERANCE && forbidden.every(hex => hueDistance(stats.hue, hueOf(hex)) > hueDistance(stats.hue, hueOf(expected)));

mkdirSync(logs, { recursive: true });
const vite = await createViteServer({ appType: "spa", configFile: "vite.config.js", logLevel: "error", server: { host: "127.0.0.1", port: 0, hmr: false, watch: null } });
let browser, fatal = null;
try {
  await vite.listen();
  const url = vite.resolvedUrls?.local?.[0];
  assert(url, "vite dev URL unavailable");
  browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 });
  try {
    const page = await context.newPage(), noise = [];
    page.on("pageerror", error => noise.push(`pageerror:${error.message}`));
    page.on("console", message => { const type = message.type(), location = message.location(); if (["warning", "error"].includes(type) && !isExpectedReadPixelsWarning(type, message.text(), location.url, location.lineNumber, location.columnNumber, url) && !isExpectedPlaycanvasMeshWarning(type, message.text())) noise.push(`${type}:${message.text()}`); });
    await page.goto(url, { waitUntil: "networkidle" });
    const game = page.locator("aero-game");
    await game.waitFor();
    await page.waitForFunction(() => document.querySelector("aero-game")?.graph?.authoring?.getCapabilities?.().conversionWorker === true, null, { timeout: 20000 });
    await page.waitForFunction(() => document.querySelector("aero-game")?.graph?.renderer?.describe?.().gameplayAssets?.state === "ready", null, { timeout: 20000 });
    const api = await game.evaluate(element => ({ setThemeKit: typeof element.setThemeKit, themeKitId: element.themeKitId ?? null, setGameplayTheme: typeof element.graph.renderer.setGameplayTheme, gameplayTheme: element.graph.renderer.describe().gameplayTheme ?? null }));
    check("api: <aero-game>.setThemeKit + renderer.setGameplayTheme present, default kit frutiger-aero", api.setThemeKit === "function" && api.setGameplayTheme === "function" && api.themeKitId === "frutiger-aero", api);
    check("api: renderer describe().gameplayTheme is frutiger-aero by default", api.gameplayTheme?.noteColors?.left?.toUpperCase() === AERO.left && api.gameplayTheme?.noteColors?.right?.toUpperCase() === AERO.right && api.gameplayTheme?.playfieldColor?.toUpperCase() === AERO.playfield, api.gameplayTheme);

    // ---- 1. Author + persist two songs with different source palettes ----
    const authored = await game.evaluate(async (element, songs) => {
      const fixture = await import("/scripts/fixtures/theme-note-colour-fixture.js");
      const out = [];
      for (const spec of songs) out.push(await fixture.authorPaletteSong(element, spec));
      return out;
    }, [SONG_A, SONG_B]);
    for (const [index, spec] of [SONG_A, SONG_B].entries()) {
      const row = authored[index], tag = index ? "B" : "A";
      check(`song ${tag}: persisted package carries its source notePalette (left ${spec.palette.left}, right ${spec.palette.right})`, row.notePalette?.left === spec.palette.left && row.notePalette?.right === spec.palette.right && row.notePalette?.provenance?.kind === "difficulty_custom_data" && row.notePalette?.provenance?.fieldSet === "v2_custom" && row.notePalette?.provenance?.infoFormat === "v2" && row.notePalette?.provenance?.infoHash === row.sourcePalette.infoHash && row.notePalette?.provenance?.difficultyHash === row.sourcePalette.difficultyHash, { packageId: row.packageId, notePalette: row.notePalette });
      check(`song ${tag}: package validation accepts the persisted package (Flow chart references the palette, ${row.flowNotes} notes)`, row.valid === true && row.persistedPackageId === row.packageId && row.flowPaletteRef?.source === "package" && row.flowPaletteRef?.paletteHash === row.notePalette?.paletteHash && row.flowNotes === 6, { valid: row.valid, issues: row.issues, flowPaletteRef: row.flowPaletteRef });
    }
    check("songs A/B: different palettes, different packages", authored[0].notePalette?.paletteHash !== authored[1].notePalette?.paletteHash && authored[0].packageId !== authored[1].packageId, { A: authored[0].notePalette?.paletteHash, B: authored[1].notePalette?.paletteHash });

    // ---- 2/3. Song A, then song B, same song time, default theme ----
    const shoot = async (song, label, screenshot) => {
      const state = await game.evaluate(async (element, { song, songMs }) => (await import("/scripts/fixtures/theme-note-colour-fixture.js")).startTestAt(element, song, songMs), { song, songMs: SONG_MS });
      const capture = await game.evaluate(async (element, { label, beatMs }) => (await import("/scripts/fixtures/theme-note-colour-fixture.js")).captureFrame(element, label, beatMs), { label, beatMs: BEAT_MS });
      const fills = await game.evaluate(async (_element, label) => (await import("/scripts/fixtures/theme-note-colour-fixture.js")).noteFillStats(label), label);
      if (screenshot) await page.screenshot({ path: path.join(logs, screenshot) });
      return { state, capture, fills };
    };
    const songColours = [SONG_A.palette.left, SONG_A.palette.right, SONG_B.palette.left, SONG_B.palette.right];
    const a = await shoot(authored[0], "songA", "theme-colors-songA.png");
    check("song A: library selection -> Visual Test playing, frozen at song time", a.state.purpose === "visual_test" && a.state.packageId === authored[0].packageId && Math.abs(a.state.timelinePositionMs - SONG_MS) <= 1 && a.capture.lastError === null, a.state);
    check("song A: content render events carry no appearanceColor", a.state.resolvedEvents > 0 && a.state.resolvedEventsWithAppearance === 0, { events: a.state.resolvedEvents, withAppearance: a.state.resolvedEventsWithAppearance });
    check("song A: rendererFrame() targets carry no appearanceColor", a.capture.frameTargetsWithAppearance.length === 0, a.capture.frameTargetsWithAppearance);
    check("song A: renderer.lastModel objects carry no song colour", !a.capture.modelAppearanceColors.some(color => songColours.includes(String(color).toUpperCase())) && a.capture.noteIcons.every(icon => icon.appearanceColor === null || !songColours.includes(String(icon.appearanceColor).toUpperCase())), { modelAppearanceColors: a.capture.modelAppearanceColors, noteIcons: a.capture.noteIcons });
    check(`song A: left note fill is theme ${AERO.left} family, not song ${SONG_A.palette.left}`, fillMatches(a.fills.left, AERO.left, songColours), { ...a.fills.left, expectedHue: +hueOf(AERO.left).toFixed(1) });
    check(`song A: right note fill is theme ${AERO.right} family, not song ${SONG_A.palette.right}`, fillMatches(a.fills.right, AERO.right, songColours), { ...a.fills.right, expectedHue: +hueOf(AERO.right).toFixed(1) });

    const b = await shoot(authored[1], "songB", "theme-colors-songB.png");
    check("song B: library selection -> Visual Test playing at the same song time", b.state.purpose === "visual_test" && b.state.packageId === authored[1].packageId && Math.abs(b.state.timelinePositionMs - SONG_MS) <= 1 && b.capture.lastError === null && b.state.resolvedEventsWithAppearance === 0 && b.capture.frameTargetsWithAppearance.length === 0, b.state);
    check(`song B: note fills are theme ${AERO.left}/${AERO.right}, not song ${SONG_B.palette.left}/${SONG_B.palette.right}`, fillMatches(b.fills.left, AERO.left, songColours) && fillMatches(b.fills.right, AERO.right, songColours), b.fills);
    const ab = await game.evaluate(async () => { const f = await import("/scripts/fixtures/theme-note-colour-fixture.js"); const crop = f.playAreaCrop("songA"); return { crop, play: f.diffShots("songA", "songB", "full", crop, 0), whole: f.diffShots("songA", "songB", "full", null, 0), boxesEqual: JSON.stringify(window.__themeShots.get("songA").boxes.left.world) === JSON.stringify(window.__themeShots.get("songB").boxes.left.world) }; });
    check("songs A/B: identical play-area pixels (diff <= 0.1%)", ab.play.percent <= 0.1 && ab.boxesEqual, ab);

    // ---- 4. Theme switch: aqua, then null (back to aero) ----
    const aqua = await game.evaluate(async (element, kit) => { const id = element.setThemeKit(kit); return { id, themeKitId: element.themeKitId, gameplayTheme: element.graph.renderer.describe().gameplayTheme ?? null }; }, aquaKit);
    check("aqua: setThemeKit(frutiger-aqua) applied to the renderer", aqua.id === "frutiger-aqua" && aqua.themeKitId === "frutiger-aqua" && aqua.gameplayTheme?.noteColors?.left?.toUpperCase() === AQUA.left && aqua.gameplayTheme?.noteColors?.right?.toUpperCase() === AQUA.right && aqua.gameplayTheme?.playfieldColor?.toUpperCase() === AQUA.playfield, aqua);
    const aquaShot = await game.evaluate(async (element, { beatMs }) => { const f = await import("/scripts/fixtures/theme-note-colour-fixture.js"); const capture = f.captureFrame(element, "aqua", beatMs); return { capture, fills: f.noteFillStats("aqua"), track: f.trackTint("songB", "aqua"), noteDiff: f.diffShots("songB", "aqua", "full", f.playAreaCrop("songB"), 0) }; }, { beatMs: BEAT_MS });
    await page.screenshot({ path: path.join(logs, "theme-colors-aqua.png") });
    check(`aqua: left note fill is ${AQUA.left} family`, fillMatches(aquaShot.fills.left, AQUA.left, [...songColours, AERO.left]), { ...aquaShot.fills.left, expectedHue: +hueOf(AQUA.left).toFixed(1), aeroHue: b.fills.left.hue });
    check(`aqua: right note fill is ${AQUA.right} family`, fillMatches(aquaShot.fills.right, AQUA.right, [...songColours, AERO.right]), { ...aquaShot.fills.right, expectedHue: +hueOf(AQUA.right).toFixed(1) });
    const glass = capture => capture.track?.materials?.find(record => /glass/iu.test(record.name)) ?? null;
    const srgbToLinear = value => { const c = value / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
    const near = (actual, hex) => Array.isArray(actual) && [1, 3, 5].every((offset, index) => { const v = parseInt(hex.slice(offset, offset + 2), 16); return Math.abs(actual[index] - v / 255) < 2e-3 || Math.abs(actual[index] - srgbToLinear(v)) < 2e-3; });
    const aeroGlass = glass(b.capture), aquaGlass = glass(aquaShot.capture);
    check(`aqua: live track glass material = playfield colour (aero ${AERO.playfield} -> aqua ${AQUA.playfield})`, aquaShot.capture.track?.enabled === true && near(aeroGlass?.diffuse, AERO.playfield) && near(aquaGlass?.diffuse, AQUA.playfield), { aero: aeroGlass, aqua: aquaGlass, track: { id: aquaShot.capture.track?.id, assetId: aquaShot.capture.track?.assetId, enabled: aquaShot.capture.track?.enabled } });
    // The two shipped kits' playfield colours are nearly the same (#E8F6FF vs #DFF7FA, at most 9/255 per
    // channel); behind the 0.52-opacity glass that rounds to identical 8-bit pixels, so the pixel proof
    // for the tint is the distinct-colour control below. Logged, not asserted.
    console.log(`INFO aqua vs aero playfield: ${aquaShot.track.changedPixels} track pixels differ (kits' playfield colours differ by <= 9/255)`);
    // Control: the same aqua kit with only a strongly distinct playfield colour,
    // to separate "tint never reaches pixels" from "aero/aqua tints look alike".
    const probeKit = { ...aquaKit, id: "playfield-probe", gameplay: { ...aquaKit.gameplay, playfieldColor: "#FF20A0" } };
    const probe = await game.evaluate(async (element, { kit, beatMs }) => { element.setThemeKit(kit); const f = await import("/scripts/fixtures/theme-note-colour-fixture.js"); f.captureFrame(element, "probe", beatMs); return { track: f.trackTint("aqua", "probe") }; }, { kit: probeKit, beatMs: BEAT_MS });
    check("control: a distinct playfield colour (#FF20A0) visibly tints the track pixels", probe.track.changedPixels >= 500, probe.track);
    const back = await game.evaluate(async (element, { beatMs }) => { const id = element.setThemeKit(null); const f = await import("/scripts/fixtures/theme-note-colour-fixture.js"); f.captureFrame(element, "aeroAgain", beatMs); return { id, gameplayTheme: element.graph.renderer.describe().gameplayTheme ?? null, fills: f.noteFillStats("aeroAgain"), diff: f.diffShots("songB", "aeroAgain", "full", null, 0), emptyDiff: f.diffShots("songB", "aeroAgain", "empty", null, 0) }; }, { beatMs: BEAT_MS });
    check("aero again: setThemeKit(null) restores frutiger-aero", back.id === "frutiger-aero" && back.gameplayTheme?.noteColors?.left?.toUpperCase() === AERO.left && back.gameplayTheme?.playfieldColor?.toUpperCase() === AERO.playfield && fillMatches(back.fills.left, AERO.left, songColours) && fillMatches(back.fills.right, AERO.right, songColours), { id: back.id, fills: back.fills });
    check("aero again: frame returns to song B's aero pixels (diff <= 0.1%)", back.diff.percent <= 0.1 && back.emptyDiff.percent <= 0.1, { full: back.diff, empty: back.emptyDiff });

    await game.evaluate(element => element.stop());
    check("no unexpected console warnings/errors or page errors", noise.length === 0, noise);
    console.log(`PIXELS ${JSON.stringify({ songA: a.fills, songB: b.fills, aqua: aquaShot.fills, aeroAgain: back.fills, songAvsB: ab, aquaTrack: aquaShot.track, aquaVsAeroPlayArea: aquaShot.noteDiff, aeroAgainVsSongB: back.diff })}`);
  } finally { await context.close(); }
} catch (error) {
  fatal = error;
  console.log(`FAIL fatal ${error?.stack ?? error}`);
} finally { if (browser) await browser.close(); await vite.close(); }

const passed = results.filter(row => row.pass).length, failed = results.length - passed;
const ok = !fatal && failed === 0 && results.length > 0;
console.log(`SUMMARY theme-note-colors-browser ${ok ? "PASS" : "FAIL"} ${passed}/${results.length} checks${fatal ? " (aborted)" : ""}; screenshots ${["songA", "songB", "aqua"].map(name => path.join(logs, `theme-colors-${name}.png`)).join(", ")}`);
process.exit(ok ? 0 : 1);
