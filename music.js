(() => {
  'use strict';
  const button = document.querySelector('.music-toggle');
  const video = document.getElementById('performance-player');
  const welcome = document.getElementById('welcome');
  const onHome = !location.hash || location.hash === '#home';
  let welcoming = !!(welcome?.showModal && onHome);
  try { if (sessionStorage.getItem('steven.entered')) welcoming = false; } catch {}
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
  const suspended = () => welcoming || away || document.hidden || video?.open;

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
    audio.autoplay = false;
    // Stop buffering on mute, without losing our place in this song.
    audio.pause();
    loaded = false;
    audio.removeAttribute('src');
    audio.load();
  }
  function play() {
    if (suspended() || muted || !audio.paused) return;
    audio.autoplay = true;
    if (!loaded || audio.error) {
      audio.src = 'lofi-' + String(track).padStart(2, '0') + '.mp3';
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
      if (welcoming) return;
      audio.autoplay = false;
      save();
      audio.pause();
    } else play();
    paint();
  }
  if (welcoming) {
    document.documentElement.classList.add('welcoming');
    welcome.showModal();
    welcome.addEventListener('cancel', event => event.preventDefault());
    welcome.querySelector('button').addEventListener('click', () => {
      // Stay inside the trusted click. Waiting for the fade would lose activation.
      welcoming = false;
      muted = false;
      play();
      save();
      try { sessionStorage.setItem('steven.entered', '1'); } catch {}
      welcome.classList.add('leaving');
      document.documentElement.classList.remove('welcoming');
      window.dispatchEvent(new Event('portfolio-enter'));
      const close = () => {
        if (!welcome.open) return;
        welcome.close();
        document.querySelector('header .brand')?.focus({preventScroll:true,focusVisible:false});
      };
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) close();
      else {
        welcome.addEventListener('transitionend', e => {
          if (e.target === welcome && e.propertyName === 'opacity') close();
        });
        setTimeout(close, 650);
      }
    }, {once:true});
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
    if (event.isTrusted && !welcome?.contains(event.target) && !button.contains(event.target) &&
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
