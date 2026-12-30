/* Restore only local registry UI state; existing filter/sort code remains authoritative. */
(() => {
  const start = () => {
    const main = document.querySelector('main');
    if (!main) return;
    const key = 'mja:registry-state:v1:' + location.pathname;
    const fields = Array.from(main.querySelectorAll('input[type="search"], input[type="text"], input:not([type]), select, input[type="checkbox"], input[type="radio"]'));
    const filters = Array.from(main.querySelectorAll('[data-season-filter]'));
    const sortButton = document.getElementById('sortToggle');
    const groups = Array.from(new Set(main.querySelectorAll('.registry-grid, .artifact-records, #aj1-records')));
    let sortClicks = 0;
    let restoring = true;
    let saved = null;
    let departure = null;
    const itemKey = element => element.id || element.getAttribute('href') || element.dataset.reference || '';
    try { saved = JSON.parse(sessionStorage.getItem(key) || 'null'); } catch (_) { /* Storage is optional. */ }

    const snapshot = () => ({
      fields: fields.map(field => ({ id: field.id, value: field.value, checked: field.checked })),
      season: filters.find(button => button.getAttribute('aria-pressed') === 'true')?.dataset.seasonFilter || null,
      sortClicks: sortClicks % 2,
      order: groups.map(group => Array.from(group.children).map(itemKey)),
      scroll: window.scrollY,
      departure
    });
    const save = () => {
      if (restoring) return;
      try { sessionStorage.setItem(key, JSON.stringify(snapshot())); } catch (_) { /* Browsing still works without storage. */ }
    };
    fields.forEach(field => {
      field.addEventListener('input', save);
      field.addEventListener('change', save);
    });
    main.addEventListener('click', event => {
      const link = event.target.closest('a[href]');
      if (link && link.closest('.registry-grid, .artifact-record') &&
          link.origin === location.origin && link.pathname !== location.pathname &&
          !link.hasAttribute('download') && link.target !== '_blank') {
        departure = link.pathname;
      }
      if (sortButton && event.target.closest('#sortToggle') === sortButton) sortClicks += 1;
      // Let each page's own filter/sort handler finish before taking the snapshot.
      queueMicrotask(save);
    });
    window.addEventListener('pagehide', save);
    document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

    if (saved && Array.isArray(saved.fields)) {
      saved.fields.forEach((state, index) => {
        const field = fields.find(item => state.id && item.id === state.id) || fields[index];
        if (!field) return;
        field.value = state.value;
        if (field.type === 'checkbox' || field.type === 'radio') field.checked = !!state.checked;
        field.dispatchEvent(new Event('input', { bubbles: true }));
        field.dispatchEvent(new Event('change', { bubbles: true }));
      });
      const activeFilter = filters.find(button => button.dataset.seasonFilter === saved.season);
      if (activeFilter) activeFilter.dispatchEvent(new CustomEvent('click', {
        bubbles: true,
        cancelable: true,
        detail: { registryStateRestore: true }
      }));
      if (sortButton && saved.sortClicks === 1) {
        sortButton.click();
        sortClicks = 1;
      }
      if (Array.isArray(saved.order)) {
        saved.order.forEach((order, index) => {
          const group = groups[index];
          if (!group || !Array.isArray(order)) return;
          const children = new Map(Array.from(group.children).map(child => [itemKey(child), child]));
          order.forEach(id => { if (id && children.has(id)) group.appendChild(children.get(id)); });
        });
      }
    }

    const revealHashRecord = () => {
      let id;
      try { id = decodeURIComponent(location.hash.slice(1)); } catch (_) { return false; }
      const target = id && document.getElementById(id);
      if (!target || !target.classList.contains('artifact-record')) return false;
      if (getComputedStyle(target).display === 'none' || target.hidden) {
        filters.find(button => button.dataset.seasonFilter === 'all')?.click();
        fields.filter(field => field.matches('input[type="search"], input[type="text"], input:not([type])')).forEach(field => {
          field.value = '';
          field.dispatchEvent(new Event('input', { bubbles: true }));
        });
      }
      target.scrollIntoView({ block: 'start' });
      return true;
    };
    const navigationType = performance.getEntriesByType('navigation')[0]?.type;
    let returningFromRecord = false;
    try {
      const previous = new URL(document.referrer);
      returningFromRecord = previous.origin === location.origin &&
        saved?.departure === previous.pathname;
    } catch (_) { /* A direct visit may have no referrer. */ }
    const restoreScroll = navigationType === 'back_forward' ||
      navigationType === 'reload' || returningFromRecord;
    const position = () => requestAnimationFrame(() => requestAnimationFrame(() => {
      if (!revealHashRecord() && restoreScroll && !location.hash && saved && Number.isFinite(saved.scroll)) {
        window.scrollTo(0, Math.max(0, saved.scroll));
      }
    }));
    restoring = false;
    if (document.readyState === 'complete') position();
    else window.addEventListener('load', position, { once: true });
    window.addEventListener('hashchange', revealHashRecord);
    // A bfcache return already retains the exact DOM, filter state and scroll.
    window.addEventListener('pageshow', event => { if (!event.persisted) position(); });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();


/* Passive artifact gallery position cues; native swipe, scroll and image links are retained. */
(() => {
  const start = () => {
    document.querySelectorAll('.entry-image-media .carousel-track').forEach(track => {
      const media = track.closest('.entry-image-media');
      const dots = media.querySelector('.carousel-dots');
      if (!dots) return;
      const slides = Array.from(track.querySelectorAll('.carousel-slide'));
      if (slides.length < 2) { dots.hidden = true; return; }
      // Put the existing decorative cues beneath the media, outside any fixed image frame.
      media.after(dots);
      let pending = false;
      const update = () => {
        pending = false;
        const position = Math.max(0, Math.round(track.scrollLeft / (track.clientWidth || 1)));
        Array.from(dots.children).forEach((dot, index) => dot.classList.toggle('is-active', index === position));
      };
      track.addEventListener('scroll', () => {
        if (!pending) { pending = true; requestAnimationFrame(update); }
      }, { passive: true });
      window.addEventListener('resize', update, { passive: true });
      update();
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
