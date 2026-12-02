// @ts-check
// Source-only card/pager regressions. Actual flat/VR navigation belongs to the DMCA E2E.
import test from "node:test";
import assert from "node:assert/strict";
import { cardCanvas, messageCard, messagePageCard, messagePlace, wrapMessageBody, wrapText } from "../src/integration/dmca-ui.js";

/** Proportional fake measurements, distinct title/body fonts; no browser required. */
const measuredContext = () => ({
  font: "",
  /** @param {string} s */
  measureText(s) { return { width: [...s].reduce((n, c) => n + (c === "W" ? 20 : 10), 0) * (this.font.startsWith("700 34px") ? 1.3 : 1) }; }
});
/** @param {string} body @param {string} [title] @param {string} [at] */
const notice = (body, title = "Copyright notice", at = "2026-12-02T14:00:00Z") => ({ id: "notice", kind: "copyright", title, body, link: "/help/copyright/", at, read: false });
/** @param {string} s */
const characters = (s) => s.replace(/\s/gu, "");

test("pages preserve the entire long notice, overwide URL/ID and Unicode tokens", () => {
  const m = notice(`Removed after a copyright notice from Claimant.\nNotice ID: ${"W0123456789".repeat(30)} https://example.com/${"longpath".repeat(80)} ${"🎵".repeat(60)} Submit a counter-notice at the final instruction.`);
  const first = messagePageCard(m, 0, measuredContext());
  assert.ok(first.pageCount > 3);
  const lines = [];
  for (let page = 0; page < first.pageCount; page++) {
    const g = measuredContext(), card = messagePageCard(m, page, g);
    assert.equal(g.font, "400 26px system-ui, sans-serif");
    assert.equal(card.page, page);
    assert.equal(card.body, m.body, "full body retained for existing read-only probes");
    assert.ok(card.foot.endsWith(`Page ${page + 1} of ${first.pageCount}`));
    for (const line of card.bodyLines) assert.ok(g.measureText(line).width <= 410, line);
    lines.push(...card.bodyLines);
  }
  assert.equal(characters(lines.join("")), characters(m.body));
  assert.ok(lines.at(-1).endsWith("instruction."));
});

test("capacity uses title/footer/width; exact boundaries, empty body and clamping", () => {
  const exact = notice("a".repeat(41 * 5)); // one title line, five body lines
  assert.equal(messagePageCard(exact, 0, measuredContext()).pageCount, 1);
  const overflow = notice(exact.body + "b");
  const first = messagePageCard(overflow, -100, measuredContext());
  assert.equal(first.page, 0);
  assert.equal(first.bodyLines.length, 5);
  assert.equal(first.pageCount, 2);
  const last = messagePageCard(overflow, 999, measuredContext());
  assert.equal(last.page, 1);
  assert.deepEqual(last.bodyLines, ["b"]);
  assert.equal(messagePageCard(overflow, NaN, measuredContext()).page, 0);
  assert.equal(messagePageCard(overflow, 1.9, measuredContext()).page, 1);
  const twoLineTitle = messagePageCard({ ...exact, title: "A long copyright notification title" }, 0, measuredContext());
  assert.equal(twoLineTitle.bodyLines.length, 4);
  const dateless = notice("a".repeat(41 * 6), "Notice", "");
  assert.equal(messagePageCard(dateless, 0, measuredContext()).pageCount, 1);
  assert.equal(messagePageCard({ ...dateless, body: dateless.body + "b" }, 0, measuredContext()).bodyLines.length, 5, "multipage dateless notice reserves its count footer");
  assert.deepEqual(messagePageCard(notice(""), 99, measuredContext()).bodyLines, []);
});

test("short message keeps existing lines/date/controls; pager has only valid neighbours", () => {
  const m = notice("Welcome to AeroBeat. Enjoy your workout!");
  const card = messagePageCard(m, 0, measuredContext());
  assert.equal(card.pageCount, 1);
  assert.equal(card.foot, "Dec 2");
  assert.deepEqual(card.bodyLines, wrapText(measuredContext(), m.body, 410, 5));
  assert.deepEqual(messagePlace(m, card), messagePlace(m));
  const long = notice("x".repeat(41 * 12));
  /** @param {number} page */
  const actions = (page) => messagePlace(long, messagePageCard(long, page, measuredContext())).items;
  assert.deepEqual(actions(0).map((it) => it.action), ["inbox", "link", "message-page"]);
  assert.deepEqual(actions(1).slice(2).map((it) => [it.title, it.page]), [["Previous", 0], ["Next", 2]]);
  assert.deepEqual(actions(99).slice(2).map((it) => [it.title, it.page]), [["Previous", 1]]);
  assert.deepEqual(messagePlace({ ...m, link: null }, card).items.map((it) => it.action), ["inbox"]);
  assert.deepEqual(wrapMessageBody(measuredContext(), " one\n two   three ", 410), ["one two three"]);
});

test("painter draws each measured page line unchanged in the same body font", () => {
  const original = globalThis.document;
  /** @type {{text: string, font: string, x: number, y: number}[]} */
  const painted = [];
  const g = { ...measuredContext(), scale() {}, beginPath() {}, roundRect() {}, fill() {}, stroke() {}, fillRect() {},
    /** @param {string} text @param {number} x @param {number} y */
    fillText(text, x, y) { painted.push({ text, font: this.font, x, y }); } };
  globalThis.document = /** @type {Document} */ (/** @type {unknown} */ ({ createElement: () => ({ getContext: () => g }) }));
  try {
    const short = notice("Welcome to AeroBeat. Enjoy your workout!");
    cardCanvas(messageCard(short), 470, 330);
    const legacyShort = [...painted];
    painted.length = 0;
    cardCanvas(messagePageCard(short), 470, 330);
    assert.deepEqual(painted, legacyShort, "short message text, fonts and positions are unchanged");
    const m = notice("W".repeat(250), "A long copyright notification title");
    const first = messagePageCard(m);
    for (let page = 0; page < first.pageCount; page++) {
      painted.length = 0;
      const card = messagePageCard(m, page);
      cardCanvas(card, 470, 330);
      const body = painted.filter((p) => p.font === "400 26px system-ui, sans-serif");
      assert.deepEqual(body.map((p) => p.text), card.bodyLines);
      assert.ok(body.every((p) => p.y < 330 - 46));
      assert.equal(painted.at(-1).text, card.foot);
    }
  } finally {
    if (original === undefined) delete globalThis.document; else globalThis.document = original;
  }
});
