// Records the original camera MediaStream only. No canvas, uploads or storage.
(() => {
  'use strict';
  const preview = document.getElementById('preview');
  const record = document.getElementById('record');
  const download = document.getElementById('download');
  const status = document.getElementById('status');
  const step = document.getElementById('step');
  const timer = document.getElementById('timer');
  const stages = [
    ['Step back: keep your head, feet and knees in frame.', 10],
    ['Get into a T-pose: raise both arms straight out.', 3],
    ['T-pose: hold STILL.', 4],
    ['Flow: move both arms through your usual Flow movements.', 15],
    ['Boxing: jabs, hooks and uppercuts.', 15],
    ['Knee raises: 5 on EACH side.', 20],
    ['Arms down. Stay still.', 3],
  ];
  let stream = null, recorder = null, interval = null, clipUrl = null;
  let chunks = [], startedAt = 0, activeStage = -1, closing = false, ready = false, failed = false;

  function clearTimer() {
    if (interval !== null) clearInterval(interval);
    interval = null;
  }
  function discardClip() {
    if (clipUrl) URL.revokeObjectURL(clipUrl);
    clipUrl = null;
    download.disabled = true;
    chunks = [];
  }
  function idle(message) {
    clearTimer();
    record.textContent = 'Record';
    record.dataset.recording = 'false';
    record.disabled = !ready;
    timer.textContent = '—';
    status.textContent = message;
  }
  function stopRecording() {
    clearTimer();
    if (!recorder || recorder.state === 'inactive') return;
    record.disabled = true;
    record.textContent = 'Stopping…';
    status.textContent = 'Finishing your local video…';
    recorder.stop();
  }
  function tick() {
    const elapsed = (performance.now() - startedAt) / 1000;
    let end = 0;
    for (let i = 0; i < stages.length; i++) {
      end += stages[i][1];
      if (elapsed < end) {
        if (activeStage !== i) { step.textContent = stages[i][0]; activeStage = i; }
        timer.textContent = String(Math.ceil(end - elapsed));
        return;
      }
    }
    step.textContent = 'Finished. Download your video.';
    stopRecording();
  }
  let mimeType = '';
  try {
    if (typeof MediaRecorder !== 'undefined' && typeof MediaRecorder.isTypeSupported === 'function') {
      mimeType = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']
        .find(type => MediaRecorder.isTypeSupported(type)) || '';
    }
  } catch { /* Show the same plain unsupported message below. */ }

  record.addEventListener('click', () => {
    if (recorder && recorder.state !== 'inactive') { stopRecording(); return; }
    if (!ready || closing) return;
    discardClip();
    failed = false;
    try {
      recorder = new MediaRecorder(stream, { mimeType });
      recorder.ondataavailable = event => {
        if (!closing && !failed && event.data.size > 0) chunks.push(event.data);
      };
      recorder.onerror = () => {
        failed = true;
        discardClip();
        clearTimer();
        // An error may already set state=inactive before its final stop event.
        // Keep Record disabled until that event drains; never mix two recordings.
        record.disabled = true;
        record.textContent = 'Stopping…';
        status.textContent = 'Recording failed. Finishing the recording…';
        if (recorder.state !== 'inactive') recorder.stop();
      };
      recorder.onstop = () => {
        clearTimer();
        if (closing) return;
        if (failed || chunks.length === 0) {
          discardClip();
          idle('No video was saved. Press Record to try again.');
          return;
        }
        const blob = new Blob(chunks, { type: mimeType });
        chunks = [];
        clipUrl = URL.createObjectURL(blob);
        download.disabled = false;
        step.textContent = 'Recording stopped. Download your video.';
        idle(ready ? 'Your video is ready. Download it before recording again.' : 'Camera stopped. You can download your video. Reload to reconnect the camera.');
      };
      recorder.start(1000);
      startedAt = performance.now();
      activeStage = -1;
      record.textContent = 'Stop';
      record.dataset.recording = 'true';
      status.textContent = 'Recording locally. Follow the guide; Stop ends early.';
      tick();
      interval = setInterval(tick, 200);
    } catch {
      failed = true;
      discardClip();
      idle('Recording could not start. Reload the page and try again.');
    }
  });
  download.addEventListener('click', () => {
    if (!clipUrl || download.disabled) return;
    const link = document.createElement('a');
    link.href = clipUrl;
    link.download = 'webcam-capture.webm';
    document.body.appendChild(link);
    link.click();
    link.remove();
  });
  function cleanup() {
    if (closing) return;
    closing = true;
    ready = false;
    clearTimer();
    record.disabled = true;
    record.textContent = 'Record';
    timer.textContent = '—';
    status.textContent = 'Camera closed. Reload this page to reconnect it.';
    if (recorder && recorder.state !== 'inactive') recorder.stop();
    if (stream) stream.getTracks().forEach(track => track.stop());
    preview.srcObject = null;
    discardClip();
  }
  window.addEventListener('pagehide', cleanup);
  window.addEventListener('beforeunload', cleanup);

  async function openCamera() {
    if (!mimeType) { idle('This browser cannot record WebM video. Try a current Chrome, Edge or Firefox browser.'); return; }
    if (!navigator.mediaDevices?.getUserMedia) {
      idle('Camera access is unavailable. Open this page over HTTPS in a browser with webcam support.');
      return;
    }
    try {
      const camera = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, aspectRatio: { ideal: 16 / 9 }, facingMode: { ideal: 'user' } },
      });
      if (closing) { camera.getTracks().forEach(track => track.stop()); return; }
      stream = camera;
      stream.getTracks().forEach(track => track.addEventListener('ended', () => {
        if (closing) return;
        ready = false;
        if (recorder && recorder.state !== 'inactive') stopRecording();
        else idle('Camera stopped. Reload the page to reconnect it.');
      }));
      preview.srcObject = stream;
      await preview.play();
      if (closing) return;
      ready = true;
      idle('Check that your whole body is in frame, then press Record. A new recording replaces the previous unsaved clip.');
    } catch {
      if (closing) return;
      if (stream) stream.getTracks().forEach(track => track.stop());
      ready = false;
      idle('Could not open your webcam. Allow camera access, check that the camera is connected and not in use, then reload this page.');
    }
  }
  void openCamera();
})();
