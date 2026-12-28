const byId = id => document.getElementById(id);
const video = byId('video'), edge = byId('edge'), delegate = byId('delegate');
const fields = ['input', 'camera', 'inference', 'tracking', 'main', 'pose'];
const status = message => { byId('status').textContent = message; };
let active, report;
const download = byId('download');
const info = {platform: navigator.platform, cores: navigator.hardwareConcurrency,
  memoryGiB: navigator.deviceMemory, screen: [screen.width, screen.height], pixelRatio: devicePixelRatio};
navigator.userAgentData?.getHighEntropyValues?.(['model', 'platformVersion'])
  .then(details => Object.assign(info, details)).catch(() => {});
download.onclick = () => {
  const blob = new Blob([JSON.stringify(report, null, 2)], {type: 'application/json'});
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `aerobeat-camera-${report.timestamp.replace(/[:.]/g, '-')}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
};

function controls(busy) {
  for (const control of [edge, delegate, byId('all'), byId('start')]) control.disabled = busy;
  byId('stop').disabled = !busy;
}
function stop(message = 'Stopped. Camera off.') {
  if (!active) return;
  const run = active;
  active = null;
  run.worker?.terminate();
  cancelAnimationFrame(run.raf);
  if (run.callback) video.cancelVideoFrameCallback(run.callback);
  clearInterval(run.timer);
  run.stream?.getTracks().forEach(track => track.stop());
  video.srcObject = null;
  controls(false);
  status(message);
}

async function start(all) {
  if (active) return;
  const run = active = {};
  const sizes = all ? Array.from(edge.options, option => option.value) : [edge.value];
  const results = byId('results'), device = delegate.value;
  download.disabled = true;
  report = {timestamp: new Date().toISOString(), userAgent: navigator.userAgent, device: info,
    viewport: [innerWidth, innerHeight], model: 'pose_landmarker_lite', requestedDelegate: device,
    mode: all ? 'all' : 'live', results: []};
  results.replaceChildren();
  byId('summary').textContent = `Lite · ${device} requested`;
  fields.forEach(id => { byId(id).textContent = '—'; });
  controls(true);
  const fail = message => {
    if (active === run) stop(`${message}${device === 'GPU' ? ' Try CPU.' : ''}`);
  };
  try {
    if (!navigator.mediaDevices?.getUserMedia || !window.VideoFrame || !video.requestVideoFrameCallback) {
      throw Error('Use a recent Chrome or Safari with camera and video frame support.');
    }
    status('Allow front camera access to begin.');
    const stream = await navigator.mediaDevices.getUserMedia({video: {facingMode: 'user', width: {ideal: 1280}, height: {ideal: 720}}, audio: false});
    if (active !== run) return stream.getTracks().forEach(track => track.stop());
    run.stream = stream;
    stream.getVideoTracks()[0].onended = () => fail('Camera disconnected.');
    video.srcObject = stream;
    await video.play();
    if (active !== run) return;
    status(`Loading MediaPipe Lite · ${device}…`);
    const worker = run.worker = new Worker('./detector.js');
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d', {alpha: false});
    let index = 0, busy = false, lastResult = performance.now(), previousFrames = 0;
    let ready = false, sample, input;
    function reset() {
      edge.value = sizes[index];
      sample = null;
      input = null;
      fields.forEach(id => { byId(id).textContent = '—'; });
      status(`Warming up · ${edge.value}`);
    }
    function animate() {
      if (active !== run) return;
      if (sample) sample.ticks++;
      run.raf = requestAnimationFrame(animate);
    }
    function capture(now, metadata) {
      if (active !== run) return;
      run.callback = video.requestVideoFrameCallback(capture);
      if (sample) sample.camera += metadata.presentedFrames - previousFrames;
      previousFrames = metadata.presentedFrames;
      if (!ready || busy) return;
      busy = true;
      try {
        const w = video.videoWidth, h = video.videoHeight;
        const scale = Math.min(1, (Number(sizes[index]) || Infinity) / Math.max(w, h));
        if (scale < 1) {
          if (canvas.width !== Math.round(w * scale)) canvas.width = Math.round(w * scale);
          if (canvas.height !== Math.round(h * scale)) canvas.height = Math.round(h * scale);
          context.drawImage(video, 0, 0, canvas.width, canvas.height);
        }
        const frame = new VideoFrame(scale < 1 ? canvas : video, {timestamp: Math.round(now * 1000)});
        worker.postMessage({frame, timestamp: now}, [frame]);
      } catch (error) { fail(error.message); }
    }
    function show(now, save) {
      const elapsed = now - sample.start;
      const rate = n => (1000 * n / elapsed).toFixed(1);
      const values = [input, rate(sample.camera), (sample.ms / sample.count).toFixed(1), rate(sample.count),
        sample.ticks ? (elapsed / sample.ticks).toFixed(1) : '—', Math.round(100 * sample.poses / sample.count)];
      const [inputWidth, inputHeight] = input.split('×').map(Number);
      report.results[index] = {requestedEdge: sizes[index], inputWidth, inputHeight,
        sourceWidth: video.videoWidth, sourceHeight: video.videoHeight,
        elapsedMs: elapsed, completedFrames: sample.count, completeInterval: save,
        cameraFps: Number(values[1]), mediaPipeMs: Number(values[2]), trackingFps: Number(values[3]),
        mainFrameMs: sample.ticks ? Number(values[4]) : null, posePercent: values[5]};
      download.disabled = false;
      fields.forEach((field, i) => { byId(field).textContent = values[i]; });
      status(all ? `${index + 1}/${sizes.length} · ${sizes[index]} · ${Math.max(0, Math.ceil(10 - elapsed / 1000))} s left` : `Live averages · ${Math.floor(elapsed / 1000)} s`);
      if (save) {
        const row = results.insertRow();
        values.forEach((value, i) => { row.insertCell().textContent = i ? value : `${sizes[index] === 'native' ? 'N ' : ''}${value}`; });
      }
    }
    worker.onerror = event => fail(event.message || 'Detector worker failed.');
    worker.onmessage = ({data}) => {
      if (active !== run) return;
      if (data.error) return fail(data.error);
      lastResult = performance.now();
      if (data.ready) { ready = true; reset(); return; }
      busy = false;
      const dimensions = `${data.width}×${data.height}`;
      if (!sample) {
        input = dimensions;
        byId('input').textContent = input;
        byId('summary').textContent = `Lite · ${device} requested · ${video.videoWidth}×${video.videoHeight} source`;
        // Exclude first inference after each resize from the measured interval.
        sample = {start: lastResult, camera: 0, ticks: 0, ms: 0, count: 0, poses: 0};
        return;
      }
      if (input !== dimensions) return fail('Camera size changed. Restart in one orientation.');
      sample.count++;
      sample.ms += data.ms;
      sample.poses += Number(data.pose);
      if (all && lastResult - sample.start >= 10000) {
        show(lastResult, true);
        if (++index === sizes.length) return stop('Run complete. Camera off.');
        reset();
      }
    };
    run.timer = setInterval(() => {
      const now = performance.now();
      if (now - lastResult > (ready ? 15000 : 60000)) return fail('No detector response. Restart the test.');
      if (sample?.count) show(now, false);
    }, 500);
    animate();
    run.callback = video.requestVideoFrameCallback(capture);
    worker.postMessage({delegate: device});
  } catch (error) { fail(error.message); }
}
byId('start').onclick = () => start(false);
byId('all').onclick = () => start(true);
byId('stop').onclick = () => stop();
window.addEventListener('pagehide', () => stop());
document.addEventListener('visibilitychange', () => { if (document.hidden) stop('Interrupted. Keep this tab visible and start again.'); });
controls(false);
