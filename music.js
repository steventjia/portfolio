// One detached player lives for the lifetime of the tab's portfolio document.
const soundtrack = (() => {
  const audio = new Audio();
  audio.preload = 'none';
  // In Your Atmosphere, Back to You, Edge of Desire, Stop This Train, XO, Shot in the Dark.
  const openings = [3, 4, 5, 6, 8, 14];
  let track = openings[Math.floor(Math.random() * openings.length)];
  let button, observer, player;
  let started = false, muted = false, away = false, resumeAt = 0;
  const suspended = () => document.hidden || away || player?.open;

  // Fade on the audio clock, so main-thread animations cannot step the gain.
  // Wait for actual playback: fetching the next track can take longer than the fade.
  let context, gain, frame, fadeSeconds = 0;
  function prepareFade(seconds) {
    cancelAnimationFrame(frame);
    fadeSeconds = seconds;
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!context && Context && navigator.userActivation?.isActive !== false) {
      try {
        context = new Context();
        const output = context.createGain();
        output.gain.value = 0;
        output.connect(context.destination);
        context.createMediaElementSource(audio).connect(output);
        gain = output.gain;
        audio.volume = 1;
      } catch {
        context?.close().catch(()=>{});
        context = null;
      }
    }
    if (gain) {
      gain.cancelScheduledValues(context.currentTime);
      gain.setValueAtTime(0, context.currentTime);
      if (context.state !== 'running') context.resume().catch(paint);
    } else {
      // Native volume fallback for browsers without a Web Audio graph.
      audio.volume = 0.0001;
    }
  }
  audio.addEventListener('playing', () => {
    if (!fadeSeconds || audio.paused || suspended() || muted) return;
    const seconds = fadeSeconds;
    fadeSeconds = 0;
    if (gain) {
      const now = context.currentTime;
      gain.setValueAtTime(0, now);
      gain.linearRampToValueAtTime(1, now + seconds);
    } else {
      const began = performance.now();
      function step(now) {
        if (audio.paused) return;
        const progress = Math.min(1, Math.max(0, (now - began) / (seconds * 1000)));
        audio.volume = progress;
        if (progress < 1) frame = requestAnimationFrame(step);
      }
      frame = requestAnimationFrame(step);
    }
  });
  function paint() {
    if (!button) return;
    const playing = !muted && !audio.paused && !audio.error;
    button.setAttribute('aria-pressed', String(playing));
    button.title = playing ? 'Mute background music' :
      muted ? 'Unmute background music' : 'Play background music';
  }
  function play() {
    if (!started || muted || suspended() || !audio.paused) return;
    const newTrack = !audio.hasAttribute('src') || audio.error;
    prepareFade(newTrack && !resumeAt ? 0.35 : 0.12);
    if (newTrack) {
      audio.src = 'lofi-' + String(track).padStart(2, '0') + '.mp3';
    }
    audio.play().catch(paint);
  }
  function sync() {
    if (suspended()) {
      if (!audio.paused) audio.pause();
    } else play();
    paint();
  }
  function toggle() {
    muted = !audio.paused && !audio.error;
    if (muted) {
      // Stop consuming data on mute and keep this song's position.
      if (audio.readyState) resumeAt = audio.currentTime;
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    } else start();
    paint();
  }
  function start() {
    started = true;
    play();
  }
  audio.addEventListener('loadedmetadata', () => {
    if (resumeAt > 0 && resumeAt < audio.duration) audio.currentTime = resumeAt;
    resumeAt = 0;
  });
  audio.addEventListener('ended', () => {
    track = (track + 1) % 20;
    audio.removeAttribute('src');
    play();
  });
  for (const event of ['play','playing','pause','error']) audio.addEventListener(event, paint);
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', () => { away = true; sync(); });
  window.addEventListener('pageshow', () => { away = false; sync(); });
  function unlock(event) {
    if (event.isTrusted && !event.ctrlKey && !event.altKey && !event.metaKey &&
        !button?.contains(event.target) && !document.querySelector('#welcome[open]')) start();
  }
  document.addEventListener('click', unlock);
  document.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') unlock(event);
  });
  function bind() {
    // Rebind controls only. Never reset the audio source during navigation.
    observer?.disconnect();
    player = document.getElementById('performance-player');
    if (player) {
      observer = new MutationObserver(sync);
      observer.observe(player, {attributes:true, attributeFilter:['open']});
    }
    button = document.querySelector('.music-toggle');
    button.hidden = false;
    button.addEventListener('click', toggle);
    sync();
  }
  return {bind, start};
})();

function welcomeVisitor() {
  const dialog = document.getElementById('welcome');
  if (!dialog?.showModal) {
    soundtrack.start();
    return;
  }
  const root = document.documentElement;
  const art = dialog.querySelector('.welcome-art');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  root.classList.add('welcoming');
  dialog.showModal();
  dialog.oncancel = event => event.preventDefault();
  art.onpointermove = event => {
    if (reduced.matches || event.pointerType === 'touch') return;
    const box = art.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width - .5;
    const y = (event.clientY - box.top) / box.height - .5;
    art.style.setProperty('--yaw', x * 28 + 'deg');
    art.style.setProperty('--pitch', -y * 26 + 'deg');
    art.style.setProperty('--light-x', 50 + x * 86 + '%');
    art.style.setProperty('--light-y', 50 + y * 86 + '%');
  };
  art.onpointerleave = () => art.removeAttribute('style');
  dialog.querySelector('button').addEventListener('click', async () => {
    // Keep play() in the tap handler, before any animation or async work.
    soundtrack.start();
    const pass = document.querySelector('.pass');
    const tilt = pass?.querySelector('.tilt');
    let draw;
    try {
      if (!reduced.matches && tilt?.animate) {
        // Borrow the real artwork. Its button reserves the exact landing spot.
        root.classList.add('dealing');
        pass.closest('.profile').classList.add('dealt');
        const rect = pass.getBoundingClientRect();
        dialog.classList.add('leaving');
        if (rect.top >= innerHeight || rect.bottom <= 0) {
          await new Promise(resolve => setTimeout(resolve, 330));
          return;
        }
        draw = document.createElement('span');
        draw.className = 'draw-card';
        draw.setAttribute('aria-hidden', 'true');
        Object.assign(draw.style, {width:rect.width+'px', height:rect.height+'px',
          left:rect.left+'px', top:rect.top+'px'});
        draw.append(tilt);
        dialog.append(draw);
        const x = innerWidth / 2 - rect.left - rect.width / 2;
        const y = innerHeight * .47 - rect.top - rect.height / 2;
        const pose = (dy,rotation,scale) =>
          'translate('+x+'px,'+(y+dy)+'px) rotate('+rotation+'deg) scale('+scale+')';
        await draw.animate([
          {transform:pose(195,-20,.64),opacity:0,easing:'cubic-bezier(.18,.75,.23,1)'},
          {transform:pose(-8,-8,1.1),opacity:1,offset:.43,easing:'ease-in-out'},
          {transform:pose(0,-5,1.08),opacity:1,offset:.55,easing:'cubic-bezier(.55,.05,.16,1)'},
          {transform:'translate(0,0) rotate(0deg) scale(1)',opacity:1}
        ],{duration:980,fill:'both'}).finished;
      }
    } finally {
      if (draw) pass.append(tilt);
      root.classList.remove('welcoming','dealing');
      dialog.close();
      dialog.remove();
      window.dispatchEvent(new Event('portfolio-enter'));
      document.querySelector('header .brand')?.focus({preventScroll:true,focusVisible:false});
    }
  }, {once:true});
}
