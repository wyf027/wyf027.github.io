(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const url = new URL(location.href);
  const slug = url.searchParams.get('book');
  const key = 'atlas-page:' + slug;
  const catalog = $('#catalog');
  const viewer = $('#viewer');
  const picture = $('#picture');
  const list = $('#list');
  const search = $('#search');
  let pages = [];
  let current = 0;

  function message(text, retry = false) {
    $('#status').textContent = text;
    if (retry) {
      const button = document.createElement('button');
      button.textContent = '重新打开';
      button.onclick = () => location.reload();
      $('#status').append(button);
    }
  }

  function imageUrl(src) {
    try {
      const parsed = new URL(src);
      if (parsed.protocol === 'https:' || parsed.origin === location.origin) return parsed.href;
    } catch {}
    return '';
  }

  function loadImage() {
    const page = pages[current];
    const src = imageUrl(page.src);
    const img = new Image();
    img.alt = page.title || '第 ' + (current + 1) + ' 页';
    picture.replaceChildren(img);
    picture.hidden = $('#zoom').disabled = $('#problem').hidden = true;
    $('#loading').hidden = false;
    $('#original').hidden = !src;
    $('#original').href = $('#full').href = src;
    // A request from the previous page may finish after a rapid page turn.
    function finish(ok) {
      if (picture.firstChild !== img) return;
      if (ok) $('.stage').style.setProperty('--ratio', img.naturalHeight / img.naturalWidth);
      $('#loading').hidden = true;
      $('#problem').hidden = ok;
      picture.hidden = $('#zoom').disabled = !ok;
    }
    img.onload = () => finish(true);
    img.onerror = () => finish(false);
    if (src) img.src = src;
    else finish(false);
  }

  function turn(index) {
    if (index < 0 || index >= pages.length) return;
    current = index;
    const page = pages[index];
    const number = index + 1;
    $('#number').textContent = number + ' / ' + pages.length;
    $('progress').value = number;
    $('#prev').disabled = index === 0;
    $('#next').disabled = number === pages.length;
    $('#pageTitle').textContent = page.title || '第 ' + number + ' 页';
    $('#caption').textContent = page.caption || '';
    url.searchParams.set('page', number);
    history.replaceState(null, '', url);
    try { localStorage.setItem(key, number); } catch {}
    loadImage();
    if ($('nav').getBoundingClientRect().top < 0) $('nav').scrollIntoView();
  }

  function filter() {
    const query = search.value.trim().toLowerCase();
    let count = 0;
    for (const item of list.children) {
      const index = Number(item.value);
      const page = pages[index];
      item.hidden = !(String(index + 1) === query ||
        (page.title + ' ' + (page.caption || '')).toLowerCase().includes(query));
      if (!item.hidden) count++;
    }
    $('#empty').hidden = count !== 0;
    list.scrollTop = 0;
  }

  function showCatalog() {
    if (!list.children.length) {
      const fragment = document.createDocumentFragment();
      pages.forEach((page, i) => {
        const item = document.createElement('button');
        const number = document.createElement('small');
        item.value = i;
        number.textContent = i + 1;
        item.append(number, page.title || '第 ' + (i + 1) + ' 页');
        fragment.append(item);
      });
      list.append(fragment);
    }
    list.querySelector('[aria-current]')?.removeAttribute('aria-current');
    const selected = list.children[current];
    selected.setAttribute('aria-current', 'page');
    search.value = '';
    filter();
    catalog.showModal();
    selected.scrollIntoView({block:'center'});
  }
  $('#browse').onclick = showCatalog;
  search.oninput = filter;
  search.onkeydown = event => {
    if (event.isComposing || event.key !== 'Enter') return;
    event.preventDefault();
    const exact = list.children[Number(search.value) - 1];
    const target = exact && !exact.hidden ? exact : list.querySelector('button:not([hidden])');
    target?.click();
  };
  list.onclick = event => {
    const item = event.target.closest('button');
    if (!item) return;
    catalog.close();
    if (Number(item.value) !== current) turn(Number(item.value));
  };

  $('#zoom').onclick = picture.onclick = () => {
    const img = picture.firstChild;
    const canvas = $('#canvas');
    viewer.showModal();
    const scale = Math.min(canvas.clientWidth / img.naturalWidth, canvas.clientHeight / img.naturalHeight);
    canvas.style.setProperty('--zoom-width', 2 * scale * img.naturalWidth + 'px');
    canvas.append(img);
    canvas.scrollLeft = (canvas.scrollWidth - canvas.clientWidth) / 2;
    canvas.scrollTop = 0;
  };
  viewer.onclose = () => {
    const img = $('#canvas img');
    if (img && !picture.firstChild) picture.append(img);
  };
  document.querySelectorAll('[data-close]').forEach(button => {
    button.onclick = () => button.closest('dialog').close();
  });
  catalog.onclick = event => {
    if (event.target !== catalog) return;
    const rect = catalog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) catalog.close();
  };
  $('#retry').onclick = loadImage;
  $('#prev').onclick = () => turn(current - 1);
  $('#next').onclick = () => turn(current + 1);
  document.addEventListener('keydown', event => {
    if (!pages.length || catalog.open || viewer.open || event.altKey || event.metaKey ||
        event.ctrlKey || event.shiftKey || event.isComposing) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      turn(current + (event.key === 'ArrowLeft' ? -1 : 1));
    }
  });

  async function openBook() {
    if (!slug || !/^[a-z0-9_-]+$/i.test(slug)) return message('图册地址无效，请返回索引重新选择。');
    try {
      const response = await fetch('data/' + slug + '.json');
      if (!response.ok) throw new Error();
      const book = await response.json();
      if (!Array.isArray(book.pages) || !book.pages.length || !book.pages.every(page => page && typeof page === 'object')) {
        return message('这本图册暂无可阅读的页面。');
      }
      pages = book.pages;
      $('progress').max = pages.length;
      $('#title').textContent = book.title;
      document.title = book.title + ' · 图册索引';
      $('#subtitle').textContent = book.subtitle || '';
      if (/^https:\/\/github\.com\//i.test(book.source)) {
        $('#source').href = book.source;
        $('#source').hidden = false;
      }
      let number = url.searchParams.get('page');
      if (!number) {
        try { number = localStorage.getItem(key); } catch {}
      }
      const start = Number(number);
      $('#status').hidden = true;
      $('main').hidden = false;
      turn(Number.isInteger(start) && start > 0 && start <= pages.length ? start - 1 : 0);
    } catch {
      $('#status').hidden = false;
      $('main').hidden = true;
      message('图册暂时无法打开，请检查链接或稍后重试。', true);
    }
  }
  openBook();
})();
