// Simple confetti-like animation using CSS classes
export function burst(el) {
  if (!el) return;
  el.classList.remove('burst');
  // trigger reflow
  void el.offsetWidth;
  el.classList.add('burst');
}

// Add CSS for .burst via JS injection (keeps single file bundle minimal)
(function injectBurstCSS(){
  const css = `
    .burst { position: relative; }
    .burst::after { content: ''; position: absolute; inset: -8px; border-radius: 16px;
      background: conic-gradient(from 0deg,
        rgba(167,139,250,.25), rgba(244,114,182,.25), rgba(110,231,183,.25), rgba(167,139,250,.25));
      filter: blur(8px); opacity: 0; animation: burstFade .6s ease forwards; z-index: -1; }
    @keyframes burstFade { 50% { opacity: 1; } 100% { opacity: 0; } }
  `;
  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);
})();

// Dynamic background gradient animation
export function initDynamicBackground() {
  const bg = document.querySelector('.bg');
  if (!bg) return;

  const c1 = 'rgb(180, 220, 240)'; // light blue
  const c2 = 'rgb(255, 200, 220)'; // light pink
  const c3 = 'rgb(180, 240, 220)'; // light green
  const c4 = 'rgb(220, 200, 240)'; // light purple

  let angle = 0;
  let rafId;
  function tick() {
    angle = (angle + 0.12) % 360; // gentle rotation
    bg.style.background = `linear-gradient(${angle}deg, ${c1} 0%, ${c2} 33%, ${c3} 66%, ${c4} 100%)`;
    rafId = requestAnimationFrame(tick);
  }
  // Start animation
  if (!rafId) rafId = requestAnimationFrame(tick);
}
