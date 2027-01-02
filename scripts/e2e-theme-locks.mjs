// Latest only. Never pass credentials via arguments or persist browser state.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createOwnedWorkoutFixtures } from './workout-account-fixture.mjs';
import { themeControls } from './theme-lock-controls.mjs';

const entry = 'https://www.aerobeat-workouts.com/review/latest-game/integration.html';
const profiles = { desktop: [1600, 1000], phone: [412, 915], vr: [1440, 720] };
const aero = 'frutiger-aero', aqua = 'frutiger-aqua';
const locks = [
  [aero, 'aero', 'Aero', 'Complete 5 workouts'],
  ['winter-holidays', 'winter-visitor', 'Winter Visitor', 'Do any workout Dec 18 – Dec 26'],
  ['new-years', 'midnight-mover', 'Midnight Mover', 'Do any workout Dec 28 – Jan 2'],
];
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;

// Report completed playlist activities for the released Daily, not an injected award or a gameplay claim.
async function earn(actor) {
  async function request(path, body) {
    const response = await fetch('https://api.aerobeat-workouts.com' + path, {
      method: body ? 'POST' : 'GET', redirect: 'error', signal: AbortSignal.timeout(35000),
      headers: { authorization: `Bearer ${actor.token}`, 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (response.status !== (body ? 201 : 200)) console.error('Stopping on HTTP', response.status, path.split('?')[0]);
    assert.equal(response.status, body ? 201 : 200);
    return response.json();
  }
  const collection = () => request('/v1/me/achievements');
  const before = await collection();
  assert.equal(before.completedWorkouts, 0);
  assert.equal(before.earnedThemeIds.length, 0);
  assert.equal(before.canEquipRewards, actor.kind === 'paid');
  const daily = await request('/v1/playlists/daily');
  assert(daily.id && daily.songs.length > 0);
  const day = new Intl.DateTimeFormat('sv-SE', { timeZone: zone });
  for (let i = 1; i <= 5; i++) {
    const result = await request('/v1/activity?tz=' + encodeURIComponent(zone), {
      kind: 'playlist_play', playlist: daily.id, completed: true, partial: false,
      context: 'workout', completionId: randomUUID(),
    });
    assert.equal(result.achievements.counted, true);
    const view = await collection();
    assert.equal(view.completedWorkouts, i);
    assert.equal(view.earnedThemeIds.includes(aero), i === 5);
    const first = view.achievements.find(a => a.id === 'first-steps');
    assert(first.earnedAt);
    // Do not assert a single calendar window if the run straddles local midnight.
    const firstDay = day.format(new Date(first.earnedAt));
    assert.equal(day.format(new Date()), firstDay);
    const date = firstDay.slice(5);
    assert.equal(view.earnedThemeIds.includes('winter-holidays'), date >= '12-18' && date <= '12-26');
    assert.equal(view.earnedThemeIds.includes('new-years'), date >= '12-28' || date <= '01-02');
    if (i === 5) return view.earnedThemeIds;
  }
}

// Same local library import and ordinary play hook as e2e-radio-local's regular run.
export async function playSilentWorkout(page, capture, theme) {
  const { unzipSync, zipSync } = await import('fflate');
  const { createSyntheticBeatSaverZip } = await import('../node_modules/@aerobeat/web-vendor-beatsaver/scripts/fixture-helpers.js');
  const entries = unzipSync(createSyntheticBeatSaverZip(2, { mutateDifficulty(chart) {
    chart._obstacles = [];
    chart._notes = Array.from({ length: 20 }, (_, i) => ({ _time: 12 + i * 2, _lineIndex: 1 + i % 2, _lineLayer: 1, _type: i % 2, _cutDirection: 8 }));
  } }));
  entries['Audio/Song.egg'] = execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo', '-t', '30', '-c:a', 'libvorbis', '-f', 'ogg', 'pipe:1']);
  entries['Cover.PNG'] = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
  await page.evaluate(async bytes => {
    const x = window.__integration;
    await x.game.importLocalZip(new Uint8Array(bytes));
    const song = x.game.libraryView.collections.find(c => c.songName === 'Synthetic Two');
    const library = { collectionId: song.collectionId, packageId: song.difficulties[0].packageId, title: song.songName };
    const map = { id: 'e2e-regular', name: library.title, songName: library.title, artist: '', mapper: '', cover: null, library };
    void x.startRun('play', { id: 'library', name: 'Library', owner: '', source: 'library', cover: null, maps: [map] }, [map], true);
  }, [...zipSync(entries)]);
  let clock = 2000;
  for (const frame of [1, 2]) {
    const sample = await page.waitForFunction(min => {
      const x = window.__integration, session = x.game.graph.gameplay.getSnapshot().session;
      return x.state.mode === 'game' && session.state === 'playing' && session.timelinePositionMs >= min &&
        { theme: x.registry.current().id, ms: session.timelinePositionMs };
    }, clock + 2000, { timeout: 120000 });
    const value = await sample.jsonValue();
    assert.equal(value.theme, theme);
    clock = value.ms;
    await capture(`${theme}-play-${frame}-${Math.round(clock)}ms`);
    console.log('PLAY', theme, clock, 'ms');
  }
}

export async function journey(browser, profile, out, actor = null, earned = null, target = locks[0]) {
  const [width, height] = profiles[profile], phone = profile === 'phone';
  const [id, achievement, name, requirement] = target;
  const state = `${profile}-${actor?.kind ?? 'guest'}-${earned ? 'earned' : 'locked'}-${id}`;
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: phone, isMobile: phone, deviceScaleFactor: 1, timezoneId: zone });
  let stopStatus;
  context.on('response', response => {
    if (stopStatus || ![429, 503].includes(response.status())) return;
    stopStatus = response.status();
    console.error('Stopping on HTTP', stopStatus);
    void context.close().catch(() => {});
  });
  try {
    const page = await context.newPage();
    let errors = 0;
    page.on('pageerror', error => {
      errors++;
      console.error('Page error', state, error.name, error.stack?.match(/(?:integration-[\w-]+\.js|<anonymous>):\d+:\d+/)?.[0]);
    });
    const { enter, openTheme, reveal, press, findPart, shot, labels } = await themeControls(page, profile);
    const capture = async suffix => {
      // The registry switches at the black midpoint of the scene fade.
      if (suffix.endsWith('applied')) await page.waitForTimeout(2200);
      assert.equal(errors, 0);
      await shot(resolve(out, `${state}-${suffix}.png`));
    };
    const current = () => page.evaluate(() => window.__integration.registry.current().id);
    async function start(reload = false) {
      const response = reload ? await page.reload() : await page.goto(entry);
      assert(response.ok() && page.url() === entry);
      await page.waitForFunction(() => window.__integration?.round5?.kit != null, null, { timeout: 90000 });
      await page.evaluate(() => window.__integration.authReady.then(() => undefined));
      if (actor) await page.evaluate(async token => { await window.__integration.setApiToken(token); }, actor.token);
      assert(await page.evaluate(expected => {
        const { auth } = window.__integration;
        return expected ? auth.signedIn && auth.athlete?.athleteId === expected.id && auth.tier === expected.kind : !auth.signedIn;
      }, actor && { id: actor.id, kind: actor.kind }));
      await enter();
      assert.equal(await page.evaluate(() => window.__integration.menu.app.xr.active), profile === 'vr');
    }
    await start();
    assert.equal(await current(), aqua);
    await openTheme();
    // At 1600×1000 the third card looks complete. Auto-reveal used to hide a disabled last strip.
    if (profile === 'desktop' && !actor) {
      if (id === aero) await press('theme-down');
      assert(await findPart(`theme-lock-${id}`));
    } else assert(await reveal(id));
    const badge = `theme-lock-${id}`, row = `theme-row-${id}`, notice = `theme-notice-${id}`;
    await capture('row');
    if (!earned) {
      const point = await findPart(badge);
      assert(point);
      if (profile === 'desktop') {
        await page.mouse.move(point.x, point.y, { steps: 8 });
        assert(await findPart('v2-tooltip', false));
        assert((await labels('v2-tooltip')).join(' ').includes(name));
        await capture('hover');
        await page.mouse.move(1, 1);
      }
      if (profile === 'desktop' && !actor && id === aero) await page.mouse.click(400, 640);
      else if (profile === 'desktop' && !actor && id === 'new-years') await page.mouse.click(786, 690);
      else await press(actor?.kind === 'paid' ? row : badge);
      assert(await findPart(notice, false));
      const copy = (await labels(notice)).join(' ');
      assert(copy.includes(name) && copy.includes(requirement));
      assert.equal(copy.includes('Sign in to earn'), !actor);
      if (actor && id === aero) assert(copy.includes('0 of 5'));
      assert.equal(await current(), aqua);
      await capture('notice');
      const key = `settings-achievements-${achievement}`;
      const pulse = page.waitForFunction(key => [...window.__integration.round5.kit.items].some(i =>
        i.key === key && i.alive && !i.removing && i.flash > 0), key, { timeout: 20000 });
      await Promise.all([pulse, press(notice + '-view')]);
      assert(await findPart(key, false));
      assert.equal(await page.evaluate(() => window.__integration.round5.route), 'achievements');
      assert((await labels(key)).includes(name));
      await capture('focused');
    } else {
      assert.equal(await findPart(badge, true, 1200), null);
      await press(row);
      if (!phone) await press('theme-switch');
      if (actor.kind === 'free') {
        assert(await findPart('premium-tip', false));
        assert((await labels('premium-tip')).join(' ').includes('Pro'));
        assert.equal(await current(), aqua);
        await capture('pro-notice');
      } else {
        await page.waitForFunction(id => window.__integration.registry.current().id === id, aero);
        await capture('applied');
        if (profile === 'vr') {
          await page.evaluate(() => window.__integration.menu.app.xr.session.end());
          await page.waitForFunction(() => !window.__integration.menu.app.xr.active);
        }
        await start(true);
        await page.waitForFunction(id => window.__integration.registry.current().id === id, aero);
        await openTheme();
        await capture('persisted');
      }
      for (const [season] of locks.slice(1)) {
        if (actor.kind === 'free') break; // The Pro prompt covers the list.
        assert(await reveal(season));
        assert.equal(Boolean(await findPart(`theme-lock-${season}`, true, 2000)), !earned.includes(season));
        await capture(season);
      }
      if (profile === 'vr' && actor.kind === 'paid') {
        if (!earned.includes('new-years')) {
          console.log('SKIP New Year’s playback: outside the local earning window');
        } else {
          await press('theme-row-new-years');
          await press('theme-switch');
          await page.waitForFunction(() => window.__integration.registry.current().id === 'new-years');
          await capture('new-years-applied');
          await playSilentWorkout(page, capture, 'new-years');
        }
      }
    }
    assert.equal(errors, 0);
    console.log('PASS', state);
  } finally { await context.close(); }
  assert.equal(stopStatus, undefined);
}

async function main() {
  const [mode, dir, ...extra] = process.argv.slice(2);
  if (!['--guest', '--run-owned'].includes(mode) || !dir || extra.length) {
    console.log('node scripts/e2e-theme-locks.mjs --guest|--run-owned OUTPUT_DIRECTORY (Latest after GO only)');
    return;
  }
  process.umask(0o077);
  await mkdir(dir, { recursive: true });
  const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--ignore-gpu-blocklist', '--enable-gpu', '--mute-audio'] });
  try {
    if (mode === '--guest') {
      for (const profile of Object.keys(profiles)) for (const target of locks) await journey(browser, profile, dir, null, null, target);
      return;
    }
    const fixture = await createOwnedWorkoutFixtures({ parentGo: true, kinds: ['free', 'paid'], vendorRoot: resolve(process.env.AEROBEAT_VENDOR_ROOT ?? '../aerobeat-vendor-aws') });
    try {
      for (const actor of fixture.actors) {
        for (const profile of Object.keys(profiles)) await journey(browser, profile, dir, actor);
        const earned = await earn(actor);
        for (const profile of Object.keys(profiles)) await journey(browser, profile, dir, actor, earned);
      }
    } finally {
      await fixture.cleanup();
      console.log('Owned accounts removed');
    }
  } finally { await browser.close(); }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) main().catch(error => {
  if (error.cleanup?.some(row => !row.deleted)) console.error('Owned cleanup incomplete; operator recovery required');
  console.error('Theme journey failed', error.stack?.match(/e2e-theme-locks\.mjs:\d+/)?.[0] ?? 'during setup or cleanup');
  process.exitCode = 1;
});
