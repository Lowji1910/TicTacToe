// Global sound management for BGM and SFX
(function () {
  const bgm = document.getElementById('bgm');
  const clickSfx = document.getElementById('clickSfx');
  const moveSfx = document.getElementById('moveSfx');
  const toggleBtn = document.getElementById('soundToggle');
  const sfxToggleBtn = document.getElementById('sfxToggle');
  if (!bgm || !clickSfx || !moveSfx) return;

  // Volumes
  bgm.volume = 0.05; // pleasant background level (audible)
  clickSfx.volume = 0.55;
  moveSfx.volume = 0.6;

  // Resume position across pages using an anchor timestamp in sessionStorage
  const ANCHOR_KEY = 'bgm_anchor_ms';
  function computeResumeTime() {
    const anchor = parseInt(sessionStorage.getItem(ANCHOR_KEY) || '0', 10);
    if (!anchor) return 0;
    // Estimate elapsed seconds since first start
    const elapsed = (Date.now() - anchor) / 1000;
    // If duration known, mod it; otherwise return elapsed and let browser clamp
    if (isFinite(bgm.duration) && bgm.duration > 1) {
      return elapsed % bgm.duration;
    }
    return elapsed;
  }

  function ensureResumePosition() {
    const t = computeResumeTime();
    if (t > 0) {
      try { bgm.currentTime = t; } catch {}
    }
  }

  // Autoplay policy: start after first user gesture
  let started = false;
  function startBgm() {
    if (started) return;
    started = true;
    // Apply resume time and remember anchor
    ensureResumePosition();
    if (!sessionStorage.getItem(ANCHOR_KEY)) {
      const anchorMs = Date.now() - Math.floor(bgm.currentTime * 1000);
      sessionStorage.setItem(ANCHOR_KEY, String(anchorMs));
    }
    bgm.play().catch(() => { /* ignore if user blocks */ });
  }

  // SFX-only toggle
  function applySfxMute(muted) {
    [clickSfx, moveSfx].forEach(a => { a.muted = muted || bgm.muted; });
    if (sfxToggleBtn) {
      sfxToggleBtn.setAttribute('aria-pressed', String(!muted));
      sfxToggleBtn.textContent = muted ? '🎶' : '🎵';
    }
  }
  const savedSfx = localStorage.getItem('app_sfx_muted');
  if (savedSfx !== null) applySfxMute(savedSfx === '1');

  if (sfxToggleBtn) {
    sfxToggleBtn.addEventListener('click', () => {
      const nowMuted = !clickSfx.muted && !bgm.muted ? true : !clickSfx.muted; // mute regardless of bgm
      applySfxMute(nowMuted);
      localStorage.setItem('app_sfx_muted', nowMuted ? '1' : '0');
    });
  }
  ['pointerdown','keydown','touchstart'].forEach(evt => {
    window.addEventListener(evt, startBgm, { once: true, passive: true });
  });
  // Fallbacks in case of missed gesture
  window.addEventListener('DOMContentLoaded', () => {
    // Try to set resume time as soon as metadata is ready
    if (bgm.readyState >= 1) ensureResumePosition();
    else bgm.addEventListener('loadedmetadata', ensureResumePosition, { once: true });
    startBgm();
  }, { once: true });
  // Use bfcache-friendly events to minimize gap
  window.addEventListener('pageshow', () => { ensureResumePosition(); startBgm(); });
  window.addEventListener('pagehide', () => {
    // Persist precise anchor based on currentTime when navigating away
    const anchorMs = Date.now() - Math.floor(bgm.currentTime * 1000);
    sessionStorage.setItem(ANCHOR_KEY, String(anchorMs));
  });

  // Global click sound for interactive controls
  function isInteractive(el) {
    return el.closest('button, .btn, a, [role="button"], select, input[type="checkbox"], input[type="radio"], .clickable');
  }
  document.addEventListener('pointerdown', (e) => {
    const target = e.target;
    if (isInteractive(target)) {
      try { clickSfx.currentTime = 0; clickSfx.play(); } catch {}
    }
  }, { passive: true });

  // Expose move sfx
  window.playMove = function () {
    try { moveSfx.currentTime = 0; moveSfx.play(); } catch {}
  };

  // Periodically refine anchor while playing to reduce drift on navigation
  setInterval(() => {
    if (!bgm.paused && !bgm.muted) {
      const anchorMs = Date.now() - Math.floor(bgm.currentTime * 1000);
      sessionStorage.setItem(ANCHOR_KEY, String(anchorMs));
    }
  }, 1500);

  // Auto-recover if BGM unexpectedly pauses
  function ensurePlaying() {
    const shouldPlay = !bgm.muted && document.visibilityState === 'visible';
    if (shouldPlay && (bgm.paused || bgm.currentTime === 0)) {
      bgm.play().catch(() => {});
    }
  }
  bgm.addEventListener('pause', () => {
    // if not muted, try resume shortly
    if (!bgm.muted) setTimeout(ensurePlaying, 150);
  });
  setInterval(ensurePlaying, 2000);

  // Global mute toggle with persistence
  function applyMute(muted) {
    [bgm, clickSfx, moveSfx].forEach(a => { a.muted = muted; });
    if (toggleBtn) {
      toggleBtn.setAttribute('aria-pressed', String(!muted));
      toggleBtn.textContent = muted ? '🔇' : '🔈';
    }
  }
  const saved = localStorage.getItem('app_muted');
  if (saved !== null) applyMute(saved === '1');

  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      const nowMuted = !bgm.muted;
      applyMute(nowMuted);
      localStorage.setItem('app_muted', nowMuted ? '1' : '0');
      if (!nowMuted) startBgm();
    });
  }
})();
