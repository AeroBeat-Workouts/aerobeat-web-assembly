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
  for (const part of parts) part.draw?.(g, part.w);
  return { state, parts, text, calls, target: (name) => parts.find((part) => part.name === name) };
}

test("unknown day stays explicitly optional without inventing a legacy date", () => {
  const view = render();
  assert.ok(view.text.includes("Day (optional)"));
  assert.ok(view.text.includes("February"));
  assert.ok(view.text.includes("2000"));
  assert.equal(view.state.day, null);
  assert.equal(view.target("age-continue").disabled, false);
  assert.equal(view.parts.some((p) => p.name?.includes("clear")), false);
});

test("known day is displayed unchanged, including an invalid draft", () => {
  for (const [day, invalidDate] of [[29, false], [31, true]]) {
    const view = render({ day, invalidDate });
    assert.ok(view.text.includes(`Day ${day}`));
    assert.equal(view.text.includes("Day (optional)"), false);
    assert.equal(view.state.day, day);
  }
});

test("native action targets preserve month/year steps and emit optional day actions", () => {
  const view = render();
  const expected = {
    "age-month-prev": "month-down", "age-month-next": "month",
    "age-day-prev": "day-down", "age-day-next": "day-up",
    "age-year-down-10": "year-down-10", "age-year-down": "year-down",
    "age-year-up": "year-up", "age-year-up-10": "year-up-10",
    "age-continue": "continue", "setup-cancel": "cancel",
  };
  for (const [name, action] of Object.entries(expected)) {
    const target = view.target(name);
    assert.ok(target, name);
    assert.equal(target.kind, "pill");
    assert.equal(target.disabled, false);
    target.onSelect();
    assert.equal(view.calls.at(-1), action);
  }
});

test("confirmation shows exactly month/day/year or legacy month/year, without editing controls", () => {
  for (const day of [null, 29]) {
    const view = render({ day, confirming: true });
    assert.ok(view.text.includes(day === null ? "February 2000: is your birthday?" : "February 29 2000: is your birthday?"));
    // VM arrays have a different prototype; compare host-realm values, not realm identity.
    assert.deepEqual(Array.from(view.parts.filter((p) => p.name), (p) => p.name), ["age-change", "age-confirm", "setup-cancel"]);
    assert.equal(view.text.some((s) => ["<", ">", "-10 y", "+10 y", "Day (optional)"].includes(s)), false);
    view.target("age-change").onSelect();
    view.target("age-confirm").onSelect();
    view.target("setup-cancel").onSelect();
    assert.deepEqual(view.calls, ["edit", "confirm", "cancel"]);
  }
});

test("saving disables every selectable target and keeps the saving confirmation label", () => {
  for (const confirming of [false, true]) {
    const view = render({ saving: true, confirming });
    for (const part of view.parts.filter((p) => p.onSelect)) assert.equal(part.disabled, true, part.name);
    if (confirming) assert.ok(view.text.includes("Saving…"));
  }
});

test("invalid date disables Continue and Confirm but leaves correction and cancellation enabled", () => {
  for (const confirming of [false, true]) {
    const view = render({ day: 29, year: 2001, invalidDate: true, confirming, error: "Choose a valid date." });
    const submit = confirming ? "age-confirm" : "age-continue";
    assert.equal(view.target(submit).disabled, true);
    for (const p of view.parts.filter((p) => p.onSelect && p.name !== submit)) assert.equal(p.disabled, false, p.name);
    assert.ok(view.text.includes("Choose a valid date."));
  }
});

test("editing copy explains month/day retention and transient birth year", () => {
  const view = render({ editing: true });
  assert.ok(view.text.includes("We keep your age band and supplied month/day, never your birth year."));
  assert.equal(view.text.some((s) => s.includes("only your age band")), false);
});

test("editor rows, error plate and cancellation have non-overlapping design bounds", () => {
  for (const confirming of [false, true]) {
    const { parts } = render({ editing: true, confirming, error: "Choose a valid date." });
    for (let i = 0; i < parts.length; i++) {
      const a = parts[i];
      for (const b of parts.slice(i + 1)) {
        const overlaps = Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2;
        assert.equal(overlaps, false, `overlap: ${a.name || a.y} / ${b.name || b.y}`);
      }
    }
  }
});
