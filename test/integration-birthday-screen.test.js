// @ts-check
// Source-only execution of the real screen/draw functions, not built-UI acceptance.
// Match integration-friends.test.js: Node cannot load the Vite-pinned shader exports.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const screens = readFileSync(new URL("../src/integration/friends-screens.js", import.meta.url), "utf8");
const kit = readFileSync(new URL("../src/integration/kit/kit.js", import.meta.url), "utf8");
const textHelper = kit.slice(kit.indexOf("export function T("), kit.indexOf("/** Word wrap"));
const birthday = screens.slice(screens.indexOf("export function birthdayScreen"), screens.indexOf("/** Three handle suggestions"));
const heading = screens.slice(screens.indexOf("function heading("), screens.indexOf("/** @param {Record<string, any>} kit @param {() => void} onBack"));
const birthdayScreen = vm.runInNewContext(
  `${textHelper.replace("export function", "function")}\n${heading}\n${birthday.replace("export function", "function")}\nbirthdayScreen`,
  { C: { ink: "black" }, FONT: "sans-serif", SOFT: "gray" },
);

function render(overrides = {}) {
  const state = { month: 2, day: null, year: 2000, invalidDate: false, confirming: false, saving: false, error: "", editing: false, ...overrides };
  const calls = [], text = [];
  const parts = birthdayScreen({ kit: { add: (part) => part } }, state, {
    action: (id) => calls.push(id), cancel: () => calls.push("cancel"),
  });
  const g = {
    save() {}, restore() {}, measureText: (s) => ({ width: s.length * 12 }),
    fillText: (s) => text.push(s),
  };
  for (const part of parts) {
    part.draw?.(g, part.w);
    if (part.label) text.push(part.label);
  }
  return { state, parts, text, calls, target: (name) => parts.find((part) => part.name === name) };
}

const pickerActions = {
  "age-month-prev": "month-down", "age-month-next": "month",
  "age-day-prev": "day-down", "age-day-next": "day-up",
  "age-year-down-10": "year-down-10", "age-year-down": "year-down",
  "age-year-up": "year-up", "age-year-up-10": "year-up-10",
};
const bounds = (p) => [p.x, p.y, p.w, p.h];

function assertNoOverlaps(parts) {
  for (let i = 0; i < parts.length; i++) {
    const a = parts[i];
    for (const b of parts.slice(i + 1)) {
      const overlaps = Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2;
      assert.equal(overlaps, false, `overlap: ${a.name || a.y} / ${b.name || b.y}`);
    }
  }
}

test("setup and editing use only the approved simple words and keep unknown day null", () => {
  for (const editing of [false, true]) {
    const view = render({ editing });
    assert.deepEqual(view.text, ["When's your birthday?", "February", "<", ">", "2000", "<", ">", "Day", "<", ">", "-10 y", "+10 y", "Save", "Cancel"]);
    assert.equal(view.state.day, null);
    assert.equal(view.parts.some((p) => p.name?.includes("clear")), false);
    assert.deepEqual(bounds(view.target("age-save")), [800, 640, 300, 70]);
    assert.deepEqual(bounds(view.target("age-cancel")), [800, 840, 240, 64]);
  }
});

test("all three picker plates have equal widths and shared arrow columns in both stages", () => {
  for (const confirming of [false, true]) {
    const view = render({ confirming });
    for (const [key, y, prev, next] of [["month", 300, "prev", "next"], ["year", 420, "down", "up"], ["day", 540, "prev", "next"]]) {
      const plate = view.target(`age-${key}-value`);
      assert.equal(plate.kind, "panel");
      assert.equal(plate.depth, 1.8);
      assert.deepEqual(bounds(plate), [800, y, 260, 90]);
      assert.deepEqual(bounds(view.target(`age-${key}-${prev}`)), [600, y, 80, 80]);
      assert.deepEqual(bounds(view.target(`age-${key}-${next}`)), [1000, y, 80, 80]);
    }
    assert.deepEqual(bounds(view.target("age-year-down-10")), [440, 420, 120, 60]);
    assert.deepEqual(bounds(view.target("age-year-up-10")), [1160, 420, 120, 60]);
    assert.equal(view.target("age-year-down-10").size, 18);
    assert.equal(view.target("age-year-up-10").size, 18);
  }
});

test("known day is displayed unchanged, including invalid drafts and confirmation", () => {
  for (const confirming of [false, true]) for (const [day, invalidDate] of [[29, false], [31, true]]) {
    const view = render({ day, invalidDate, confirming });
    assert.ok(view.text.includes(String(day)));
    assert.equal(view.text.includes("Day"), false);
    assert.equal(view.state.day, day);
  }
});

test("native actions preserve date steps, Save and Cancel", () => {
  const view = render();
  for (const [name, action] of Object.entries({ ...pickerActions, "age-save": "save", "age-cancel": "cancel" })) {
    const target = view.target(name);
    assert.ok(target, name);
    assert.equal(target.kind, "pill");
    assert.equal(target.disabled, false);
    target.onSelect();
    assert.equal(view.calls.at(-1), action);
  }
});

test("inline confirmation preserves visible dates, freezes all pickers and offers Yes/Change/Cancel", () => {
  for (const day of [null, 29]) {
    const view = render({ day, confirming: true });
    assert.ok(view.text.includes("When's your birthday?"));
    for (const value of ["February", "2000", day == null ? "Day" : "29", day == null ? "Is this date correct? February 2000" : "Is this date correct? February 29, 2000", "Yes", "Change", "Cancel"]) assert.ok(view.text.includes(value), value);
    assert.equal(view.target("age-save"), undefined);
    for (const name of Object.keys(pickerActions)) assert.equal(view.target(name).disabled, true, name);
    assert.deepEqual(bounds(view.target("heading")), [800, 120, 760, 70]);
    assert.deepEqual(bounds(view.target("age-confirm-card")), [800, 640, 620, 76]);
    assert.equal(view.target("age-confirm-card").kind, "panel");
    assert.equal(view.target("age-confirm-card").depth, 1.7);
    assert.deepEqual(bounds(view.target("age-change")), [680, 720, 220, 62]);
    assert.deepEqual(bounds(view.target("age-yes")), [920, 720, 220, 62]);
    for (const name of ["age-change", "age-yes", "age-cancel"]) {
      assert.equal(view.target(name).disabled, false);
      view.target(name).onSelect();
    }
    assert.deepEqual(view.calls, ["edit", "confirm", "cancel"]);
    assert.equal(view.state.day, day);
  }
  const editing = render({ confirming: false });
  for (const name of Object.keys(pickerActions)) assert.equal(editing.target(name).disabled, false, name);
});

test("today prompt depends strictly on the parent happyBirthday flag and only appears inline", () => {
  for (const happyBirthday of [false, undefined, "true", true]) {
    const view = render({ confirming: true, happyBirthday });
    assert.equal(view.text.includes("Happy birthday! February 2000"), happyBirthday === true);
    assert.equal(view.text.includes("Is this date correct? February 2000"), happyBirthday !== true);
  }
  assert.ok(render({ confirming: true, happyBirthday: true, day: 29 }).text.includes("Happy birthday! February 29, 2000"));
  assert.equal(render({ happyBirthday: true }).text.some((s) => s.startsWith("Happy birthday!")), false);
});

test("saving disables every editor target and retains a saving label in either stage", () => {
  for (const confirming of [false, true]) {
    const view = render({ saving: true, confirming });
    for (const part of view.parts.filter((p) => p.onSelect)) assert.equal(part.disabled, true, part.name);
    assert.ok(view.text.includes("Saving…"));
    assert.equal(view.text.includes(confirming ? "Yes" : "Save"), false);
  }
});

test("invalid dates block Save/Yes while preserving correction, Change and Cancel guards", () => {
  for (const confirming of [false, true]) {
    const view = render({ day: 29, year: 2001, invalidDate: true, confirming, error: "Choose a valid date." });
    assert.equal(view.target(confirming ? "age-yes" : "age-save").disabled, true);
    for (const name of Object.keys(pickerActions)) assert.equal(view.target(name).disabled, confirming, name);
    if (confirming) assert.equal(view.target("age-change").disabled, false);
    assert.equal(view.target("age-cancel").disabled, false);
    assert.ok(view.text.includes("Choose a valid date."));
    const error = view.parts.find((p) => p.y === 220);
    assert.deepEqual(bounds(error), [800, 220, 1120, 48]);
  }
});

test("server errors remain visible without replacing controls or adding success disclaimers", () => {
  for (const confirming of [false, true]) {
    const view = render({ confirming, editing: true, error: "Could not save. Try again." });
    assert.ok(view.text.includes("Could not save. Try again."));
    assert.equal(view.target(confirming ? "age-yes" : "age-save").disabled, false);
    assert.equal(view.text.some((s) => /birth year|age band|never|saved/i.test(s)), false);
  }
});

test("only confirmed server erasure shows a persistent friendly panel and guest action", () => {
  for (const under13Notice of [false, undefined, "true"]) assert.equal(render({ year: 2025, under13Notice }).target("age-guest-continue"), undefined);
  for (let i = 0; i < 2; i++) {
    const view = render({ under13Notice: true, confirming: true, happyBirthday: true, saving: true, invalidDate: true, error: "Old error" });
    assert.equal(view.parts.length, 2);
    assert.equal(view.parts[0].kind, "panel");
    assert.deepEqual(bounds(view.parts[0]), [800, 380, 1120, 200]);
    assert.deepEqual(view.text, ["You need to be 13 or older to have an AeroBeat account.", "You can keep playing as a guest.", "Continue as guest"]);
    const button = view.target("age-guest-continue");
    assert.deepEqual(bounds(button), [800, 640, 380, 70]);
    assert.notEqual(button.disabled, true);
    button.onSelect();
    assert.deepEqual(view.calls, ["guest"]);
    assert.deepEqual(Array.from(view.parts.filter((p) => p.onSelect), (p) => p.name), ["age-guest-continue"]);
    assertNoOverlaps(view.parts);
  }
});

test("heading, error, pickers, inline prompt and buttons never overlap", () => {
  for (const confirming of [false, true]) for (const saving of [false, true]) {
    assertNoOverlaps(render({ editing: true, confirming, saving, error: "Choose a valid date." }).parts);
  }
});
