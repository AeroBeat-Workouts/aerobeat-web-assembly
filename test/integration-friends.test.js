// @ts-check
// Friends controller (src/integration/friends.js): view models in the athlete's words and the
// actions, against a fake api.friends/api.notify. No ranks, no times, teen locks, handles only.
import test from "node:test";
import assert from "node:assert/strict";
import { createFriendsController, SECTIONS, keypadPage, homeCardView, newsLine, playlistFriendsView, resultsFriendLine, feedView, weekView, privacyView, ageView, ageResultView, handleSuggestions, showCode } from "../src/integration/friends.js";

import { readFileSync } from "node:fs";
import vm from "node:vm";
import { createSmsScreen } from "@aerobeat/web-ui/screens";
import { bindMenuTheme, menuLayout, menuMetrics } from "@aerobeat/web-ui/menu-kit";
import * as aqua from "@aerobeat/theme-frutiger-aqua/primitives";
bindMenuTheme(aqua);
// Source-only kit contracts: Node cannot load the Vite-pinned theme shader exports.
const screensSource = readFileSync(new URL("../src/integration/friends-screens.js", import.meta.url), "utf8");
const smsSource = screensSource.slice(screensSource.indexOf("export function validSmsPhone"), screensSource.indexOf("/** @param {Record<string, any>} kit @param {number} x"));
const { validSmsPhone, canStartSms } = vm.runInNewContext(`${smsSource.replaceAll("export function", "function")}\n({validSmsPhone, canStartSms})`);

// Exercise the actual lifecycle functions at the existing source-only kit boundary.
const { createFriendsOverlays } = vm.runInNewContext(`${screensSource.slice(screensSource.indexOf("export function createFriendsOverlays")).replace("export function", "function")}\n({createFriendsOverlays})`);
const adapterSource = readFileSync(new URL("../src/integration/kit/adapter.js", import.meta.url), "utf8");
function menuFixture() {
  return { destroyed: false, screen: { id: "home", index: 0 }, hidden: false,
    app: { root: { addChild() {} } }, setHidden(on) { this.hidden = on; }, goTo(screen) { this.screen = screen; this.hidden = false; } };
}
function kitFixture(menu) {
  const added = [], removed = [];
  return { added, removed, items: [], clear() {}, reveal() {}, remove(p) { removed.push(p); },
    add(spec) { menu.app.root.addChild(); added.push(spec); return spec; } };
}
const friendsTabSource = screensSource.slice(screensSource.indexOf("export function friendsTab"), screensSource.indexOf("export function inviteScreen"));
const friendsTab = vm.runInNewContext(`${friendsTabSource.replaceAll("export function", "function")}\nfriendsTab`, {
  SECTIONS, X: 960, W: 900, SOFT: "gray", C: { ink: "black" },
  heading: (_kit, _x, _y, title, sub) => ({ title, sub }), backDome: () => ({}),
  T: (g, text) => g.fillText(text), rr: () => {}, qr: () => {},
});
const SHARE_IDS = ["workouts", "streak", "week", "bests", "score"];
const privacyProfile = (extra = {}) => ({ enabled: true, ageBand: "adult", code: "AAAA-AA", searchable: false, share: { workouts: true, streak: false, week: true, bests: false, score: true }, ...extra });
function friendsFixture(profile = privacyProfile(), update = async () => profile) {
  const calls = [];
  const api = { athlete: { ageRequired: false }, friends: {
    me: async () => profile,
    update: (payload) => { calls.push(payload); return update(payload); },
    list: async () => ({ friends: [{ athleteId: "b", handle: "sam#1" }], incoming: [{ athleteId: "c", handle: "jo#2" }] }),
    view: async () => ({ week: { total: 10, rows: [] } }),
    feed: async () => ({ items: [{ athleteId: "b", id: "w1", minutes: 10, points: 1 }] }),
    news: async () => NEWS, referrals: async () => ({ freeMonths: 1 }),
  } };
  return { c: createFriendsController({ api }), api, calls };
}
function privacyParts(c) {
  return friendsTab({ kit: { add: (p) => p }, host: { refresh: () => {} } }, c, { onBack: () => {}, onInvite: () => {}, onReport: () => {} });
}
function drawn(parts) {
  const text = [], strokes = [];
  const noop = () => {};
  const g = { fillText: (s) => text.push(s), strokeRect: noop, beginPath: noop, moveTo: noop, lineTo: noop, stroke: () => strokes.push(true), fill: noop, save: noop, restore: noop, measureText: (s) => ({ width: s.length }) };
  for (const p of parts) p.draw?.(g, p.w);
  return { text, strokes };
}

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

test("Friends Privacy is a real section with adult initial values and immediate kit actions, not Save", async () => {
  assert.ok(SECTIONS.some(([id, label]) => id === "privacy" && label === "Privacy"));
  const { c } = friendsFixture();
  await c.refresh(); c.section("privacy");
  const view = c.privacy();
  assert.equal(view.friendsOn, true);
  assert.deepEqual(view.switches.map(({ id, on, locked }) => ({ id, on, locked })), SHARE_IDS.map((id) => ({ id, on: c.state.me.share[id], locked: false })));
  assert.equal(view.search.on, false); assert.equal(view.search.locked, false);
  const actions = [];
  c.setFriendsOn = async (next) => { actions.push(["enabled", next]); };
  c.setShare = async (id, next) => { actions.push([id, next]); };
  let parts = privacyParts(c);
  const names = ["friends-enabled", ...SHARE_IDS.map((id) => "share-" + id), "share-search"];
  for (const name of names) {
    const part = parts.find((p) => p.name === name);
    assert.ok(part, name); assert.equal(Boolean(part.disabled), false, name);
    assert.equal(typeof part.onSelect, "function", name);
    await part.onSelect();
  }
  assert.deepEqual(actions, [["enabled", false], ...SHARE_IDS.map((id) => [id, !c.state.me.share[id]]), ["search", true]]);
  assert.ok(!parts.some((p) => /save/i.test(p.name || p.label || "")), "each control saves immediately");
  for (const name of names) {
    const on = name === "friends-enabled" ? true : name === "share-search" ? false : c.state.me.share[name.slice(6)];
    const current = drawn([parts.find((p) => p.name === name)]);
    assert.equal(current.strokes.length > 0, on, `${name} draws its checked state`);
  }
  c.state.me = privacyProfile({ enabled: false, searchable: true, share: Object.fromEntries(SHARE_IDS.map((id) => [id, false])) });
  parts = privacyParts(c);
  assert.equal(c.privacy().friendsOn, false); assert.equal(c.privacy().search.on, true);
  assert.equal(drawn([parts.find((p) => p.name === "friends-enabled")]).strokes.length, 0);
  assert.ok(drawn([parts.find((p) => p.name === "share-search")]).strokes.length > 0);
  await parts.find((p) => p.name === "friends-enabled").onSelect();
  await parts.find((p) => p.name === "share-search").onSelect();
  assert.deepEqual(actions.slice(-2), [["enabled", true], ["search", false]]);
});

test("privacy updates send only the immediate field, stay nonoptimistic, and use the returned profile", async () => {
  for (const id of ["enabled", ...SHARE_IDS, "search"]) {
    let finish;
    const pending = new Promise((resolve) => { finish = resolve; });
    const original = privacyProfile();
    const { c, calls } = friendsFixture(original, () => pending);
    await c.refresh(); c.section("privacy");
    assert.equal(c.state.privacySaving, false);
    c.state.note = "Old error";
    const next = id === "enabled" ? false : id === "search" ? true : !original.share[id];
    const work = id === "enabled" ? c.setFriendsOn(next) : c.setShare(id, next);
    assert.deepEqual(calls, [id === "enabled" ? { enabled: next } : id === "search" ? { searchable: next } : { share: { [id]: next } }]);
    assert.equal(c.state.privacySaving, true);
    assert.strictEqual(c.state.me, original, "no optimistic profile replacement");
    assert.deepEqual(c.privacy(), privacyView(original), "checkbox values stay unchanged before completion");
    for (const part of privacyParts(c).filter((p) => p.name === "friends-enabled" || p.name?.startsWith("share-"))) {
      assert.equal(part.disabled, true, part.name);
      await part.onSelect?.();
    }
    await c.setShare("week", false); await c.setFriendsOn(true);
    assert.equal(calls.length, 1, "pending blocks overlapping mutations at controller boundary");
    const returned = privacyProfile({ enabled: false, searchable: false, share: { workouts: false, streak: true, week: false, bests: true, score: false } });
    finish(returned); await work;
    assert.strictEqual(c.state.me, returned, "saved profile, not an optimistic local merge, is authoritative");
    assert.equal(c.state.privacySaving, false); assert.equal(c.state.note, "");
  }
});

test("Friends off and back on persist immediately without discarding category choices or stale Home state", async () => {
  let profile = privacyProfile();
  const originalShare = { ...profile.share };
  const { c, api, calls } = friendsFixture(profile, async (payload) => { profile = { ...profile, ...payload }; return profile; });
  api.friends.me = async () => profile;
  await c.refresh();
  await c.setFriendsOn(false);
  assert.deepEqual(calls, [{ enabled: false }]);
  assert.equal(c.privacy().friendsOn, false); assert.deepEqual(c.state.me.share, originalShare);
  assert.equal(c.homeCard().state, "off");
  await c.setFriendsOn(true);
  assert.deepEqual(calls, [{ enabled: false }, { enabled: true }]);
  assert.equal(c.privacy().friendsOn, true); assert.deepEqual(c.state.me.share, originalShare);
  assert.notEqual(c.homeCard().state, "off");
});

test("privacy failure preserves old profile and offers a note; successful retry clears it", async () => {
  for (const id of ["enabled", "workouts", "search"]) {
    let fail = true;
    const original = privacyProfile(), returned = privacyProfile({ searchable: true });
    const { c, calls } = friendsFixture(original, async () => { if (fail) throw new Error("network unavailable"); return returned; });
    await c.refresh();
    const change = () => id === "enabled" ? c.setFriendsOn(false) : c.setShare(id, true);
    await change();
    assert.strictEqual(c.state.me, original); assert.deepEqual(c.privacy(), privacyView(original));
    assert.equal(c.state.privacySaving, false);
    assert.match(c.state.note, /Could not change/); assert.match(c.state.note, /network unavailable/);
    fail = false; await change();
    assert.equal(calls.length, 2); assert.strictEqual(c.state.me, returned);
    assert.equal(c.state.note, ""); assert.equal(c.state.privacySaving, false);
  }
});

test("teen score and search are disabled and refused by controller while other categories work", async () => {
  let profile = privacyProfile({ ageBand: "teen", searchable: false, share: { workouts: true, streak: false, week: true, bests: false, score: false } });
  const { c, calls } = friendsFixture(profile, async (payload) => { profile = { ...profile, share: { ...profile.share, ...payload.share } }; return profile; });
  await c.refresh(); c.section("privacy");
  let parts = privacyParts(c);
  for (const id of ["score", "search"]) {
    const part = parts.find((p) => p.name === "share-" + id);
    assert.equal(part.disabled, true);
    await part.onSelect?.();
    await c.setShare(id, true);
  }
  assert.equal(calls.length, 0, "teen cannot bypass disabled kit targets");
  assert.equal(c.state.me.searchable, false); assert.equal(c.state.me.share.score, false);
  for (const id of SHARE_IDS.filter((id) => id !== "score")) {
    assert.equal(Boolean(parts.find((p) => p.name === "share-" + id).disabled), false);
    const before = { ...c.state.me.share };
    await c.setShare(id, !before[id]);
    assert.deepEqual(calls.at(-1), { share: { [id]: !before[id] } });
    assert.deepEqual(c.state.me.share, { ...before, [id]: !before[id] });
  }
  parts = privacyParts(c);
  assert.ok(drawn(parts).text.some((s) => s.includes("18+")), "teen locks are explained");
});

test("privacy load failure has a real refresh retry and clears the error after success", async () => {
  const { c, api } = friendsFixture();
  api.friends.me = async () => { throw new Error("offline"); };
  await c.refresh(); c.section("privacy");
  assert.equal(c.state.me, null); assert.match(c.state.note, /Could not load Friends/);
  const parts = privacyParts(c);
  assert.ok(!parts.some((p) => p.name === "friends-enabled" || p.name?.startsWith("share-")), "no false default controls while profile unavailable");
  const retry = parts.find((p) => p.name === "friends-privacy-retry");
  assert.equal(typeof retry?.onSelect, "function");
  api.friends.me = async () => privacyProfile();
  await retry.onSelect();
  assert.equal(c.state.me.enabled, true); assert.equal(c.state.note, "");
  assert.ok(privacyParts(c).some((p) => p.name === "friends-enabled"));
});

test("refresh while Friends is off clears stale social data, changes Home, and hides social controls", async () => {
  const { c, api } = friendsFixture();
  await c.refresh();
  assert.equal(c.homeCard().state, "some");
  const staleSocial = Object.fromEntries(["list", "view", "feed", "news", "referrals"].map((id) => [id, c.state[id]]));
  const off = privacyProfile({ enabled: false });
  let socialLoads = 0;
  api.friends.me = async () => off;
  for (const id of ["list", "view", "feed", "news", "referrals"]) api.friends[id] = async () => { socialLoads++; throw new Error("must not load while off"); };
  c.state.invite = { url: "old invite" };
  await c.refresh();
  assert.equal(socialLoads, 0);
  for (const id of ["list", "view", "feed", "news", "referrals", "invite"]) assert.equal(c.state[id], null, id);
  assert.deepEqual(c.friends(), []); assert.deepEqual(c.requests(), []); assert.deepEqual(c.feed(), []); assert.equal(c.week(), null);
  assert.equal(c.homeCard().state, "off"); assert.equal(c.homeCard().action, "privacy");
  assert.ok(!c.homeCard().lines.some((s) => s.includes("sam")));
  // Even if stale responses are still around, the off UI must gate every social section.
  Object.assign(c.state, staleSocial);
  for (const [section] of SECTIONS.filter(([id]) => id !== "privacy")) {
    c.section(section);
    const parts = privacyParts(c);
    assert.ok(drawn(parts).text.some((s) => /Friends is off/i.test(s)), section);
    const open = parts.find((p) => p.name === "friends-open-privacy");
    assert.equal(typeof open?.onSelect, "function", section);
    assert.ok(!parts.some((p) => /^(kp-|req-|react-|friend-|feed-|friends-(invite|new-code|send|search|accept|decline|remove|block|report|react))/.test(p.name || "")), section);
    await open.onSelect(); assert.equal(c.state.section, "privacy");
  }
  api.friends.me = async () => privacyProfile();
  api.friends.list = async () => ({ friends: [] });
  await c.refresh();
  assert.equal(c.homeCard().state, "none"); assert.equal(c.homeCard().action, "invite");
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

function smsFixture(t) {
  const state = { step: "consent", phone: "4155552671", code: "", available: true, checked: false, tz: "Etc/UTC",
    consentText: "Exact live consent. Up to 3 msgs/week. STOP HELP.", sent: false, saving: false, error: "", maskedPhone: "" };
  const opened = [], targets = [];
  const menu = { xr: { active: true }, hands: { targets } };
  const kit = { menu, metrics: menuMetrics(menu), layout: menuLayout(menu),
    add(spec) {
      const p = { ...spec, id: spec.name, redraw() {} };
      if (spec.onSelect) { p.target = { name: p.id, onSelect: spec.onSelect }; targets.push(p.target); }
      return p;
    },
    remove(p) { if (p.target) targets.splice(targets.indexOf(p.target), 1); },
  };
  const appSource = readFileSync(new URL("../src/integration/app.js", import.meta.url), "utf8");
  const source = appSource.slice(appSource.indexOf("function smsActions()"), appSource.indexOf("function closeSms()"));
  const model = () => ({ ...state, canSubmit: canStartSms(state) });
  const actions = vm.runInNewContext(`${source}\nsmsActions();`, {
    sms: state, showSms: () => screen.update(model()), smsKey: () => assert.fail("unexpected phone/code edit"),
    window: { open: (...args) => opened.push(args) },
    submitSms: () => assert.fail("unexpected SMS submission"), stopSms: () => assert.fail("unexpected SMS stop"),
  });
  const screen = createSmsScreen({ kit, menu }, { model: model(), actions });
  t.after(() => screen.remove());
  const find = name => screen.parts.find(p => p.name === name);
  function draw(name) {
    const p = find(name), text = [];
    const g = new Proxy({ measureText: s => ({ width: s.length * 7 }), fillText: s => text.push(s),
      createLinearGradient: () => ({ addColorStop() {} }) }, { get: (obj, key) => key in obj ? obj[key] : () => {} });
    p.draw(g, p.w, p.h, p);
    return text.join(" ");
  }
  return { state, screen, opened, find, draw };
}

test("SMS common screen exposes real consent, separate code input and no false sent claim", t => {
  const { state, screen, find, draw } = smsFixture(t);
  assert.equal(find("sms-send").target.disabled, true);
  assert.equal(draw("sms-consent"), state.consentText, "render the backend text without a stale UI copy");
  assert.equal(find("sms-code-input"), undefined);
  find("sms-consent").target.onSelect();
  assert.equal(state.checked, true);
  assert.equal(find("sms-send").target.disabled, false);
  screen.update({ ...state, step: "code", code: "123456", canSubmit: true });
  assert.ok(draw("sms-code-input").includes("123456"));
  assert.equal(find("sms-confirm").target.disabled, false);
  assert.equal(find("sms-consent"), undefined);
  const text = draw("sms-delivery");
  assert.ok(text.includes("Texts aren't being sent yet. No text was sent."));
  assert.ok(!text.includes("A code was sent"));
  for (const digit of "0123456789") assert.ok(find("sms-key-" + digit).target);
  assert.ok(find("sms-change-phone").target);
});

test("SMS legal controls open exact external pages without changing consent or sending", t => {
  const { state, opened, find, draw } = smsFixture(t);
  const consent = find("sms-consent");
  for (const [name, label] of [["sms-terms", "Terms ↗"], ["sms-privacy", "Privacy Policy ↗"]]) {
    const link = find(name);
    assert.equal(draw(name), label);
    assert.ok(link.y - link.h / 2 > consent.y + consent.h / 2, "legal hit area must not overlap checkbox");
    assert.ok(!link.target.disabled);
    link.target.onSelect();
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
  assert.equal(find("sms-send").target.disabled, true);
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

test("theme replacement rebinds the shared host retained by cached screen consumers", () => {
  const kits = [];
  const { createKitHost } = vm.runInNewContext(`${adapterSource.slice(adapterSource.indexOf("export function createKitHost")).replace("export function", "function")}\n({createKitHost})`, {
    createKit(menu) { const kit = kitFixture(menu); kits.push(kit); return kit; },
  });
  const oldMenu = menuFixture(), nextMenu = menuFixture();
  const host = createKitHost({ menu: oldMenu, pc: {} });
  const retainedConsumer = () => host.show(({ kit }) => [kit.add({ name: "music-screen" })]);
  retainedConsumer();
  const oldKit = host.kit;
  oldMenu.destroyed = true; oldMenu.app.root = null;
  host.setMenu(nextMenu);
  assert.equal(host.open, false, "old screen is not carried onto the new app");
  assert.equal(host.kit, null, "new kit remains lazy");
  retainedConsumer();
  assert.notEqual(host.kit, oldKit);
  assert.equal(oldKit.added.length, 1);
  assert.equal(host.kit.added.length, 1);
  assert.equal(nextMenu.hidden, true);
  host.setMenu(nextMenu);
  assert.equal(kits.length, 2, "rebinding the same menu does not recreate its kit");
  host.close();
  assert.equal(nextMenu.screen.id, "home");
  assert.equal(nextMenu.hidden, false);
});

test("Birthday greetings retire with their menu and render again without a Friends link", async () => {
  const oldMenu = menuFixture(), oldKit = kitFixture(oldMenu);
  const options = { ctl: {}, birthdayGreeting: () => 'Happy Birthday!', content: () => ({}), isMenu: () => true };
  const old = createFriendsOverlays({ ...options, menu: oldMenu, kit: oldKit });
  await old.sync();
  assert.equal(oldKit.added.length, 1);
  oldMenu.destroyed = true; oldMenu.app.root = null;
  await old.sync();
  old.destroy(); old.reset();
  await old.sync();
  assert.equal(oldKit.added.length, 1, "no addChild call through a destroyed app");
  assert.equal(old.parts.length, 0);
  const nextMenu = menuFixture(), nextKit = kitFixture(nextMenu);
  const next = createFriendsOverlays({ ...options, menu: nextMenu, kit: nextKit });
  await next.sync();
  assert.equal(nextKit.added[0].name, "home-birthday");
  assert.equal(nextKit.added[0].onSelect, undefined);
});

test("birthday greeting refreshes only the current Home overlay and preserves preview rendering", async () => {
  const { createFriendsOverlays: create } = vm.runInNewContext(`${screensSource.slice(screensSource.indexOf("export function createFriendsOverlays")).replace("export function", "function")}\n({createFriendsOverlays})`, {
    T: (g, text) => g.fillText(text), SOFT: "gray",
  });
  const menu = menuFixture(), kit = kitFixture(menu);
  let greeting = "Happy Birthday!";
  const overlays = create({ menu, kit, birthdayGreeting: () => greeting,
    content: () => ({ recommended: [{ id: "p", source: "aerobeat-api" }] }), isMenu: () => true, onOpen() {},
    ctl: { homeCard: () => ({ title: "Friends", lines: ["Your week"] }), playlist: async () => ({ rows: ["Friend progress"], mine: null }) },
  });
  const text = [];
  const draw = () => { text.length = 0; overlays.parts[0].draw({ fillText: (s) => text.push(s) }, 520); };
  await overlays.sync(); draw();
  assert.ok(text.includes("Happy Birthday!"));
  await overlays.sync();
  assert.equal(kit.added.length, 1, "unchanged greeting does not duplicate the Home card");
  greeting = "";
  await overlays.sync();
  assert.equal(overlays.parts.length, 0, "no Friends card remains when the greeting retires");
  assert.equal(kit.removed.length, 1, "previous greeting is retired before replacement");
  menu.screen = { id: "preview", index: 1 };
  await overlays.sync(); draw();
  assert.equal(overlays.parts[0].name, "preview-friends");
  assert.ok(text.includes("Friend progress"), "birthday-aware key still admits current preview result");
});

test("pending playlist overlays cannot render after destruction or a newer same-playlist sync", async () => {
  for (const retire of ["destroy-menu", "destroy-overlays", "reset"]) {
    const menu = menuFixture(), kit = kitFixture(menu), replies = [];
    menu.screen = { id: "preview", index: 1 };
    const overlays = createFriendsOverlays({ menu, kit, content: () => ({ recommended: [{ id: "p", source: "aerobeat-api" }] }), isMenu: () => true, onOpen() {}, ctl: {
      playlist: () => new Promise((resolve) => replies.push(resolve)),
    } });
    const pending = overlays.sync();
    let current;
    if (retire === "destroy-menu") { menu.destroyed = true; menu.app.root = null; }
    else if (retire === "destroy-overlays") overlays.destroy();
    else { overlays.reset(); current = overlays.sync(); }
    replies[0]({ rows: ["stale"], mine: null });
    await pending;
    assert.equal(kit.added.length, 0, retire);
    if (current) {
      replies[1]({ rows: ["current"], mine: null });
      await current;
      assert.equal(kit.added.length, 1);
      assert.equal(kit.added[0].name, "preview-friends");
    }
  }
});

test("actual integration menu start retires overlays and rebinds host before new-menu mounts", async () => {
  const source = readFileSync(new URL("../src/integration/app.js", import.meta.url), "utf8");
  const start = source.slice(source.indexOf("start: async (theme, canvas) => {") + "start: ".length, source.indexOf("\n  }\n});", source.indexOf("start: async")) + 4);
  const next = menuFixture(), calls = [];
  const context = {
    pc: {}, placeholderContent: () => ({}), onPlay() {}, onItem() {}, menu: menuFixture(), camera: null,
    overlays: { destroy() { calls.push("retire"); } }, kitHost: { setMenu(m) { assert.equal(m, next); calls.push("rebind"); } },
    createMenu: async () => next, game: { setThemeKit() {} }, themeKits: {},
    bindMenuTypeface() { calls.push("typeface"); }, imageRefreshApp: null, pumpImages() {},
    state: { mode: "menu" }, menuCovers: () => ({}), imageFor() {}, refreshRound5() {},
    mountVrButton() { assert.fail('integration must not mount a standalone VR entry button'); },
    mountCameraButton() {}, mediapipeAssets() {},
    mountPlaylistThemeToggle() { assert.equal(context.overlays, null); assert.equal(context.menu, next); calls.push("mount"); },
    mountDmca() {}, installPlaces: async () => {},
    URLSearchParams, location: { search: "" },
  };
  next.app.on = event => assert.equal(event, 'destroy', 'song preparation must not run from the menu update loop');
  const boot = vm.runInNewContext(`(${start})`, context);
  assert.equal(await boot({}, {}), next);
  assert.deepEqual(calls, ["retire", "typeface", "rebind", "mount"]);
});
