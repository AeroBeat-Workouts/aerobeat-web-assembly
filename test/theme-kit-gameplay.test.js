// @ts-check
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { applyThemeKitGameplay, defaultThemeKitGameplay, themeKitGameplay } from "../src/theme-kit-gameplay.js";

const fixture = (name) => JSON.parse(readFileSync(new URL(`../test/fixtures/theme-kit/${name}.json`, import.meta.resolve("@aerobeat/web-contracts")), "utf8"));
const aquaTheme = JSON.parse(readFileSync(new URL("../design/theme-demo/frutiger-aqua/theme/theme.json", import.meta.url), "utf8"));

test("null and undefined give the frutiger-aero defaults", () => {
  assert.equal(themeKitGameplay(null), defaultThemeKitGameplay);
  assert.equal(themeKitGameplay(undefined), defaultThemeKitGameplay);
  assert.deepEqual(defaultThemeKitGameplay, {
    id: "frutiger-aero",
    gameplayTheme: { noteColors: { left: "#1C9BE8", right: "#7CD43A" }, playfieldColor: "#E8F6FF" },
    xrFloor: { radius: 1, topHeight: 0, trackJoin: { bearing: 0, width: 1.2 } }
  });
  assert.ok(Object.isFrozen(defaultThemeKitGameplay.gameplayTheme.noteColors));
});

test("the frutiger-aero fixture maps exactly onto the defaults", () => {
  assert.deepEqual(themeKitGameplay(fixture("frutiger-aero")), defaultThemeKitGameplay);
});

test("the frutiger-aqua kit gives its own colours and floor (extra floor keys dropped)", () => {
  for (const kit of [fixture("frutiger-aqua"), aquaTheme]) {
    const settings = themeKitGameplay(kit);
    assert.equal(settings.id, "frutiger-aqua");
    assert.deepEqual(settings.gameplayTheme, { noteColors: { left: "#20C4D8", right: "#F2C14E" }, playfieldColor: "#DFF7FA" });
    assert.deepEqual(Object.keys(settings.xrFloor), ["radius", "topHeight", "trackJoin"]);
    assert.deepEqual(settings.xrFloor.trackJoin, { bearing: 0, width: 1.2 });
  }
  assert.equal(themeKitGameplay(aquaTheme).xrFloor.topHeight, 0.012);
});

test("only gameplay and floor are validated; art problems never block colours", () => {
  const minimal = { gameplay: { noteColors: { left: "#abcdef", right: "#123456" }, playfieldColor: "#FFFFFF" }, floor: { radius: 2, topHeight: -0.1, trackJoin: { bearing: 0, width: 3 } } };
  const settings = themeKitGameplay(minimal);
  assert.equal(settings.id, "custom");
  assert.equal(settings.gameplayTheme.noteColors.left, "#ABCDEF", "colours are normalised to upper case");
});

test("an invalid gameplay or floor block throws TypeError", () => {
  const good = fixture("frutiger-aero");
  const bad = [
    "kit",
    [],
    { ...good, gameplay: undefined },
    { ...good, gameplay: { ...good.gameplay, noteColors: { left: "#1C9BE8", right: "green" } } },
    { ...good, gameplay: { ...good.gameplay, playfieldColor: "#E8F6FF80" } },
    { ...good, floor: undefined },
    { ...good, floor: { ...good.floor, radius: 0.5 } },
    { ...good, floor: { ...good.floor, topHeight: 0.2 } },
    { ...good, floor: { ...good.floor, trackJoin: { bearing: 90, width: 1.2 } } },
    { ...good, floor: { ...good.floor, trackJoin: { bearing: 0, width: 4 } } }
  ];
  for (const kit of bad) assert.throws(() => themeKitGameplay(kit), TypeError, JSON.stringify(kit)?.slice(0, 120));
});

test("applyThemeKitGameplay sets the renderer gameplay theme and XR floor", () => {
  const calls = [];
  const renderer = { setGameplayTheme: (value) => calls.push(["theme", value]), setXrFloor: (value) => calls.push(["floor", value]) };
  const settings = themeKitGameplay(aquaTheme);
  applyThemeKitGameplay(renderer, settings);
  assert.deepEqual(calls, [["theme", settings.gameplayTheme], ["floor", settings.xrFloor]]);
});
