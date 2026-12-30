(() => {
  'use strict';
  const button = document.querySelector('.music-toggle');
  const video = document.getElementById('performance-player');
  const audio = new Audio();
  audio.preload = 'none';
  const storageKey = 'steven.lofi.v2';
  // Edge of Desire (12:45), XO (19:42), Shot in the Dark (33:50).
  const openings = [5, 8, 14];
  const count = 20;
  const read = () => {
    try { return JSON.parse(sessionStorage.getItem(storageKey)) || {}; }
    catch { return {}; }
  };
  const state = read();
  const fresh = performance.getEntriesByType('navigation')[0]?.type === 'reload';
  const resume = !fresh && Number.isInteger(state.track) && state.track >= 0 && state.track < count;
  let track = resume ? state.track : openings[Math.floor(Math.random() * openings.length)];
  let position = resume ? state.position || 0 : 0;
  let muted = state.muted === true;
  let away = false;
  let loaded = false;
  const suspended = () => away || document.hidden || video?.open;

  function save() {
    if (loaded && audio.readyState >= 1) position = audio.currentTime;
    try { sessionStorage.setItem(storageKey, JSON.stringify({track, position, muted})); }
    catch { /* Music also works without session storage. */ }
  }
  function paint() {
    const playing = !muted && !audio.paused && !audio.error;
    button.setAttribute('aria-pressed', String(playing));
    button.title = playing ? 'Mute background music' :
      muted ? 'Unmute background music' : 'Play background music';
  }
  function unload() {
    // Stop buffering on mute, without losing our place in this song.
    audio.pause();
    loaded = false;
    audio.removeAttribute('src');
    audio.load();
  }
  function play() {
    if (suspended() || muted || !audio.paused) return;
    if (!loaded || audio.error) {
      audio.src = 'lofi-' + String(track).padStart(2, '0') + '.m4a';
      loaded = true;
    }
    audio.play().catch(() => {
      // If autoplay was denied, retry on a real visitor interaction.
      paint();
    });
  }
  audio.addEventListener('loadedmetadata', () => {
    if (loaded && position > 0 && position < audio.duration) audio.currentTime = position;
  });
  audio.addEventListener('ended', () => {
    track = (track + 1) % count;
    position = 0;
    loaded = false;
    save();
    play();
  });
  for (const event of ['play', 'playing', 'pause', 'error']) audio.addEventListener(event, paint);

  function sync() {
    if (suspended()) {
      save();
      audio.pause();
    } else play();
    paint();
  }
  button.hidden = false;
  button.addEventListener('click', () => {
    muted = !audio.paused && !audio.error;
    save();
    if (muted) unload();
    else play();
    paint();
  });
  function unlock(event) {
    if (event.isTrusted && !button.contains(event.target) &&
        !event.ctrlKey && !event.metaKey && !event.altKey) play();
  }
  document.addEventListener('click', unlock);
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') unlock(e);
  });
  if (video) {
    new MutationObserver(sync).observe(video, {attributes:true, attributeFilter:['open']});
  }
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', () => { away = true; sync(); });
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    away = false;
    const shared = read();
    unload();
    muted = shared.muted ?? muted;
    track = shared.track ?? track;
    position = shared.position ?? position;
    sync();
  });
  sync();
})();
