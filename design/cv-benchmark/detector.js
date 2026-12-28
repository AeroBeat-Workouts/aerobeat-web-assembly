// Classic worker: use the same Tasks Vision build and Lite weights as Latest.
const root = new URL('/review/latest-game/assets/mediapipe/', location.href).href;
let detector;
self.onmessage = async ({data: {delegate, frame, timestamp}}) => {
  try {
    if (delegate) {
      importScripts(root + 'vision_bundle.js');
      const files = await Vision.FilesetResolver.forVisionTasks(root + 'wasm');
      detector = await Vision.PoseLandmarker.createFromOptions(files, {
        baseOptions: {modelAssetPath: root + 'pose_landmarker_lite.task', delegate},
        runningMode: 'VIDEO', numPoses: 1, outputSegmentationMasks: false
      });
      postMessage({ready: true});
      return;
    }
    // Measure the transferred object, not the requested long edge or video preview.
    const width = frame.displayWidth, height = frame.displayHeight;
    const start = performance.now();
    const result = detector.detectForVideo(frame, timestamp);
    const ms = performance.now() - start;
    postMessage({width, height, ms, pose: result.landmarks.length > 0});
  } catch (error) {
    postMessage({error: error.message || String(error)});
  } finally {
    frame?.close();
  }
};
