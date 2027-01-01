/* Artifact-only pages load this shared file without model/filter enhancements. */
(() => {
  if (document.currentScript?.hasAttribute('data-research-only')) return;
/* Use completed sale prices in both approved card structures; keep valid fallbacks. */
(() => {
  const incompleteSale = /\b(?:unsold|not[\s-]+sold|reserve(?:[\s-]+(?:was|is))?[\s-]+not[\s-]+met|reserve[\s-]+unmet|rnm|estimat(?:e|ed|es))\b/i;
  const nonSaleAmount = /\b(?:reserve|estimat(?:e|ed|es))\b/i;
  const amounts = text => {
    const currency = Array.from(text.matchAll(/\$\s*(\d[\d,]*(?:\.\d{1,2})?)/g), match => Number(match[1].replace(/,/g, '')));
    if (currency.length) return currency;
    const plain = text.trim().match(/^(\d[\d,]*(?:\.\d{1,2})?)\s*(?:USD)?\s*(?:\([^)]*\))?$/i);
    return plain ? [Number(plain[1].replace(/,/g, ''))] : [];
  };
  const completedSalePrice = record => {
    const existing = Number(record.dataset.sale);
    const fallback = Number.isFinite(existing) && existing > 0 ? existing : 0;
    const prices = [];
    let rejectedEvidence = false;
    record.querySelectorAll('.aj1-sale-card').forEach(card => {
      rejectedEvidence ||= incompleteSale.test(card.textContent) || nonSaleAmount.test(card.textContent);
      const rejectedContext = node => {
        const scope = node.closest('.aj1-sale-transaction') || card;
        const statuses = Array.from(scope.querySelectorAll('dt'))
          .filter(label => /status|result|outcome/i.test(label.textContent))
          .map(label => label.nextElementSibling?.textContent || '');
        statuses.push(...Array.from(scope.querySelectorAll('p, .sale-status, .auction-result'), item => item.textContent));
        return statuses.some(text => incompleteSale.test(text));
      };
      const collect = (node, value, label) => {
        if (incompleteSale.test(label + ' ' + value) || nonSaleAmount.test(label + ' ' + value) || rejectedContext(node)) return;
        prices.push(...amounts(value).filter(price => Number.isFinite(price) && price > 0));
      };
      card.querySelectorAll('dt').forEach(label => {
        if (!/sale\s+price/i.test(label.textContent)) return;
        const value = label.nextElementSibling;
        if (value?.tagName === 'DD') collect(label, value.textContent, label.textContent);
      });
      card.querySelectorAll('h2, h3, h4').forEach(heading => {
        if (!/sale\s+price/i.test(heading.textContent)) return;
        const values = Array.from(heading.querySelectorAll('strong, .sale-price-value'));
        if (values.length) values.forEach(value => collect(heading, value.textContent, heading.textContent));
        else collect(heading, heading.textContent, heading.textContent);
      });
    });
    return prices.length ? Math.max(...prices) : rejectedEvidence ? 0 : fallback;
  };
  const start = () => {
    if (!document.body.classList.contains('archive-model-page')) return;
    document.querySelectorAll('.artifact-record').forEach(record => {
      record.dataset.sale = String(completedSalePrice(record));
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
/* Reuse the registry control text treatment for a date-search empty state. */
(() => {
  const start = () => {
    const search = document.querySelector('main #dateInput');
    const records = Array.from(document.querySelectorAll('main .registry-item'));
    if (!search || !records.length) return;
    const status = document.createElement('p');
    status.className = 'registry-control-label';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    status.hidden = true;
    const controls = search.closest('.registry-controls');
    (controls?.querySelector('.page-shell') || search.parentElement).append(status);
    const update = () => {
      const empty = search.value.trim() && !records.some(record => !record.hidden && getComputedStyle(record).display !== 'none');
      status.hidden = !empty;
      status.style.display = empty ? '' : 'none';
      status.textContent = empty ? 'No matching records.' : '';
    };
    search.addEventListener('input', () => queueMicrotask(update));
    update();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
/* Portrait information hierarchy. Move existing nodes rather than duplicate research. */
/* Search and sorting for model pages migrated to the approved component structure.
   Air Jordan I keeps its existing dedicated handlers. */
(() => {
  const start = () => {
    if (!document.body.classList.contains('sneaker-record-design')) return;
    const search = document.getElementById('model-search');
    const sort = document.getElementById('model-sort');
    const clear = document.getElementById('model-search-clear');
    const group = document.getElementById('model-records');
    if (!search || !sort || !group) return;
    const records = Array.from(group.querySelectorAll(':scope > .artifact-record'));
    const result = document.createElement('p');
    result.className = 'aj1-search__hint';
    result.setAttribute('role', 'status');
    result.setAttribute('aria-live', 'polite');
    result.hidden = true;
    group.before(result);
    const update = () => {
      const terms = search.value.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
      const reference = search.value.trim().match(/^(?:pair|reference)\s+([a-z]{1,2})$/i);
      records.forEach(record => {
        const matches = reference
          ? record.id.toLowerCase() === 'pair-' + reference[1].toLowerCase()
          : terms.every(term => record.textContent.toLocaleLowerCase().includes(term));
        record.hidden = !matches;
      });
      const ordered = records.slice().sort((a, b) => {
        if (sort.value === 'date') return (a.dataset.date || '9999').localeCompare(b.dataset.date || '9999');
        if (sort.value === 'sale') return Number(b.dataset.sale || 0) - Number(a.dataset.sale || 0);
        if (sort.value === 'photo-matched') {
          const matched = record => /photo.?match/i.test(record.querySelector('.aj1-verification-card .verification-badge')?.textContent || '');
          return Number(matched(b)) - Number(matched(a));
        }
        return (a.dataset.reference || '').localeCompare(b.dataset.reference || '', undefined, { numeric: true });
      });
      ordered.forEach(record => group.append(record));
      const visible = records.filter(record => !record.hidden).length;
      result.hidden = !terms.length;
      result.textContent = visible ? `${visible} of ${records.length} documented examples` : 'No matching records.';
      if (clear) clear.disabled = !search.value;
    };
    search.addEventListener('input', update);
    sort.addEventListener('change', update);
    clear?.addEventListener('click', () => { search.value = ''; search.dispatchEvent(new Event('input', { bubbles: true })); search.focus(); });
    update();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();

(() => {
  const start = () => {
    const portrait = matchMedia('(max-width: 800px) and (orientation: portrait)');
    const changes = [];
    const disclosure = (title, nodes) => {
      if (!nodes.length) return;
      const details = document.createElement('details');
      details.className = 'mja-disclosure portrait-research';
      const summary = document.createElement('summary');
      summary.className = 'mja-disclosure-summary';
      summary.textContent = title;
      const cue = document.createElement('span');
      cue.className = 'mja-disclosure-indicator';
      cue.setAttribute('aria-hidden', 'true');
      summary.append(cue);
      details.append(summary);
      const anchors = nodes.map(node => {
        const anchor = document.createComment('Original research position');
        node.before(anchor);
        return anchor;
      });
      changes.push({ details, nodes, anchors });
    };
    const known = document.querySelector('.season-known');
    const coverage = document.querySelector('.season-coverage');
    if (known && coverage) disclosure('Season Research', [known, coverage]);
    const verification = document.querySelector('.verification-card');
    if (verification) disclosure('Verification Summary', [verification]);
    const methodology = Array.from(document.querySelectorAll('details')).find(item =>
      item.querySelector('summary')?.textContent.includes('Methodology & Identification'));
    let methodologyLink;
    if (methodology) {
      methodology.id ||= 'model-methodology-identification';
      methodologyLink = document.createElement('a');
      methodologyLink.className = 'research-link portrait-methodology-link';
      methodologyLink.href = '#' + methodology.id;
      methodologyLink.textContent = 'Methodology & Identification';
      methodologyLink.addEventListener('click', () => { methodology.open = true; });
    }
    const update = () => changes.forEach(({ details, nodes, anchors }) => {
      if (portrait.matches) {
        anchors[0].after(details);
        nodes.forEach(node => details.append(node));
      } else {
        nodes.forEach((node, i) => anchors[i].after(node));
        details.remove();
      }
    });
    portrait.addEventListener('change', update);
    update();
    const updateMethodology = () => {
      if (!methodologyLink) return;
      if (portrait.matches) methodology.before(methodologyLink);
      else methodologyLink.remove();
    };
    portrait.addEventListener('change', updateMethodology);
    updateMethodology();
    const search = document.querySelector('main input[type="search"], main #dateInput');
    if (search) {
      const controls = search.closest('.archive-controls, .registry-controls, .control-panel') || search.parentElement;
      controls.id ||= 'registry-search';
      const returnLink = document.createElement('a');
      returnLink.className = 'registry-return-search';
      returnLink.href = '#' + controls.id;
      returnLink.textContent = '↑ Back to Search';
      returnLink.setAttribute('aria-hidden', 'true');
      returnLink.tabIndex = -1;
      document.body.append(returnLink);
      const header = document.querySelector('.archive-page-header, .site-header, header');
      const headerBottom = () => {
        if (!header || !['sticky', 'fixed'].includes(getComputedStyle(header).position)) return 0;
        return Math.max(0, header.getBoundingClientRect().bottom);
      };
      let pending = false;
      const updateReturn = () => {
        pending = false;
        // Geometry detects only an area that has passed above the sticky header,
        // never a search area still below the viewport. No filter state is changed.
        let visible = controls.getBoundingClientRect().bottom <= headerBottom();
        if (visible) {
          const box = returnLink.getBoundingClientRect();
          const overlaps = rect => rect.width > 0 && rect.height > 0 &&
            rect.right > box.left - 8 && rect.left < box.right + 8 &&
            rect.bottom > box.top - 8 && rect.top < box.bottom + 8;
          // Yield to ownership cards and existing interactive targets rather than
          // moving or covering their controls, including on narrow phone screens.
          visible = !Array.from(document.querySelectorAll(
            'main .ownership-status-card, main a[href], main button, main input, main select, main summary, footer a[href], footer button'
          )).some(node => getComputedStyle(node).visibility !== 'hidden' && overlaps(node.getBoundingClientRect()));
        }
        returnLink.classList.toggle('is-visible', visible);
        returnLink.setAttribute('aria-hidden', String(!visible));
        returnLink.tabIndex = visible ? 0 : -1;
      };
      const scheduleReturn = () => {
        if (!pending) { pending = true; requestAnimationFrame(updateReturn); }
      };
      returnLink.addEventListener('click', event => {
        event.preventDefault();
        const top = controls.getBoundingClientRect().top + window.scrollY - headerBottom() - 16;
        window.scrollTo({ top: Math.max(0, top), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
        search.focus({ preventScroll: true });
      });
      window.addEventListener('scroll', scheduleReturn, { passive: true });
      window.addEventListener('resize', scheduleReturn, { passive: true });
      window.visualViewport?.addEventListener('resize', scheduleReturn, { passive: true });
      document.addEventListener('toggle', scheduleReturn, true);
      document.addEventListener('input', scheduleReturn);
      document.addEventListener('change', scheduleReturn);
      if ('ResizeObserver' in window) {
        const observer = new ResizeObserver(scheduleReturn);
        observer.observe(controls);
        if (header) observer.observe(header);
      }
      window.addEventListener('load', scheduleReturn, { once: true });
      updateReturn();
    }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();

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

    // Reapply the selected model sort after restoring old node order. Cached order
    // must not override corrected prices; search and season selections stay intact.
    if (saved && document.body.classList.contains('archive-model-page')) {
      main.querySelector('#model-sort, #sort')?.dispatchEvent(new Event('change', { bubbles: true }));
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

})();

/* A single portrait disclosure contains all existing artifact research nodes.
   Restore the exact original nodes and supplemental disclosure states elsewhere. */
(() => {
  const start = () => {
    const portrait = matchMedia('(max-width: 800px) and (orientation: portrait)');
    const groups = Array.from(document.querySelectorAll('main .mja-research-container')).map(container => {
      const heading = container.querySelector('h2, h3, h4');
      if (!heading) return null;
      const nodes = Array.from(container.childNodes);
      const record = container.closest('.artifact-record, .catalog-card, .entry-card, article, .case-file');
      const related = record ? Array.from(record.querySelectorAll('.catalog-related, .archive-related, .aj1-related-research'))
        .filter(node => !container.contains(node) && !node.parentElement.closest('.catalog-related, .archive-related, .aj1-related-research')) : [];
      const details = document.createElement('details');
      details.className = 'mja-disclosure portrait-provenance';
      const summary = document.createElement('summary');
      summary.className = 'mja-disclosure-summary';
      summary.textContent = heading.textContent.trim();
      const indicator = document.createElement('span');
      indicator.className = 'mja-disclosure-indicator';
      indicator.setAttribute('aria-hidden', 'true');
      summary.append(indicator);
      const body = document.createElement('div');
      body.className = 'portrait-provenance__body';
      details.append(summary, body);
      return { container, heading, nodes, related, details, body, headingHidden: heading.hidden, supplemental: [], anchors: [], active: false };
    }).filter(Boolean);
    const update = () => groups.forEach(group => {
      if (portrait.matches === group.active) return;
      const { container, heading, nodes, related, details, body } = group;
      if (portrait.matches) {
        group.anchors = related.map(node => {
          const anchor = document.createComment('Original related research position');
          node.before(anchor);
          return anchor;
        });
        group.supplemental = Array.from(container.querySelectorAll('details')).map(node => ({ node, open: node.open }));
        heading.hidden = true;
        body.append(...nodes, ...related);
        group.supplemental.forEach(({ node }) => { node.open = true; });
        details.open = false;
        container.append(details);
      } else {
        container.replaceChildren(...nodes);
        heading.hidden = group.headingHidden;
        related.forEach((node, index) => group.anchors[index].replaceWith(node));
        group.supplemental.forEach(({ node, open }) => { node.open = open; });
        details.remove();
      }
      group.active = portrait.matches;
    });
    portrait.addEventListener('change', update);
    update();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();

/* Portrait-only stepping follows the visible registry's current DOM order. */
(() => {
  const start = () => {
    const main = document.querySelector('main');
    if (!main) return;
    const body = document.body;
    const selector = body.matches('.archive-model-page') ? '.artifact-record'
      : body.matches('.season-exhibition-page') ? '.season-record-grid'
      : body.matches('.season-page.registry-refinements') ? '.registry-grid > .registry-item' : null;
    if (!selector || main.querySelectorAll(selector).length < 2) return;
    const portrait = matchMedia('(max-width: 700px) and (orientation: portrait)');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const nav = document.createElement('nav');
    nav.className = 'artifact-step-nav';
    nav.setAttribute('aria-label', 'Artifact navigation');
    const buttons = ['Previous', 'Next'].map((label, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'artifact-step-button';
      button.setAttribute('aria-label', label + ' artifact');
      button.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + (index ? 'm6 9 6 6 6-6' : 'm6 15 6-6 6 6') + '"/></svg>';
      nav.append(button);
      return button;
    });
    document.body.append(nav);
    let timer, frame, armed = false, scrollPending = false;
    const focused = () => !!nav.querySelector(':focus-visible');
    const hide = () => {
      clearTimeout(timer);
      if (focused() && portrait.matches) return;
      nav.classList.remove('is-visible');
      nav.inert = true;
      nav.setAttribute('aria-hidden', 'true');
    };
    const show = () => {
      nav.inert = false;
      nav.setAttribute('aria-hidden', 'false');
      nav.classList.add('is-visible');
      clearTimeout(timer);
      if (!focused()) timer = setTimeout(hide, 3000);
    };
    // Yield the full 44px arrow hit area to existing red disclosure controls.
    const updateObstructions = () => {
      if (!portrait.matches) return;
      const controls = Array.from(main.querySelectorAll('summary.mja-disclosure-summary, .ownership-mobile-disclosure > summary')).filter(el => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
      const targets = controls.map(summary => {
        const indicator = summary.querySelector(':scope > .mja-disclosure-indicator');
        const rect = (indicator || summary).getBoundingClientRect();
        const x = indicator ? (rect.left + rect.right) / 2 : rect.right - 35;
        const y = (rect.top + rect.bottom) / 2;
        return { left: x - 22, right: x + 22, top: y - 22, bottom: y + 22 };
      });
      buttons.forEach(button => {
        const rect = button.getBoundingClientRect();
        const overlaps = targets.some(target => rect.left < target.right && rect.right > target.left && rect.top < target.bottom && rect.bottom > target.top);
        const suppressed = overlaps && !button.matches(':focus-visible');
        button.classList.toggle('is-obstructed', suppressed);
        button.inert = suppressed;
      });
    };
    const headerBottom = () => Math.max(0, ...Array.from(document.querySelectorAll('.site-header, .archive-page-header')).map(el => Math.max(0, el.getBoundingClientRect().bottom)));
    const top = el => {
      let y = 0;
      for (let node = el; node; node = node.offsetParent) y += node.offsetTop;
      return y;
    };
    const state = () => {
      const records = Array.from(main.querySelectorAll(selector)).filter(el => !el.closest('[hidden]') && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
      const targets = records.map(el => el.querySelector(':scope > .artifact-record__header, :scope > .catalog-identification') || el);
      const header = headerBottom();
      nav.style.setProperty('--artifact-nav-header-bottom', header + 'px');
      let index = 0;
      targets.forEach((el, i) => { if (top(el) <= scrollY + header + 2) index = i; });
      if (scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 2) index = targets.length - 1;
      const inside = records.length > 1 && top(targets[0]) < scrollY + innerHeight && records[records.length - 1].getBoundingClientRect().bottom > header;
      return { records, targets, header, index, inside };
    };
    const update = () => {
      frame = 0;
      const s = state();
      const active = document.activeElement;
      const keyboardFocus = focused();
      buttons[0].disabled = s.index <= 0;
      buttons[1].disabled = s.index >= s.targets.length - 1;
      if (nav.contains(active) && active.disabled && keyboardFocus) buttons.find(button => !button.disabled)?.focus({ preventScroll: true });
      if (!portrait.matches || !s.inside) hide();
      else if (scrollPending && armed) show();
      updateObstructions();
      scrollPending = false;
    };
    const schedule = scrolling => {
      scrollPending = scrollPending || scrolling;
      if (!frame) frame = requestAnimationFrame(update);
    };
    buttons.forEach((button, direction) => button.addEventListener('click', () => {
      const s = state();
      const target = s.targets[s.index + (direction ? 1 : -1)];
      if (!portrait.matches || !target || button.disabled) return;
      armed = true;
      show();
      window.scrollTo({ top: Math.max(0, top(target) - s.header), behavior: reduced.matches ? 'instant' : 'smooth' });
    }));
    const arm = () => { armed = true; };
    addEventListener('wheel', arm, { passive: true });
    addEventListener('touchmove', arm, { passive: true });
    addEventListener('pointerdown', arm, { passive: true });
    addEventListener('keydown', event => {
      if (!event.target.closest('input, textarea, select, [contenteditable]') && ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(event.key)) arm();
    });
    addEventListener('scroll', () => schedule(true), { passive: true });
    addEventListener('resize', () => schedule(false), { passive: true });
    main.addEventListener('toggle', () => schedule(false), true);
    nav.addEventListener('focusin', () => { if (focused()) show(); });
    nav.addEventListener('focusout', () => { clearTimeout(timer); timer = setTimeout(hide, 3000); });
    portrait.addEventListener('change', () => { armed = false; hide(); schedule(false); });
    new MutationObserver(() => schedule(false)).observe(main, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'style', 'class', 'open'] });
    hide();
    schedule(false);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();

/* Move original ownership nodes into independent native portrait disclosures.
   Restore their exact parents/order outside portrait; no ownership logic changes. */
(() => {
  const start = () => {
    const portrait = matchMedia('(max-width: 700px) and (orientation: portrait)');
    const panels = Array.from(document.querySelectorAll('main .ownership-status-card')).map(card => {
      const kicker = card.querySelector('.ownership-kicker');
      const status = card.querySelector('.ownership-status-row h3');
      return kicker && status ? { card, kicker, status } : null;
    }).filter(Boolean);
    const update = () => panels.forEach(panel => {
      if (portrait.matches && !panel.details) {
        panel.original = Array.from(panel.card.childNodes);
        panel.positions = [panel.kicker, panel.status].map(node => {
          const marker = document.createComment('ownership heading position');
          node.before(marker);
          return { node, marker };
        });
        const details = document.createElement('details');
        details.className = 'ownership-mobile-disclosure';
        const summary = document.createElement('summary');
        summary.append(panel.kicker, panel.status);
        const content = document.createElement('div');
        content.className = 'ownership-mobile-content';
        content.append(...panel.original);
        details.append(summary, content);
        panel.card.append(details);
        panel.card.setAttribute('data-mobile-ownership', '');
        panel.details = details;
      } else if (!portrait.matches && panel.details) {
        panel.positions.forEach(({ node, marker }) => marker.replaceWith(node));
        panel.card.replaceChildren(...panel.original);
        panel.card.removeAttribute('data-mobile-ownership');
        panel.details = null;
      }
    });
    portrait.addEventListener('change', update);
    update();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
