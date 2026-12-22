// @ts-check
// Friends in the game: a renderer-independent controller. Plan:
// aerobeat-web-assembly/.plans/2026-12-01-friends-design.md (§5, §7, §10); placement follows the
// menu layouts mockups (design/menu-layouts/src/screens-account.js) and will be drawn with that
// glass kit once it is published. This module owns no drawing: it loads data through the
// aerobeat-web-api client (`api.friends`, `api.notify`), turns it into view models with the words
// the athlete sees, and performs actions. Screens render the view models.
//
// Rules carried into every view: friends by handle only; times only "today", "this week",
// "earlier"; no ranks or positions; teens see handle search and score sharing as locked (18+).

export const REACTIONS = Object.freeze([
  { id: "thumbs_up", emoji: "👍" }, { id: "hundred", emoji: "💯" }, { id: "high_five", emoji: "🙌" }, { id: "heart", emoji: "❤️" }, { id: "fire", emoji: "🔥" }
]);
export const SHARE_LABELS = Object.freeze({ workouts: "Workouts", streak: "Streak", week: "Weekly minutes", bests: "Playlist bests", score: "Athlete score" });
export const REPORT_REASONS = Object.freeze([{ id: "offensive_handle", label: "Offensive handle" }, { id: "harassment", label: "Harassment" }, { id: "cheating", label: "Cheating" }]);
export const SECTIONS = Object.freeze([["code", "Your code"], ["add", "Add friend"], ["requests", "Requests"], ["feed", "Feed"], ["week", "This week"], ["list", "Friend list"], ["referrals", "Referrals"], ["privacy", "Privacy"]]);
export const CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const fmt = (/** @type {number} */ n) => Math.round(n).toLocaleString("en-US");
const name = (/** @type {string | null | undefined} */ h) => (h ? h.split("#")[0] : "A friend");

/** Keypad pages: 6 keys per page over the 31-character code set. @param {number} page */
export function keypadPage(page) {
  const pages = Math.ceil(CODE_ALPHABET.length / 6);
  const p = ((page % pages) + pages) % pages;
  return { keys: [...CODE_ALPHABET.slice(p * 6, p * 6 + 6)], page: p, pages };
}
/** "K7QM2P" → "K7QM-2P". @param {string} code */
export const showCode = (code) => (code.length > 4 ? `${code.slice(0, 4)}-${code.slice(4)}` : code);

/** Age step: month/year steppers and the confirm sentence. @param {{month: number, year: number}} v @param {number} [now] */
export function ageView(v, now = Date.now()) {
  const thisYear = new Date(now).getUTCFullYear();
  const year = Math.min(thisYear, Math.max(thisYear - 100, v.year));
  const month = ((v.month - 1 + 12) % 12) + 1;
  return { title: "When were you born?", sub: "Month and year. We keep only whether you're 13–17 or an adult.", month, year, monthLabel: MONTHS[month - 1], confirm: `Born ${MONTHS[month - 1]} ${year}?` };
}
/** Result of the age step, in the athlete's words. @param {{band: string}} r */
export function ageResultView(r) {
  if (r.band === "under13") return { title: "AeroBeat accounts are for 13 and over", sub: "You can keep playing as a guest.", signedOut: true };
  return { title: "Thanks", sub: "Next, pick the name friends see.", signedOut: false };
}

/** Handle suggestions: never from the email or Google name. @param {() => number} [rand] */
export function handleSuggestions(rand = Math.random) {
  const a = ["sunny", "swift", "brave", "lucky", "zesty", "bold", "calm", "jolly", "rapid", "merry", "keen", "breezy"];
  const b = ["otter", "comet", "falcon", "panda", "tiger", "wave", "spark", "fox", "orbit", "maple", "river", "pixel"];
  const out = new Set(); while (out.size < 4) out.add(`${a[Math.floor(rand() * a.length)]}_${b[Math.floor(rand() * b.length)]}`);
  return [...out];
}

/** Home Friends half-card (group line, up to 2 news lines, "See all"). @param {Record<string, any>} me @param {Record<string, any>} news @param {Record<string, any>} list */
export function homeCardView(me, news, list) {
  if (!me) return { state: "guest", title: "Friends", lines: ["Sign in to add friends"], action: "sign-in" };
  if (me.ageRequired) return { state: "age", title: "Friends", lines: ["Finish setting up your account"], action: "age" };
  if (!me.friends?.enabled) return { state: "off", title: "Friends", lines: ["Friends is off", "Turn it on in Privacy"], action: "privacy" };
  if (!list?.friends?.length) return { state: "none", title: "Friends", lines: ["Invite a friend to move together.", `Your code ${me.friends.code ?? ""}`], action: "invite" };
  const lines = [];
  const group = news?.lines?.find((/** @type {Record<string, any>} */ l) => l.kind === "group_week");
  lines.push(group ? `You and your friends moved ${fmt(group.minutes)} minutes this week` : "Your friends this week");
  for (const l of (news?.lines ?? []).filter((/** @type {Record<string, any>} */ l) => l.kind !== "group_week").slice(0, 2)) lines.push(newsLine(l));
  return { state: "some", title: "Friends", lines, action: "friends", seeAll: "See all" };
}

/** One news line in words. @param {Record<string, any>} l */
export function newsLine(l) {
  const pl = l.title ?? "a playlist";
  if (l.kind === "friend_beat_your_best") return `${name(l.handle)} beat your best on ${pl}`;
  if (l.kind === "you_beat_friend_best") return `You beat ${name(l.handle)}'s best on ${pl}`;
  if (l.kind === "friend_streak") return `${name(l.handle)} is on a ${l.days}-day streak`;
  if (l.kind === "group_week") return `You and your friends moved ${fmt(l.minutes)} minutes this week`;
  return "";
}

/** Playlist detail, Your progress: friends' bests (3, "+N more"), most recent first, no ranks. @param {Record<string, any>} p */
export function playlistFriendsView(p) {
  if (!p) return null;
  const rows = p.friends.slice(0, 3).map((/** @type {Record<string, any>} */ f) => `${name(f.handle)} ${fmt(f.points)} · ${f.when}`);
  return { title: "Friends", rows, more: p.friends.length > 3 ? `+${p.friends.length - 3} more` : null, mine: p.mine ? `Your best ${fmt(p.mine.points)} · ${p.mine.when}` : null };
}

/** Results friend line after a finished playlist. @param {Record<string, any>} p @param {number} points */
export function resultsFriendLine(p, points) {
  if (!p?.friends?.length) return null;
  const beaten = p.friends.filter((/** @type {Record<string, any>} */ f) => f.points < points).sort((/** @type {Record<string, any>} */ a, /** @type {Record<string, any>} */ b) => b.points - a.points)[0];
  if (beaten) return `You beat ${name(beaten.handle)}'s best on this playlist`;
  const next = [...p.friends].sort((/** @type {Record<string, any>} */ a, /** @type {Record<string, any>} */ b) => a.points - b.points)[0];
  return `${name(next.handle)}'s best: ${fmt(next.points)}`;
}

/** Feed items with reaction rows (counts, mine) and own items with who reacted. @param {Record<string, any>} feed */
export function feedView(feed) {
  return (feed?.items ?? []).map((/** @type {Record<string, any>} */ i) => ({
    key: `${i.athleteId}/${i.id}`, owner: i.athleteId, workoutId: i.id, self: Boolean(i.self),
    who: i.self ? "You" : name(i.handle), profileIconId: i.profileIconId,
    what: `${i.playlist ? "a playlist" : "a song"} · ${fmt(i.minutes)} min · ${fmt(i.points)} points`,
    when: i.when,
    reactions: i.self ? null : REACTIONS.map((r) => ({ ...r, count: i.counts?.[r.id] ?? 0, mine: i.mine === r.id })),
    reactedBy: i.self ? (i.reactions ?? []).map((/** @type {Record<string, any>} */ r) => `${REACTIONS.find((x) => x.id === r.emoji)?.emoji ?? ""} ${name(r.handle)}`) : null,
  }));
}

/** This week: you first, then friends by most recent play; minutes only. @param {Record<string, any>} view */
export function weekView(view) {
  const w = view?.week; if (!w) return null;
  return { total: `Together: ${fmt(w.total)} minutes`, rows: w.rows.map((/** @type {Record<string, any>} */ r) => ({ who: r.self ? "You" : name(r.handle), profileIconId: r.profileIconId, minutes: `${fmt(r.minutes)} min` })) };
}

/** Privacy view: share switches with teen locks. @param {Record<string, any>} me */
export function privacyView(me) {
  const teen = me?.ageBand === "teen";
  return {
    friendsOn: Boolean(me?.enabled),
    switches: Object.entries(SHARE_LABELS).map(([id, label]) => ({ id, label, on: Boolean(me?.share?.[id]), locked: teen && id === "score", lockLabel: teen && id === "score" ? "18+" : null })),
    search: { label: "Let adults find me by handle", on: Boolean(me?.searchable), locked: teen, lockLabel: teen ? "18+" : null },
  };
}

/**
 * The controller: loads data, keeps the current state, performs actions. `api` is the
 * aerobeat-web-api client (or anything with the same `friends` and `notify` methods).
 * @param {{api: any, onChange?: () => void}} o
 */
export function createFriendsController({ api, onChange = () => {} }) {
  const state = { section: "code", code: "", page: 0, me: /** @type {Record<string, any>} */ (null), list: /** @type {Record<string, any>} */ (null), view: /** @type {Record<string, any>} */ (null), feed: /** @type {Record<string, any>} */ (null), news: /** @type {Record<string, any>} */ (null), referrals: /** @type {Record<string, any>} */ (null), invite: /** @type {Record<string, any>} */ (null), note: "", privacySaving: false };
  const athlete = () => api.athlete ?? null;
  const ready = () => Boolean(athlete() && !athlete().ageRequired);
  const changed = () => onChange();
  /** @param {string} text */
  const note = (text) => { state.note = text; changed(); };
  const safe = async (/** @type {() => Promise<any>} */ fn, /** @type {string} */ fail) => { try { return await fn(); } catch (e) { note(`${fail} (${/** @type {Record<string, any>} */ (e)?.message ?? e})`); return null; } };

  const clearSocial = () => Object.assign(state, { list: null, view: null, feed: null, news: null, referrals: null, invite: null });
  let socialTurn = 0;
  /** @param {(name: string, send: () => Promise<any>) => Promise<any>} [queue] a background load's queue */
  async function loadSocial(queue = (_name, send) => send()) {
    const owner = athlete()?.athleteId, turn = ++socialTurn;
    const [list, view, feed, news, referrals] = await Promise.all(["list", "view", "feed", "news", "referrals"].map((name) => queue(name, () => api.friends[name]()).catch(() => null)));
    // A slower, older load (or one for another account) never replaces newer data.
    if (athlete()?.athleteId !== owner || turn !== socialTurn) return;
    Object.assign(state, { list, view, feed, news, referrals });
  }
  /** Privacy is not optimistic: only a successful server response changes the displayed choices.
   * @param {Record<string, any>} changes @param {string} failure
   */
  async function savePrivacy(changes, failure) {
    if (!ready() || !state.me || state.privacySaving) return null;
    state.privacySaving = true; state.note = ""; changed();
    try {
      const profile = await api.friends.update(changes);
      if (!profile || typeof profile.enabled !== "boolean" || !profile.share) throw new Error("No saved profile returned");
      state.me = profile;
      if (!profile.enabled) clearSocial();
      return profile;
    } catch (e) { note(`${failure} (${/** @type {Record<string, any>} */ (e)?.message ?? e})`); return null; }
    finally { state.privacySaving = false; changed(); }
  }

  return {
    state,
    /** Refresh everything Friends shows. @param {(name: string, send: () => Promise<any>) => Promise<any>} [queue] */
    async refresh(queue) {
      if (!ready()) { Object.assign(state, { me: null, list: null, view: null, feed: null, news: null }); changed(); return; }
      state.me = await safe(() => api.friends.me(), "Could not load Friends");
      if (state.me && state.note.startsWith("Could not load Friends")) state.note = "";
      if (state.me?.enabled) await loadSocial(queue);
      else clearSocial();
      changed();
    },
    homeCard: () => homeCardView(athlete() ? { ageRequired: athlete().ageRequired, friends: state.me ?? athlete().friends } : null, state.news, state.list),
    /** @param {string} playlistId */
    playlist: async (playlistId) => (ready() && state.me?.enabled ? playlistFriendsView(await api.friends.playlist(playlistId).catch(() => null)) : null),
    /** @param {string} playlistId @param {number} points */
    resultsLine: async (playlistId, points) => (ready() && state.me?.enabled ? resultsFriendLine(await api.friends.playlist(playlistId).catch(() => null), points) : null),

    // First sign-in
    /** @param {number} month @param {number} year */
    async setAge(month, year) { const r = await safe(() => api.friends.setAge(month, year), "Could not save your age"); return r ? ageResultView(r) : null; },
    /** @param {string} handle */
    async setHandle(handle) {
      try { state.me = await api.friends.update({ handle }); changed(); return { ok: true, handle: state.me.handle }; }
      catch (e) { return { ok: false, error: /** @type {Record<string, any>} */ (e)?.message ?? "That handle isn't allowed" }; }
    },

    // Friends tab
    /** @param {string} id */
    section(id) { if (SECTIONS.some(([s]) => s === id)) { state.section = id; changed(); } },
    /** @param {string} ch */
    key(ch) { if (state.code.length < 6 && CODE_ALPHABET.includes(ch)) { state.code += ch; changed(); } },
    backspace() { state.code = state.code.slice(0, -1); changed(); },
    nextKeys() { state.page = keypadPage(state.page + 1).page; changed(); },
    keypad: () => ({ ...keypadPage(state.page), entered: showCode(state.code), full: state.code.length === 6 }),
    async sendCode() {
      if (state.code.length !== 6) return;
      const r = await safe(() => api.friends.request({ code: state.code }), "Could not send the request");
      if (r) { state.code = ""; note(r.friends ? "You're now friends" : "Request sent"); await this.refresh(); }
    },
    /** @param {string} handle e.g. "sam#4821" */
    async sendHandle(handle) { const r = await safe(() => api.friends.request({ handle }), "Could not send the request"); if (r) { note("Request sent"); await this.refresh(); } },
    async invite() { state.invite = await safe(() => api.friends.invite(), "Could not make an invite"); changed(); return state.invite; },
    async newCode() { const r = await safe(() => api.friends.rotateCode(), "Could not make a new code"); if (r) { note("New code ready. The old one no longer works."); await this.refresh(); } },
    /** @param {string} id */
    async accept(id) { if (await safe(() => api.friends.accept(id), "Could not accept")) await this.refresh(); },
    /** @param {string} id */
    async decline(id) { if (await safe(() => api.friends.decline(id), "Could not decline")) await this.refresh(); },
    /** @param {string} id */
    async remove(id) { if (await safe(() => api.friends.remove(id), "Could not remove")) await this.refresh(); },
    /** @param {string} id */
    async block(id) { if (await safe(() => api.friends.block(id, true), "Could not block")) { note("Blocked. They won't be told."); await this.refresh(); } },
    /** @param {string} id @param {string} reason */
    async report(id, reason) { if (await safe(() => api.friends.report(id, reason), "Could not send the report")) note("Thanks. We'll look at it within 72 hours."); },
    /** @param {string} owner @param {string} workoutId @param {string} emoji */
    async react(owner, workoutId, emoji) {
      const item = state.feed?.items?.find((/** @type {Record<string, any>} */ i) => i.athleteId === owner && i.id === workoutId);
      const next = item?.mine === emoji ? null : emoji;
      if (await safe(() => api.friends.react(owner, workoutId, next), "Could not react")) { state.feed = await api.friends.feed().catch(() => state.feed); changed(); }
    },

    // Views for the screens
    requests: () => (state.list?.incoming ?? []).map((/** @type {Record<string, any>} */ r) => ({ id: r.athleteId, text: `${name(r.handle)} wants to be friends`, handle: r.handle, profileIconId: r.profileIconId })),
    friends: () => (state.list?.friends ?? []).map((/** @type {Record<string, any>} */ f) => ({ id: f.athleteId, handle: f.handle, who: name(f.handle), profileIconId: f.profileIconId })),
    feed: () => feedView(state.feed),
    week: () => weekView(state.view),
    referral: () => (state.referrals?.freeMonths ? { title: "You have a free month waiting", sub: "A friend you invited subscribed. Invite more: each friend who joins gets their first month free." } : { title: "Invite friends", sub: "Each friend who joins gets their first month free. When they've paid for a month, you get one too." }),
    privacy: () => privacyView(state.me),

    // Privacy and notifications
    /** @param {boolean} on */
    async setFriendsOn(on) { const r = await savePrivacy({ enabled: on }, "Could not change Friends"); if (r?.enabled) { await loadSocial(); changed(); } return r; },
    /** @param {string} id @param {boolean} on */
    async setShare(id, on) {
      if (!state.me || state.privacySaving) return null;
      if ((id === "search" || id === "score") && state.me.ageBand === "teen") { note("Athlete score sharing and handle search are locked until 18."); return null; }
      return savePrivacy(id === "search" ? { searchable: on } : { share: { [id]: on } }, "Could not change sharing");
    },
    async deleteAll() { if (await safe(() => api.friends.deleteAll(), "Could not delete")) { note("Your Friends data is deleted."); await this.refresh(); } },
    notify: {
      get: () => api.notify.get(),
      /** @param {string} event @param {boolean} on */
      setEmail: (event, on) => safe(() => api.notify.update({ email: { [event]: on } }), "Could not change email"),
      /** @param {string} phone @param {boolean} consent */
      smsStart: (phone, consent) => safe(() => api.notify.smsStart(phone, consent), "Could not send the code"),
      /** @param {string} code */
      smsConfirm: (code) => safe(() => api.notify.smsConfirm(code), "That code didn't work"),
      smsStop: () => safe(() => api.notify.smsStop(), "Could not turn texts off"),
    },
  };
}
