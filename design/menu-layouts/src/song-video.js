// The demo song clock owns playback. Missing or undecodable frames leave the artwork visible.
export function songVideo() {
  let song, element;
  function release() {
    song = null;
    if (!element) return;
    element.pause();
    element.removeAttribute('src');
    element.load();
    element = null;
  }
  function frame(current, seconds, playing) {
    if (current !== song) {
      release();
      song = current;
      if (!song?.video) return null;
      element = document.createElement('video');
      element.crossOrigin = 'anonymous';
      element.muted = true;
      element.playsInline = true;
      element.preload = 'auto';
      element.src = song.video;
    }
    const media = element;
    if (!media) return null;
    function fail() {
      if (media !== element) return;
      release();
      song = current; // Don't retry a failed source on every tick.
    }
    if (media.error) { fail(); return null; }
    if (!playing || seconds >= media.duration) {
      if (!media.paused) media.pause();
      if (seconds >= media.duration) return null;
    }
    if (!media.readyState || media.seeking) return null;
    if (Math.abs(media.currentTime - seconds) > (playing ? .2 : .04)) media.currentTime = seconds;
    if (playing && media.paused) media.play().catch(error => {
      if (error.name !== 'AbortError') fail();
    });
    return !media.seeking && media.readyState >= 2 && media.videoWidth && media.videoHeight ? media : null;
  }
  return { frame, release };
}
