// @ts-check
// Friends controller (src/integration/friends.js): view models in the athlete's words and the
// actions, against a fake api.friends/api.notify. No ranks, no times, teen locks, handles only.
import test from "node:test";
import assert from "node:assert/strict";
import { createFriendsController, keypadPage, homeCardView, newsLine, playlistFriendsView, resultsFriendLine, feedView, weekView, privacyView, ageView, ageResultView, handleSuggestions, showCode } from "../src/integration/friends.js";

import { readFileSync } from "node:fs";
import vm from "node:vm";
// Source-only kit contracts: Node cannot load the Vite-pinned theme shader exports.
const screensSource = readFileSync(new URL("../src/integration/friends-screens.js", import.meta.url), "utf8");
const smsSource = screensSource.slice(screensSource.indexOf("export function validSmsPhone"), screensSource.indexOf("/** @param {Record<string, any>} kit @param {number} x"));
const { validSmsPhone, canStartSms, smsScreen } = vm.runInNewContext(`${smsSource.replaceAll("export function", "function")}\n({validSmsPhone, canStartSms, smsScreen})`, {
  heading: () => ({}), C: { ink: "black" }, T: (g, s) => g.fillText(s), wrapLines: (_g, s) => [s],
});

const NEWS = { lines: [{ kind: "group_week", minutes: 412 }, { kind: "friend_beat_your_best", handle: "sam#4821", title: "Winter Nights", when: "today" }, { kind: "friend_streak", handle: "ana#0042", days: 20, when: "today" }, { kind: "you_beat_friend_best", handle: "jo#1111", title: "X", when: "this week" }] };

test("keypad pages cover the 31-character set in 6-key pages", () => {
  const all = Array.from({ length: 6 }, (_, p) => keypadPage(p).keys).flat();
  assert.equal(all.join(""), "23456789ABCDEFGHJKMNPQRSTUVWXYZ");
  assert.equal(keypadPage(6).page, 0); assert.equal(keypadPage(0).pages, 6);
  assert.equal(showCode("K7QM2P"), "K7QM-2P");
});

test("home card states: guest, age, off, none, some (group + 2 news lines)", () => {
  assert.equal(homeCardView(null, null, null).lines[0], "Sign in to add friends");
  assert.equal(homeCardView({ ageRequired: true }, null, null).state, "age");
  assert.equal(homeCardView({ friends: { enabled: false } }, null, null).state, "off");
  assert.match(homeCardView({ friends: { enabled: true, code: "K7QM-2P" } }, null, { friends: [] }).lines[1], /K7QM-2P/);
  const some = homeCardView({ friends: { enabled: true } }, NEWS, { friends: [{}] });
  assert.deepEqual(some.lines, ["You and your friends moved 412 minutes this week", "sam beat your best on Winter Nights", "ana is on a 20-day streak"]);
});

test("words: handles shown by name only; no ranks or clock times anywhere", () => {
  assert.equal(newsLine(NEWS.lines[3]), "You beat jo's best on X");
  const p = playlistFriendsView({ mine: { points: 40000, when: "earlier" }, friends: [1, 2, 3, 4, 5].map((i) => ({ handle: `f${i}#000${i}`, points: 1000 * i, when: "this week" })) });
  assert.deepEqual(p?.rows, ["f1 1,000 · this week", "f2 2,000 · this week", "f3 3,000 · this week"]);
  assert.equal(p?.more, "+2 more"); assert.equal(p?.mine, "Your best 40,000 · earlier");
  const all = JSON.stringify([p, homeCardView({ friends: { enabled: true } }, NEWS, { friends: [{}] })]);
  assert.doesNotMatch(all, /#\d|rank|position|place|\d{1,2}:\d\d|Monday|Tuesday/);
});

test("results line: beat a friend, else the nearest friend best", () => {
  const p = { friends: [{ handle: "sam#1", points: 48200 }, { handle: "jo#2", points: 30000 }] };
  assert.equal(resultsFriendLine(p, 40000), "You beat jo's best on this playlist");
  assert.equal(resultsFriendLine(p, 1000), "jo's best: 30,000");
  assert.equal(resultsFriendLine({ friends: [] }, 1), null);
});

test("feed: five reactions with counts and mine; own workouts show who reacted", () => {
  const f = feedView({ items: [{ athleteId: "b", handle: "sam#1", id: "w1", playlist: "p", minutes: 20, points: 48200, when: "today", counts: { fire: 2 }, mine: "fire" }, { athleteId: "a", self: true, id: "w2", song: "s", minutes: 3, points: 5, when: "earlier", reactions: [{ handle: "sam#1", emoji: "heart" }] }] });
  assert.equal(f[0].reactions?.length, 5);
  assert.deepEqual(f[0].reactions?.find((r) => r.id === "fire"), { id: "fire", emoji: "🔥", count: 2, mine: true });
  assert.equal(f[1].who, "You"); assert.deepEqual(f[1].reactedBy, ["❤️ sam"]); assert.equal(f[1].reactions, null);
});

test("week: you first, minutes only", () => {
  const w = weekView({ week: { total: 13, rows: [{ self: true, minutes: 1 }, { handle: "b#1", minutes: 2 }, { handle: "c#2", minutes: 10 }] } });
  assert.deepEqual(w?.rows.map((r) => r.who), ["You", "b", "c"]); assert.equal(w?.total, "Together: 13 minutes");
});

test("privacy: teen locks shown as 18+", () => {
  const t = privacyView({ enabled: true, ageBand: "teen", share: { workouts: true, score: false }, searchable: false });
  assert.equal(t.search.locked, true); assert.equal(t.search.lockLabel, "18+");
  assert.equal(t.switches.find((s) => s.id === "score")?.locked, true);
  assert.equal(privacyView({ ageBand: "adult", share: {} }).search.locked, false);
});

test("SMS consent is explicit, phone and browser time zone are required", () => {
  assert.equal(validSmsPhone("(415) 555-2671"), true);
  assert.equal(validSmsPhone("+14155552671"), true);
  for (const phone of ["", "123", "1155552671", "+444155552671"]) assert.equal(validSmsPhone(phone), false);
  const s = { phone: "4155552671", available: true, checked: false, tz: "America/Los_Angeles", consentText: "Live backend consent", saving: false };
  assert.equal(canStartSms(s), false);
  assert.equal(canStartSms({ ...s, checked: true }), true);
  for (const delta of [{ tz: "" }, { consentText: "" }, { available: false }, { saving: true }, { phone: "123" }]) assert.equal(canStartSms({ ...s, checked: true, ...delta }), false);
});

test("SMS kit screens expose real consent, separate code input and no false sent claim", () => {
  const kit = { add: (spec) => spec };
  const noop = () => {};
  const actions = { key: noop, toggle: noop, submit: noop, change: noop, cancel: noop, stop: noop, terms: noop, privacy: noop };
  const state = { step: "consent", phone: "4155552671", code: "", available: true, checked: false, tz: "Etc/UTC", consentText: "Exact live consent. Up to 3 msgs/week. STOP HELP.", sent: false, saving: false };
  let parts = smsScreen({ kit }, state, actions);
  assert.equal(parts.find((p) => p.name === "sms-send").disabled, true);
  assert.ok(parts.some((p) => p.name === "sms-consent"));
  const consentDrawn = [];
  parts.find((p) => p.name === "sms-consent").draw({ strokeRect: () => {}, fillText: (s) => consentDrawn.push(s) });
  assert.deepEqual(consentDrawn, [state.consentText], "render the backend text without a stale UI copy");
  assert.ok(!parts.some((p) => p.name === "sms-code-input"));
  parts = smsScreen({ kit }, { ...state, checked: true }, actions);
  assert.equal(parts.find((p) => p.name === "sms-send").disabled, false);
  parts = smsScreen({ kit }, { ...state, step: "code", code: "123456" }, actions);
  assert.ok(parts.some((p) => p.name === "sms-code-input"));
  assert.equal(parts.find((p) => p.name === "sms-confirm").disabled, false);
  assert.ok(!parts.some((p) => p.name === "sms-consent"));
  const text = [];
  const g = { save: noop, restore: noop, measureText: (s) => ({ width: s.length }), fillText: (s) => text.push(s) };
  for (const p of parts) if (p.draw) p.draw(g, p.w);
  assert.ok(text.includes("Texts aren't being sent yet. No text was sent."));
  assert.ok(!text.some((s) => s.includes("A code was sent")));
  for (const digit of "0123456789") assert.ok(parts.some((p) => p.name === "sms-key-" + digit));
  assert.ok(parts.some((p) => p.name === "sms-change-phone"));
});

test("SMS legal controls open exact external pages without changing consent or sending", () => {
  const opened = [];
  const state = { step: "consent", phone: "4155552671", code: "", checked: false, available: true, tz: "Etc/UTC", consentText: "Exact backend consent", saving: false };
  let parts;
  const appSource = readFileSync(new URL("../src/integration/app.js", import.meta.url), "utf8");
  const showSource = appSource.slice(appSource.indexOf("function showSms()"), appSource.indexOf("function closeSms()"));
  vm.runInNewContext(`${showSource}\nshowSms();`, {
    sms: state, overlays: null, kitHost: { show: (build) => { parts = build({ kit: { add: (p) => p } }); } },
    smsScreen, smsKey: () => assert.fail("legal link edited phone/code"),
    window: { open: (...args) => opened.push(args) },
    submitSms: () => assert.fail("legal link submitted SMS"), stopSms: () => assert.fail("legal link stopped SMS"),
  });
  const consent = parts.find((p) => p.name === "sms-consent");
  for (const [name, label] of [["sms-terms", "Terms ↗"], ["sms-privacy", "Privacy Policy ↗"]]) {
    const link = parts.find((p) => p.name === name);
    assert.equal(link.label, label);
    assert.ok(link.y - link.h / 2 > consent.y + consent.h / 2, "legal hit area must not overlap checkbox");
    link.onSelect();
    assert.equal(state.checked, false);
    assert.equal(state.phone, "4155552671");
    assert.equal(state.code, "");
    assert.equal(state.step, "consent");
    assert.equal(state.saving, false);
  }
  assert.deepEqual(opened, [
    ["https://www.aerobeat-workouts.com/legal/terms/", "_blank", "noopener,noreferrer"],
    ["https://www.aerobeat-workouts.com/legal/privacy/", "_blank", "noopener,noreferrer"],
  ]);
  assert.equal(parts.find((p) => p.name === "sms-send").disabled, true);
});

test("age and handle steps", () => {
  const v = ageView({ month: 13, year: 1800 }, Date.parse("2026-12-02"));
  assert.equal(v.month, 1); assert.equal(v.year, 1926); assert.equal(v.confirm, "Born January 1926?");
  assert.equal(ageResultView({ band: "under13" }).signedOut, true);
  const s = handleSuggestions(); assert.equal(s.length, 4); for (const h of s) assert.match(h, /^[a-z]+_[a-z]+$/);
});

test("controller: code entry, request, react toggles, errors become notes", async () => {
  const calls = [];
  let feed = { items: [{ athleteId: "b", id: "w1", mine: null, counts: {} }] };
  const api = {
    athlete: { ageRequired: false },
    friends: {
      me: async () => ({ enabled: true, code: "AAAA-AA", share: {} }), list: async () => ({ friends: [], incoming: [] }), view: async () => ({}), news: async () => NEWS, referrals: async () => ({ freeMonths: 1 }),
      feed: async () => feed,
      request: async (b) => { calls.push(["request", b]); return { sent: true }; },
      react: async (o, w, e) => { calls.push(["react", o, w, e]); feed = { items: [{ ...feed.items[0], mine: e }] }; return {}; },
      block: async () => { throw new Error("nope"); },
    },
  };
  const c = createFriendsController({ api });
  await c.refresh();
  for (const ch of "K7QM2P") c.key(ch);
  c.key("Z"); assert.equal(c.keypad().entered, "K7QM-2P", "6 characters max");
  c.key("0"); await c.sendCode();
  assert.deepEqual(calls[0], ["request", { code: "K7QM2P" }]); assert.equal(c.state.note, "Request sent"); assert.equal(c.state.code, "");
  await c.react("b", "w1", "fire"); await c.react("b", "w1", "fire");
  assert.deepEqual(calls.slice(1).map((x) => x[3]), ["fire", null], "second press removes it");
  await c.block("b"); assert.match(c.state.note, /Could not block/);
  assert.equal(c.referral().title, "You have a free month waiting");
});
