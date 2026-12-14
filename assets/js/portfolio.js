(() => {
  'use strict';
  const find = selector => document.querySelector(selector);
  const theme = find('#theme');
  const root = document.documentElement;
  function updateButton(button, label, icon) {
    button.title = label;
    button.setAttribute('aria-label', label);
    button.querySelector('use').setAttribute('href', '#i-' + icon);
  }
  function showTheme() {
    const dark = root.dataset.theme === 'dark';
    updateButton(theme, dark ? '切换浅色' : '切换深色', dark ? 'Moon' : 'Sun');
    find('meta[name="theme-color"]').content = dark ? '#0a0a0b' : '#ffffff';
  }
  theme.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    showTheme();
    try { localStorage.setItem('wyf-blog-theme', root.dataset.theme); } catch {}
  });
  showTheme();

  const dialog = find('dialog');
  const full = dialog.querySelector('video');
  const clips = [...document.querySelectorAll('.film video')];
  const motion = find('#motion');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let autoplay = !reduced.matches && !navigator.connection?.saveData;
  const onscreen = new Set();

  function play(video, src) {
    if (!video.hasAttribute('src')) video.src = src;
    video.muted = true;
    // A browser may block muted autoplay in low-power mode. Keep the poster.
    video.play().catch(() => {});
  }
  function syncPlayback() {
    const active = autoplay && !document.hidden && !dialog.open;
    for (const video of clips) {
      if (active && onscreen.has(video) && !video.closest('article').hidden) {
        if (video.paused) play(video, video.dataset.src);
      } else {
        video.pause();
      }
    }
  }
  function setMotion(enabled) {
    autoplay = enabled;
    updateButton(motion, enabled ? '暂停动图' : '播放动图', enabled ? 'Pause' : 'Play');
    syncPlayback();
  }
  motion.addEventListener('click', () => setMotion(!autoplay));
  reduced.addEventListener('change', () => setMotion(!reduced.matches));
  document.addEventListener('visibilitychange', syncPlayback);
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) onscreen.add(entry.target);
      else onscreen.delete(entry.target);
    }
    syncPlayback();
  });
  clips.forEach(video => observer.observe(video));
  setMotion(autoplay);

  const groups = document.querySelectorAll('[data-group]');
  groups.forEach(button => button.addEventListener('click', () => {
    const selected = button.dataset.group;
    groups.forEach(item => item.setAttribute('aria-pressed', item === button));
    let count = 0;
    document.querySelectorAll('article[data-category]').forEach(card => {
      card.hidden = selected !== '全部' && selected !== card.dataset.category;
      if (!card.hidden) count++;
    });
    find('#results').textContent = selected + ' · ' + count + ' 个作品';
    syncPlayback();
  }));
  find('.filters').hidden = false;

  clips.forEach(video => {
    const card = video.closest('article');
    const button = video.closest('button');
    button.addEventListener('click', () => {
      find('#clip-title').textContent = card.querySelector('h3').textContent;
      find('#action').textContent = button.getAttribute('aria-label').replace(/^放大演示：/, '');
      find('#launch').href = card.querySelector('.visit').href;
      full.poster = video.poster;
      dialog.showModal();
      syncPlayback();
      play(full, video.dataset.src);
    });
  });
  find('#close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    full.pause();
    full.removeAttribute('src');
    full.load();
    syncPlayback();
  });
})();
