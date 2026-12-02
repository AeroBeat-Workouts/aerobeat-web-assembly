// @ts-check
// Friends controller (src/integration/friends.js): view models in the athlete's words and the
// actions, against a fake api.friends/api.notify. No ranks, no times, teen locks, handles only.
import test from "node:test";
import assert from "node:assert/strict";
import { createFriendsController, keypadPage, homeCardView, newsLine, playlistFriendsView, resultsFriendLine, feedView, weekView, privacyView, ageView, ageResultView, handleSuggestions, showCode } from "../src/integration/friends.js";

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
