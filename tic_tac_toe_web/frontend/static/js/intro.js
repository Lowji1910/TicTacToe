// Intro page animations: reveal on scroll, floating blobs, parallax, button shine trigger
(function () {
  // Reveal-on-scroll
  const reveals = document.querySelectorAll('.reveal');
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('show');
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.15 });
  reveals.forEach((el) => io.observe(el));

  // Parallax on the section
  const section = document.querySelector('.intro-wrap') || document.querySelector('section.menu');
  if (section) {
    section.addEventListener('mousemove', (ev) => {
      const rect = section.getBoundingClientRect();
      const px = (ev.clientX - rect.left) / rect.width - 0.5;
      const py = (ev.clientY - rect.top) / rect.height - 0.5;
      section.style.setProperty('--parx', (px * 8).toFixed(2) + 'px');
      section.style.setProperty('--pary', (py * 8).toFixed(2) + 'px');
    });
  }

  // Floating blobs background
  const bg = document.createElement('div');
  bg.className = 'intro-blobs';
  document.body.appendChild(bg);
  const colors = ['#90CAF9', '#F48FB1', '#FFE082', '#A5D6A7'];
  for (let i = 0; i < 4; i++) {
    const b = document.createElement('span');
    b.className = 'blob';
    const s = 180 + Math.random() * 180;
    b.style.width = `${s}px`;
    b.style.height = `${s}px`;
    b.style.left = `${Math.random() * 100}%`;
    b.style.top = `${Math.random() * 100}%`;
    b.style.background = colors[i % colors.length];
    b.style.animationDuration = `${12 + Math.random() * 10}s`;
    b.style.animationDelay = `${-Math.random() * 6}s`;
    bg.appendChild(b);
  }

  // Button shine on hover (CSS handles animation; here we force repaint for repeat)
  document.querySelectorAll('.btn.shine').forEach((btn) => {
    btn.addEventListener('mouseenter', () => {
      btn.classList.remove('shine-run');
      void btn.offsetWidth;
      btn.classList.add('shine-run');
    });
    btn.addEventListener('animationend', () => btn.classList.remove('shine-run'));
  });
})();
