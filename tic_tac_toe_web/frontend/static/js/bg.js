// Animated gradient background (subtle, pastel)
// Applies to the .bg element in base.html
(function () {
  const bg = document.querySelector('.bg');
  if (!bg) return;

  let t = 0; // time
  const speed = 0.001; // a tad faster to be noticeable

  function hsl(h, s, l, a = 1) {
    return `hsla(${h % 360}, ${s}%, ${l}%, ${a})`;
  }

  function tick(ts) {
    t += speed * (1 + Math.sin(ts * 0.0002) * 0.2);

    // Base hues (clearer hues, higher saturation, slightly lower lightness)
    const h1 = (200 + Math.sin(t * 2.0) * 28) % 360; // blue-cyan
    const h2 = (260 + Math.sin(t * 1.6 + 1.3) * 28) % 360; // purple
    const h3 = (45 + Math.sin(t * 1.4 + 2.1) * 28) % 360;  // lemon
    const h4 = (160 + Math.sin(t * 1.8 + 3.3) * 28) % 360; // green-cyan

    const c1 = hsl(h1, 90, 86, 1);
    const c2 = hsl(h2, 88, 88, 1);
    const c3 = hsl(h3, 92, 89, 1);
    const c4 = hsl(h4, 85, 87, 1);

    const angle = (t * 35) % 360;
    const linear = `linear-gradient(${angle}deg, ${c1} 0%, ${c2} 33%, ${c3} 66%, ${c4} 100%)`;

    // Subtle radial focus that breathes
    const r = 30 + 10 * Math.sin(t * 1.2);
    const radial = `radial-gradient(circle at 65% 35%, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0.0) ${r}%)`;

    bg.style.backgroundImage = `${linear}, ${radial}`;

    requestAnimationFrame(tick);
  }

  // Ensure the layer is behind and covers whole viewport
  bg.style.position = 'fixed';
  bg.style.inset = '0';
  bg.style.zIndex = '-1';
  bg.style.willChange = 'background-image';

  requestAnimationFrame(tick);
})();
