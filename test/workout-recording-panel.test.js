// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorkoutRecordingPanel, WORKOUT_RECORDING_COPY } from '../src/menu/workout-recording-panel.js';

function setup() {
  const live = new Map(), calls = [], drawn = [];
  let added = 0;
  const kit = {
    tokens: { palette: {}, soft: '#555' },
    draw: { T: (_g, value) => drawn.push(value), wrapLines: (_g, value) => [value] },
    add(definition) {
      added++;
      const part = { ...definition, set(next) { Object.assign(this, next); } };
      live.set(part.name, part); return part;
    },
    remove(part) { live.delete(part.name); }
  };
  const panel = createWorkoutRecordingPanel({ kit, onAction: (...args) => calls.push(args) });
  return { panel, live, calls, drawn, get added() { return added; }, draw() { live.get('recording-content').draw({},1120); } };
}

test('same Pro feature and visible three-slot replacement notice, no implicit camera start', () => {
  const s = setup(); s.panel.show({pro:true}); s.draw();
  assert.ok(s.drawn.includes(WORKOUT_RECORDING_COPY.slots));
  assert.ok(s.drawn.includes(WORKOUT_RECORDING_COPY.consent));
  assert.deepEqual(s.calls, []);
  assert.equal(s.live.get('recording-play').disabled, true);
  s.live.get('recording-enable').onSelect();
  assert.deepEqual(s.calls, [['enable-camera', {role:'front'}]]);
});

test('signed-out/downgraded can access retained workouts but cannot enable or play new recording', () => {
  const s = setup(); s.panel.show({pro:false,slots:[{id:'owned', label:'Previous workout'}]});
  assert.equal(s.live.get('recording-enable').disabled, true);
  s.live.get('recording-enable').onSelect(); assert.deepEqual(s.calls, []);
  s.live.get('recording-slot-0').onSelect();
  assert.deepEqual(s.calls, [['feedback','owned']]);
});

test('camera role is explicit, readiness gates play, polling preserves existing target identity', () => {
  const s = setup(); s.panel.show({pro:true,cameras:[{role:'front',status:'ready'}]});
  const play = s.live.get('recording-play'), added = s.added;
  s.panel.update({status:'Camera ready'});
  assert.equal(s.live.get('recording-play'), play);
  assert.equal(s.added, added);
  assert.equal(play.disabled, false); play.onSelect();
  s.live.get('recording-role').onSelect();
  assert.deepEqual(s.calls, [['play', undefined],['camera-role','side']]);
  s.panel.update({cameraArmed:true});
  assert.equal(s.live.get('recording-enable').disabled,true);
  s.live.get('recording-enable').onSelect();
  assert.equal(s.calls.length,2, 'arming again must not open and leak another camera stream');
});

test('recording and early-end feedback share panel without starting another recording', () => {
  const s = setup(); s.panel.show({state:'recording',pro:true});
  assert.equal(s.live.has('recording-enable'), false);
  s.live.get('recording-end').onSelect(); assert.equal(s.calls[0][0], 'end');
  s.panel.update({screen:'feedback',state:'processing',recordingId:'session1'});
  assert.equal(s.live.has('recording-end'), false);
  s.draw(); assert.ok(s.drawn.includes('You can leave and return while your workout is processed.'));
  assert.equal(s.live.get('recording-front').disabled,true);
  assert.equal(s.live.get('recording-delete').disabled,false);
});

test('feedback playback and deletion carry owned recording identifier; no metric invention', () => {
  const s = setup(); s.panel.show({screen:'feedback',state:'ready',recordingId:'r1',frontAvailable:true});
  s.draw(); assert.ok(s.drawn.includes('Not enough usable tracking for form tips.'));
  s.live.get('recording-front').onSelect(); s.live.get('recording-delete').onSelect();
  assert.deepEqual(s.calls, [['playback',{id:'r1',view:'front'}],['delete','r1']]);
});

test('same setup native pill defaults off, uses empty action cell, and toggles only with explicit eligible choice', () => {
  const s = setup(); s.panel.show({ pro: true });
  const button = s.live.get('recording-same-setup');
  assert.equal(button.label, 'Same setup: Off'); assert.equal(button.disabled, true);
  assert.equal(button.x, 390); assert.equal(button.y, 790);
  button.onSelect(); assert.deepEqual(s.calls, []);
  s.panel.update({ canCompareSetup: true }); button.onSelect();
  assert.deepEqual(s.calls, [['same-setup', undefined]]);
  s.panel.update({ sameSetup: true }); assert.equal(button.label, 'Same setup: On');
  s.draw(); assert.ok(s.drawn.includes('Same camera setup as previous workout.'));
  assert.ok(s.drawn.includes(WORKOUT_RECORDING_COPY.permission));
  for (const state of [{ busy: true }, { busy: false, pro: false }, { pro: true, canCompareSetup: false }]) {
    s.panel.update(state); assert.equal(button.disabled, true);
    button.onSelect(); assert.equal(s.calls.length, 1);
  }
});

test('preview keeps permission and consent before optional status and comparison detail', () => {
  const s = setup();
  s.panel.show({ pro: true, mediaVisible: true, status: 'Long status '.repeat(20),
    replacesLabel: 'Long replacement '.repeat(20), cameras: [{ role: 'front', status: 'ready' }, { role: 'side', status: 'ready' }] });
  s.draw();
  assert.ok(s.drawn.includes(WORKOUT_RECORDING_COPY.consent));
  assert.match(WORKOUT_RECORDING_COPY.consent, /60 minutes.*silent video.*privately/u);
  assert.ok(s.drawn.includes(WORKOUT_RECORDING_COPY.permission));
  assert.ok(s.drawn.indexOf(WORKOUT_RECORDING_COPY.permission) < s.drawn.indexOf('Same camera setup as previous workout.'));
});

test('armed camera-only screen prunes all navigation/play and stale callbacks, keeps preview room and local stop only', () => {
  const s = setup(); s.panel.show({ pro: true, cameras: [{ role: 'front', status: 'ready' }] });
  const stalePlay = s.live.get('recording-play').onSelect, staleBack = s.live.get('recording-back').onSelect;
  for (const role of ['front', 'side']) {
    s.panel.update({ cameraOnly: true, cameraArmed: true, cameraRole: role, state: 'recording', mediaVisible: true });
    assert.deepEqual([...s.live.keys()].sort(), ['recording-content', 'recording-stop-camera']);
    assert.equal(s.live.get('recording-content').w, 1480);
    s.draw(); assert.ok(s.drawn.includes(`${role === 'side' ? 'Side' : 'Front'} camera only`));
    stalePlay(); staleBack(); assert.deepEqual(s.calls, []);
  }
  const stop = s.live.get('recording-stop-camera');
  assert.equal(stop.label, 'End camera recording'); stop.onSelect();
  assert.deepEqual(s.calls, [['stop-camera', undefined]], 'never global end');
  s.panel.update({ state: 'uploading' });
  assert.equal(s.live.get('recording-stop-camera').disabled, true);
});

test('camera-only setup has no Play; returning to combined mode restores normal webcam controls', () => {
  const s = setup();
  s.panel.show({ pro: true, cameraOnly: true, cameras: [{ role: 'front', status: 'ready' }] });
  assert.equal(s.live.has('recording-play'), false);
  s.panel.update({ cameraOnly: false });
  s.live.get('recording-play').onSelect(); assert.deepEqual(s.calls, [['play', undefined]]);
});

test('hide/dispose release parts and stale event handlers cannot record', () => {
  const s = setup(); s.panel.show({pro:true}); const callback = s.live.get('recording-enable').onSelect;
  s.panel.hide(); assert.equal(s.live.size,0); callback(); assert.deepEqual(s.calls,[]);
  s.panel.show({pro:true}); s.panel.dispose(); callback();
  assert.equal(s.live.size,0); assert.deepEqual(s.calls,[]);
  s.panel.show({pro:true}); assert.equal(s.live.size,0);
});
