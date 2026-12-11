// TEMPORARY focused probe for the createCreateScreen / createRecordingsScreen / createAgeNoticeScreen adoption. Delete after use.
// BROWSER_WS=<existing-host> node design/menu-layouts/tools/create-rec-adopt-probe.mjs [actual-built-home-v2-url]
// INK_DIAGNOSTIC JSON lines observe real fillText/measureText/CTM, not a substitute renderer or an audit exemption.
// Redirect stdout to the caller's OUT log. No screenshots added (this probe has no existing capture convention).
import { serve, pw, GPU_ARGS } from '../../components/serve.mjs';

// Optional existing built-host URL; otherwise retain this probe's original local static host.
const arg = process.argv.slice(2).find(a => !a.startsWith('--'));
const local = arg ? null : await serve(), server = local?.server;
const url = arg ?? local.url.replace('/components/', '/menu-layouts/') + '?review=home-v2&screen=home-v2';
const browser = process.env.BROWSER_WS ? await pw.chromium.connect(process.env.BROWSER_WS) : await pw.chromium.launch({ args: GPU_ARGS });
let failed = 0, passed = 0;
const ok = (c, m) => { if (c) passed++; else failed++; console.log(`  ${c ? 'ok  ' : 'FAIL'} ${m}`); };
try {
  for (const [where, viewport] of [['flat', { width: 1600, height: 1000 }], ['phone', { width: 390, height: 844 }]]) {
    console.log(`== ${where}`);
    const page = await (await browser.newContext({ viewport })).newPage();
    page.on('pageerror', e => ok(false, `[${where}] pageerror ${e.message}`));
    await page.addInitScript(() => {
      window.__mlDrawnText = new WeakMap();
      window.__mlActualTextInk = new WeakMap();
      const fill = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function (text, ...a) {
        const r = window.__mlDrawnText.get(this.canvas) ?? []; r.push(String(text)); window.__mlDrawnText.set(this.canvas, r);
        const rows = window.__mlActualTextInk.get(this.canvas) ?? [];
        try {
          const [x, y, maxWidth] = a, m = this.measureText(String(text)), t = this.getTransform();
          const metrics = Object.fromEntries(['width', 'actualBoundingBoxLeft', 'actualBoundingBoxRight', 'actualBoundingBoxAscent',
            'actualBoundingBoxDescent', 'fontBoundingBoxAscent', 'fontBoundingBoxDescent'].map(k => [k, Number.isFinite(m[k]) ? m[k] : null]));
          const measured = [metrics.actualBoundingBoxLeft, metrics.actualBoundingBoxRight, metrics.actualBoundingBoxAscent, metrics.actualBoundingBoxDescent].every(v => v !== null);
          const localCorners = measured ? [[x - m.actualBoundingBoxLeft, y - m.actualBoundingBoxAscent], [x + m.actualBoundingBoxRight, y - m.actualBoundingBoxAscent],
            [x + m.actualBoundingBoxRight, y + m.actualBoundingBoxDescent], [x - m.actualBoundingBoxLeft, y + m.actualBoundingBoxDescent]] : null;
          const corners = localCorners?.map(([x, y]) => ({ x: t.a * x + t.c * y + t.e, y: t.b * x + t.d * y + t.f }));
          const bounds = corners && { left: Math.min(...corners.map(p => p.x)), right: Math.max(...corners.map(p => p.x)),
            top: Math.min(...corners.map(p => p.y)), bottom: Math.max(...corners.map(p => p.y)) };
          const maxWidthCompression = Number.isFinite(maxWidth) && m.width > maxWidth;
          rows.push({ text: String(text), x, y, maxWidth: maxWidth ?? null, metrics, font: this.font, baseline: this.textBaseline, align: this.textAlign,
            direction: this.direction, fill: String(this.fillStyle), globalAlpha: this.globalAlpha, fontReady: document.fonts.check(this.font, String(text)),
            transform: { a: t.a, b: t.b, c: t.c, d: t.d, e: t.e, f: t.f }, canvas: { width: this.canvas.width, height: this.canvas.height },
            localCorners, corners, bounds, measured, maxWidthCompression, axisAligned: Math.abs(t.b) < 1e-8 && Math.abs(t.c) < 1e-8,
            boundsInsideCanvas: measured && !maxWidthCompression ? corners.every(p => p.x >= 0 && p.x <= this.canvas.width && p.y >= 0 && p.y <= this.canvas.height) : null });
        } catch (error) { rows.push({ text: String(text), observationError: String(error) }); }
        window.__mlActualTextInk.set(this.canvas, rows);
        return fill.call(this, text, ...a); // Original renderer, original arguments; observation only.
      };
    });
    await page.goto(url, { waitUntil: 'load' }); await page.waitForFunction(() => window.__mlReady === true, null, { timeout: 90000 });
    const settle = async () => { await page.waitForTimeout(250); await page.waitForFunction(() => window.__ml.settled(), null, { timeout: 8000 }).catch(() => {}); await page.waitForTimeout(250); };
    const live = () => page.evaluate(() => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden).map(i => i.key).filter(Boolean));
    const part = n => page.evaluate(n => { const it = [...window.__ml.kit.items].find(i => i.key === n && i.alive && !i.removing && !i.hidden);
      return it ? { id: it.id, x: it.x, y: it.y, w: it.w, h: it.h, disabled: Boolean(it.disabled), text: [...new Set(window.__mlDrawnText.get(it.canvas) ?? [])] } : null; }, n);
    const first = prefix => page.evaluate(p => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && (i.key ?? '').startsWith(p)).sort((a, b) => a.y - b.y || a.x - b.x)[0]?.key ?? null, prefix);
    const diagnoseInk = async label => {
      const facts = await page.evaluate(label => {
        const ml = window.__ml, active = [...ml.kit.items].filter(i => i.alive && !i.removing);
        const wanted = key => /^create-.*-heading(?:-copy)?$/.test(key ?? '') || /^rec-(heading|used|detail|feedback|time|views|score|hint)(?:-copy)?$/.test(key ?? '');
        const overflow = window.__mlOverflow ?? [];
        const rect = i => ({ x: i.x - i.w / 2, y: i.y - i.h / 2, w: i.w, h: i.h });
        const parts = active.filter(i => wanted(i.key)).map(i => {
          const [pw, ph] = i.plateSize ?? [i.w, i.h], canvas = { width: i.canvas.width, height: i.canvas.height };
          // Current native makeCanvas default is exactly 2 backing pixels per design unit, with ceil dimensions.
          // Do not silently rescale measurements if the producer changes that contract.
          const nativeScaleKnown = canvas.width === Math.max(2, Math.ceil(pw * 2)) && canvas.height === Math.max(2, Math.ceil(ph * 2));
          const viewports = (Array.isArray(i.scrollViewports) ? i.scrollViewports : i.scrollViewports ? [i.scrollViewports] : []).map(v => ({ x: v.x, y: v.y, w: v.w, h: v.h }));
          const clipCanvasRects = nativeScaleKnown ? viewports.map(v => ({ x: (v.x - (i.x - pw / 2)) * 2, y: (v.y - (i.y - ph / 2)) * 2, w: v.w * 2, h: v.h * 2 })) : null;
          const rows = (window.__mlActualTextInk.get(i.canvas) ?? []).map(row => {
            const matches = overflow.filter(o => o.part === i.key && (o.text === row.text || (o.cut && row.text.endsWith('…'))));
            const supported = row.measured && row.fontReady && !row.maxWidthCompression && row.axisAligned && nativeScaleKnown;
            const currentlyVisible = !i.hidden && i.root.enabled && i.show >= .99;
            const insideClip = row.corners && clipCanvasRects ? clipCanvasRects.every(v => row.corners.every(p => p.x >= v.x && p.x <= v.x + v.w && p.y >= v.y && p.y <= v.y + v.h)) : null;
            const designInkCorners = nativeScaleKnown && row.corners ? row.corners.map(p => ({ x: i.x - pw / 2 + p.x / 2, y: i.y - ph / 2 + p.y / 2 })) : null;
            const interpretation = !supported ? 'unknown: missing metrics/font readiness, non-native scale, maxWidth compression or rotated/sheared text'
              : !currentlyVisible ? 'not currently visible: recorded bounds only, no displayed-clipping verdict'
              : !row.boundsInsideCanvas ? 'actual ink bounds exceed canvas: clipping candidate'
              : insideClip === false ? 'actual ink bounds exceed current clip viewport: inspect scroll/visibility'
              : matches.some(o => o.cut) ? 'native overflow reports truncation: not a vertical-heuristic-only case'
              : matches.length ? 'ink bounds fit canvas and viewport despite heuristic flag: false-positive candidate'
              : 'ink bounds fit canvas and viewport; no matched heuristic flag';
            return { ...row, designInkCorners, insideClip, matchedOverflow: matches, interpretation };
          });
          return { key: i.key, id: i.id, hidden: Boolean(i.hidden), rootEnabled: i.root.enabled, show: i.show, disabled: Boolean(i.disabled),
            designRect: rect(i), plateSize: [pw, ph], canvas, nativeScaleKnown, viewports, clipCanvasRects,
            rootEuler: i.root.getEulerAngles ? { x: i.root.getEulerAngles().x, y: i.root.getEulerAngles().y, z: i.root.getEulerAngles().z } : null,
            overflow: overflow.filter(o => o.part === i.key), rows };
        });
        return { label, screen: window.__screen, nav: ml.nav.current, profile: ml.kit.metrics.id,
          createTab: ml.createV2State.tab, recordingsTab: ml.recordingsV2State.tab, fontsStatus: document.fonts.status,
          overflow, parts, gaps: ['Bounds are real measureText glyph envelopes, not raster-pixel proof or a replacement renderer.',
            'Rotated/sheared envelopes and maxWidth-compressed draws remain unknown; do not treat axis-aligned rectangles as actual glyph clipping.',
            'Viewport comparison is native design/canvas space only; no screen/VR projection or rotated-world-plane acceptance claimed.',
            'Arbitrary additional canvas clip paths, texture filtering and device screenshot pixels are not measured here.'] };
      }, label);
      console.log(`INK_DIAGNOSTIC ${JSON.stringify({ where, ...facts })}`);
    };
    const click = async n => {
      await settle();
      const r = await page.evaluate(n => { const it = [...window.__ml.kit.items].find(i => i.key === n && i.alive && !i.removing && !i.hidden);
        const rect = it && window.__ml.menu.hands.targetsOnScreen()[it.id]; return rect && { x: (rect.left + rect.right) / 2, y: (rect.top + rect.bottom) / 2 }; }, n);
      ok(Boolean(r), `[${where}] ${n} is on screen for a native click`);
      if (r) { await page.mouse.click(r.x, r.y); await page.mouse.move(-10, -10); }
      await settle();
      await diagnoseInk(`after native click ${n}`);
    };
    const reveal = async (name, pair) => {
      for (let n = 0; n < 8; n++) {
        const shown = await page.evaluate(n => { const i = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === n); const v = i?.scrollViewports?.[0];
          return Boolean(i && !i.hidden && (!v || (i.y - i.h / 2 >= v.y - .01 && i.y + i.h / 2 <= v.y + v.h + .01))); }, name);
        if (shown) return true;
        await click(`${pair}-down`);
      }
      return false;
    };
    const st = () => page.evaluate(() => structuredClone({ ...window.__ml.createV2State, playlists: undefined, strikes: undefined }));
    const go = js => page.evaluate(js => { Object.assign(window.__ml.state, { account: 'premium', input: 'webcam', calibrated: true }); (0, eval)(js); }, js);
    const overlap = (a, b) => a && b && Math.abs(a.y - b.y) < (a.h + b.h) / 2 && Math.abs(a.x - b.x) < (a.w + b.w) / 2;

    // ---- CREATE · New playlist (kit body) ----
    await go(`window.__ml.resetCreateV2(); window.__ml.createV2State.tab = 'new'; window.__ml.homeV2State.panel = 'create'; window.__ml.nav.go('home-v2-create', {});`); await settle();
    await diagnoseInk('Create New initial fixture');
    const keys = await live();
    const panels = where === 'phone' ? ['create-songs-panel'] : ['create-catalog-panel', 'create-songs-panel', 'create-playlist-panel'];
    ok(panels.every(k => keys.includes(k)) && !keys.includes('create-catalog-filters') && !keys.includes('create-draft'), `[${where}] Create New mounts the kit body (${panels.join(', ')}), no local panels`);
    const strip = await part('create-strip'), kitPanel = await part(panels[0]);
    ok(strip && kitPanel && !overlap(strip, kitPanel) && kitPanel.y - kitPanel.h / 2 > strip.y + strip.h / 2, `[${where}] sub-page strip sits above the kit panels: strip ${JSON.stringify(strip && [strip.y, strip.h])} panel ${JSON.stringify(kitPanel && [kitPanel.y, kitPanel.h])}`);
    if (where === 'phone') {
      const sw = await part('create-tab-catalog'), tabsBg = await part('create-tabs-bg');
      ok(sw && tabsBg && !overlap(strip, tabsBg) && strip.y < tabsBg.y && !overlap(tabsBg, kitPanel), `[${where}] kit Catalog/Songs/Playlist switcher between the sub-page strip and the panel, no overlap: ${JSON.stringify([strip.y, tabsBg?.y, kitPanel.y])}`);
      await click('create-tab-catalog');
      ok((await live()).includes('create-catalog-panel'), `[${where}] kit switcher opens Catalog`);
    }
    // Provider filter
    await click('create-provider-beatsaver');
    ok((await st()).source === 'beatsaver', `[${where}] Provider BeatSaver selects source beatsaver`);
    if (where === 'phone') await click('create-tab-songs');
    const firstResult = await part(await first('create-result-'));
    ok(firstResult?.text.includes('BeatSaver') && firstResult.text.some(t => /^Mapped by \S+/.test(t)), `[${where}] BeatSaver results show provider + mapper: ${JSON.stringify(firstResult?.text)}`);
    await click(await first('create-add-'));
    let s = await st();
    ok(s.draft.songs.length === 1 && s.draft.songs[0].source === 'beatsaver', `[${where}] Add puts the map in the draft`);
    const addLabel = await part(await first('create-add-'));
    ok(addLabel?.text.includes('Remove'), `[${where}] added song's action reads Remove: ${addLabel?.text}`);
    if (where === 'phone') await click('create-tab-catalog');
    await click('create-provider-aerobeat');
    if (where === 'phone') await click('create-tab-songs');
    await click(await first('create-add-'));
    s = await st();
    ok(s.draft.songs.length === 2 && s.draft.songs.some(t => t.source === 'aerobeat'), `[${where}] mixed draft (AeroBeat + BeatSaver)`);
    if (where === 'phone') await click('create-tab-playlist');
    const before = s.draft.songs.map(t => t.id), down = await page.evaluate(() => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && (i.key ?? '').startsWith('create-song-down-')).sort((a, b) => a.y - b.y)[0]?.key);
    ok(await reveal(down, 'create-playlist'), `[${where}] the first draft song's controls scroll into view`);
    await click(down);
    s = await st();
    ok(JSON.stringify(s.draft.songs.map(t => t.id)) === JSON.stringify([...before].reverse()), `[${where}] draft move down reorders`);
    const name = await part('create-playlist-rename');
    ok(name?.text.includes('Rename'), `[${where}] Rename present: ${name?.text}`);
    await click('create-playlist-rename');
    await page.keyboard.press('Control+A'); await page.keyboard.insertText('Probe Mix'); await page.keyboard.press('Enter'); await settle();
    await diagnoseInk('Create native rename completed');
    ok((await st()).draft.name === 'Probe Mix', `[${where}] Rename through the kit text entry sets the draft name: ${(await st()).draft.name}`);
    await click('create-playlist-save');
    s = await page.evaluate(() => ({ tab: window.__ml.createV2State.tab, first: window.__ml.createV2State.playlists[0] }));
    ok(s.tab === 'playlists' && s.first.name === 'Probe Mix' && s.first.songs.length === 2, `[${where}] Save lands in My playlists with the new playlist`);
    // Add-to mode from My playlists
    if (where === 'phone') await click('create-tab-preview');
    await click('create-add-songs');
    const add = await part('create-playlist-save'), cancel = await part('create-playlist-rename');
    ok((await st()).tab === 'new' && (await st()).target && (await part('create-playlist-panel') || where === 'phone'), `[${where}] Add songs opens the kit builder in Add-to mode`);
    if (where !== 'phone') ok(add?.text.includes('Add') && cancel?.text.includes('Cancel'), `[${where}] Add-to footer: ${add?.text} / ${cancel?.text}`);
    // Upload / DMCA stay host-owned
    await click('create-tab-upload');
    ok((await live()).includes('create-upload-action'), `[${where}] Upload stays host-owned`);
    await click('create-tab-dmca');
    ok((await live()).some(k => k.startsWith('create-replace')), `[${where}] DMCA stays host-owned`);

    // ---- RECORDINGS (kit body) ----
    await go(`window.__ml.resetRecordingsV2(); window.__ml.recordingsV2State.tab = 'library'; window.__ml.homeV2State.panel = 'recordings'; window.__ml.nav.go('home-v2-recordings', {});`); await settle();
    await diagnoseInk('Recordings Saved initial fixture');
    const rk = await live();
    ok(rk.includes('rec-strip') && rk.includes('rec-tab-library') && rk.includes('rec-tab-playback'), `[${where}] Saved/Playback strip from the kit`);
    ok(where === 'phone' ? rk.includes('rec-summary') : ['rec-slots', 'rec-summary', 'rec-manage'].every(k => rk.includes(k)), `[${where}] Saved panels`);
    if (where === 'phone') await click('rec-pane-slots');
    ok((await part('rec-slot-2'))?.text.join(' ').includes('Empty'), `[${where}] third slot reads Empty`);
    await click('rec-slot-1');
    ok(await page.evaluate(() => window.__ml.recordingsV2State.selected) === 1, `[${where}] selecting slot 1`);
    await click('rec-slot-0');
    if (where === 'phone') await click('rec-pane-manage');
    await click('rec-delete-0');
    const allText = await page.evaluate(() => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden).flatMap(i => window.__mlDrawnText.get(i.canvas) || []).join(' '));
    ok((await live()).includes('rec-delete-confirm-0') && allText.includes('Delete it?'), `[${where}] delete asks first`);
    await click('rec-keep-0');
    ok(await page.evaluate(() => window.__ml.recordingsV2State.slots[0]?.title === 'Harbour Sprint'), `[${where}] Keep it keeps`);
    await click('rec-tab-playback');
    ok(await page.evaluate(() => window.__ml.recordingsV2State.tab) === 'playback', `[${where}] Playback tab`);
    const frame = await part('rec-frame');
    ok(Boolean(frame), `[${where}] Watch frame present (${frame && [frame.w, frame.h]})`);
    ok(await reveal('rec-transport-1', 'rec-watch'), `[${where}] transport reachable in the Watch panel (scroll)`);
    await click('rec-transport-1');
    await page.waitForTimeout(700);
    await diagnoseInk('Recordings native playback advancing');
    const t = await page.evaluate(() => window.__ml.recordingsV2State.t);
    ok(t > 0 && (await part('rec-transport-1'))?.text.includes('Pause'), `[${where}] Play advances (t=${t}) and becomes Pause`);
    await click('rec-transport-1');
    await click('rec-transport-2');
    ok(await page.evaluate(() => window.__ml.recordingsV2State.t) >= 10, `[${where}] +10 s seeks`);
    if (where === 'phone') {
      await click('rec-pane-info'); // Observe Details/score/views ink on its actual native narrow pane too.
      await click('rec-pane-moments');
    }
    await click(await first('rec-moment-'));
    ok(await page.evaluate(() => window.__ml.recordingsV2State.t === 42), `[${where}] first moment jumps to 0:42`);
    await click('rec-tab-library');
    if (where === 'phone') await click('rec-pane-manage');
    await click('rec-delete-0'); await click('rec-delete-confirm-0');
    ok(await page.evaluate(() => window.__ml.recordingsV2State.slots[0] === null), `[${where}] confirmed delete empties slot 0`);

    // ---- AGE NOTICE (kit body) ----
    await page.evaluate(() => { Object.assign(window.__ml.state, { account: 'guest', input: 'webcam', calibrated: true }); window.__ml.nav.go('age', { result: 'under13', country: 'Japan', consentAge: 13 }); }); await settle();
    const head = await part('age-notice-headline'), det = await part('age-notice-detail');
    ok(head?.text.join(' ').includes("aren't ready in Japan yet") && det?.text.join(' ').includes('keep playing as a guest') && Boolean(await part('ob-panel')), `[${where}] kit Age Notice: ${head?.text} / ${det?.text}`);
    ok(Boolean(await part('ob-next')), `[${where}] Continue as guest is the bottom-nav Next`);
    await page.context().close();
  }
} finally { await browser.close().catch(() => {}); server?.close(); }
console.log(`${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
