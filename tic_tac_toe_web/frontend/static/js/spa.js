// Lightweight SPA navigation to keep BGM uninterrupted
// Intercepts internal link clicks, fetches full HTML, swaps <main.container>,
// and re-executes page-specific scripts. Common scripts (bg.js, sound.js, spa.js)
// remain persistent, so audio keeps playing.
(function () {
  const container = document.querySelector('main.container');
  if (!container) return;

  const COMMON_SCRIPTS = [
    '/static/js/bg.js',
    '/static/js/sound.js',
    '/static/js/spa.js',
  ];

  function isSameOrigin(url) {
    try { const u = new URL(url, location.href); return u.origin === location.origin; } catch { return false; }
  }

  function isCommonScript(src) {
    return COMMON_SCRIPTS.some(c => src.endsWith(c));
  }

  function recreateAndAppendScript(src, inlineText, type, moduleAttr, bust) {
    const s = document.createElement('script');
    if (type) s.type = type;
    if (moduleAttr) s.setAttribute('type', moduleAttr); // safety if provided
    if (src) {
      // Cache-bust page scripts so that module scripts re-execute
      const u = new URL(src, location.href);
      if (bust) u.searchParams.set('spa_reload', Date.now().toString());
      s.src = u.toString();
    }
    else s.textContent = inlineText || '';
    s.defer = false; // execute immediately in order
    s.dataset.pageScript = '1';
    document.body.appendChild(s);
  }

  function removeOldPageScripts() {
    document.querySelectorAll('script[data-page-script="1"]').forEach(n => n.remove());
  }

  async function navigate(url, replaceState = false) {
    const target = new URL(url, location.href).toString();
    try {
      const res = await fetch(target, { headers: { 'X-Requested-With': 'spa' }, credentials: 'same-origin' });
      const html = await res.text();
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, 'text/html');

      const newMain = doc.querySelector('main.container');
      if (!newMain) return location.assign(target); // fallback

      // Swap content
      container.innerHTML = newMain.innerHTML;

      // Update title
      const newTitle = doc.querySelector('title');
      if (newTitle) document.title = newTitle.textContent;

      // Remove existing page scripts and add new page scripts
      removeOldPageScripts();
      const scripts = doc.querySelectorAll('script');
      scripts.forEach(el => {
        const src = el.getAttribute('src');
        const type = el.getAttribute('type');
        const isModule = type === 'module';
        // Skip common persistent scripts
        if (src && isCommonScript(new URL(src, location.href).pathname)) return;
        // Recreate as page script
        if (src) recreateAndAppendScript(src, null, isModule ? 'module' : null, null, true);
        else if (el.textContent && el.textContent.trim()) recreateAndAppendScript(null, el.textContent, null, null, false);
      });

      // Scroll to top for new view
      window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });

      if (!replaceState) history.pushState({ spa: true }, '', target);
    } catch (e) {
      console.error('SPA navigate error:', e);
      location.assign(target);
    }
  }

  // Intercept internal link clicks
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a');
    if (!a) return;
    const href = a.getAttribute('href');
    if (!href || href.startsWith('#') || a.hasAttribute('download') || a.target === '_blank') return;
    if (!isSameOrigin(href)) return;
    e.preventDefault();
    navigate(href);
  });

  // Handle back/forward
  window.addEventListener('popstate', () => navigate(location.href, true));

  // Expose for manual calls
  window.appNavigate = navigate;
})();
