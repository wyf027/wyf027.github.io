(() => {
  const root = document.documentElement;
  const theme = document.querySelector('#theme');
  function syncTheme() {
    const dark = root.dataset.theme === 'dark';
    theme.setAttribute('aria-label', dark ? '切换浅色' : '切换深色');
    theme.querySelector('use').setAttribute('href', dark ? '#i-Sun' : '#i-Moon');
  }
  theme.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    syncTheme();
    try { localStorage.setItem('wyf-blog-theme', root.dataset.theme); } catch {}
  });
  syncTheme();

  const links = [...document.querySelectorAll('[data-entry]')];
  const panels = document.querySelectorAll('[data-panel]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function select() {
    const active = links.find(link => link.dataset.entry === location.hash.slice(1)) || links[0];
    for (const link of links) {
      if (link === active) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
    for (const panel of panels) {
      panel.hidden = panel.dataset.panel !== active.dataset.entry;
      const video = panel.querySelector('video');
      if (!video) continue;
      if (panel.hidden) {
        video.pause();
      } else {
        if (!video.hasAttribute('src')) video.src = video.dataset.src;
        if (!reduced.matches && !navigator.connection?.saveData) video.play().catch(() => {});
      }
    }
  }
  // With JS disabled, or on a modified click, each link opens its original resource.
  for (const link of links) {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (!link.hasAttribute('aria-current')) location.hash = link.dataset.entry;
    });
  }
  window.addEventListener('hashchange', select);
  select();
})();
