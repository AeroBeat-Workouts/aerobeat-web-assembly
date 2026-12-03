// Actual reviewed API/domain/file stores with local synthetic identities only.
// Nothing starts at import time. No AWS, mail/SMS, real accounts or fabricated responses.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';

export const source = '/home/derrick/.dsh/projects/aerobeat/.wt-api-013-integration';
export const serverPin = 'a997b81bfae58008dc14af2236e96c229cd46475';
export async function startBirthdayApi(port = Number(process.env.AEROBEAT_BIRTHDAY_API_PORT || 8176)) {
  assert.equal(execFileSync('git', ['rev-parse', 'HEAD'], { cwd: source, encoding: 'utf8' }).trim(), serverPin, 'reviewed server pin');
  assert.ok(Number.isInteger(port) && port > 0 && port < 65536, 'explicit tunnel-compatible API port');
  const load = (file) => import(pathToFileURL(join(source, 'src', file)).href);
  const [{ createApi }, { createFriends }, { createFriendGraph }, { createFriendActivity }, { createMusic }, { createReferrals }, { createPlaylists }, stores] = await Promise.all([
    load('api/handler.js'), load('domain/friends.js'), load('domain/friend-graph.js'), load('domain/friend-activity.js'), load('domain/music.js'), load('domain/referrals.js'), load('domain/playlists.js'), load('local/settings-picks.js'),
  ]);
  const root = await mkdtemp(join(tmpdir(), 'aerobeat-birthday-browser-'));
  const identities = Object.fromEntries(['new', 'legacy', 'leap', 'today', 'other', 'child'].map((key) => [key, {
    subject: `birthday-local-${key}`, tier: 'free', verified: true, prefs: { captureOptOut: true },
  }]));
  const social = stores.createLocalSocialStore({ root });
  const activity = stores.createLocalActivityStore({ root });
  const ratings = stores.createLocalRatingStore({ root });
  const picks = stores.createLocalPickStore({ root });
  const friends = createFriends({ social, removeAccount: async (id) => {
    const key = Object.keys(identities).find((k) => identities[k].subject === id);
    if (key) delete identities[key];
  } });
  // Music view/rights only need social/picks; upload/generation services are deliberately absent.
  const music = createMusic({ social, picks, pipeline: {} });
  const settings = stores.createLocalSettingsStore({ root });
  const playlists = createPlaylists({ store: stores.createLocalPlaylistStore({ root }), settings });
  const referrals = createReferrals({ social, athletes: { get: async (id) => Object.values(identities).find((a) => a.subject === id) ?? null } });
  const api = createApi({ pipeline: {}, friends, graph: createFriendGraph({ social }),
    friendActivity: createFriendActivity({ social }), referrals, music, activity, ratings, playlists, settings,
    resolveIdentity: async (token) => identities[token] ?? null });
  const requests = [];
  const server = createServer(async (req, res) => {
    try {
      const chunks = []; for await (const c of req) chunks.push(c);
      const raw = Buffer.concat(chunks).toString('utf8');
      const url = new URL(req.url, 'http://localhost');
      const body = raw ? JSON.parse(raw) : undefined;
      const result = await api.handle({ method: req.method, path: url.pathname, query: Object.fromEntries(url.searchParams), headers: req.headers, body });
      requests.push({ method: req.method, path: url.pathname, token: req.headers.authorization?.replace(/^Bearer\s+/i, ''), body, status: result.status });
      res.writeHead(result.status, { 'content-type': 'application/json', ...result.headers });
      res.end(JSON.stringify(result.body));
    } catch (error) { res.writeHead(500, { 'content-type': 'application/json' }); res.end(JSON.stringify({ message: error.message })); }
  });
  const close = async () => {
    if (server.listening) { const closed = once(server, 'close'); server.close(); server.closeAllConnections(); await closed; }
    await rm(root, { recursive: true, force: true });
  };
  try {
    server.listen(port, '127.0.0.1'); await once(server, 'listening');
    const base = `http://127.0.0.1:${port}`;
    const call = async (method, path, token, body) => {
      const response = await fetch(base + path, { method, headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
      return { status: response.status, body: await response.json() };
    };
    // Every fixture write travels through the real HTTP API, not the store.
    const seed = async (token, date) => {
      assert.equal((await call('PUT', '/v1/me/age', token, date)).status, 200);
      assert.equal((await call('PUT', '/v1/friends/me', token, { handle: `local_${token}` })).status, 200);
      assert.equal((await call('PUT', '/v1/me/rights', token, { accepted: true })).status, 200);
    };
    await seed('legacy', { year: 1988, month: 1 });
    await seed('leap', { year: 1988, month: 2, day: 29 });
    return { base, call, seed, requests, close, serverPin };
  } catch (error) { await close(); throw error; }
}
