(function () {
  const BASE_URL = document.body.getAttribute('data-base-url') || '/';
  const SEARCH_INDEX_URL = document.body.getAttribute('data-search-index') || ((BASE_URL.endsWith('/') ? BASE_URL : BASE_URL + '/') + 'search-index.json');
  const PAGE_LANG = document.body.getAttribute('data-lang') || 'zh';

  // 0. 手动切换语言时持久化偏好（高于首次浏览器语言自动检测）
  document.querySelectorAll('[data-switch-lang]').forEach(function (el) {
    el.addEventListener('click', function () {
      var target = el.getAttribute('data-switch-lang');
      if (target === 'zh' || target === 'en') {
        localStorage.setItem('goproxy-docs-lang', target);
      }
    });
  });

  // 1. 多主题切换（晴空 / 暗夜 / 深海 / 暖纸）
  const THEME_NAMES = PAGE_LANG === 'en'
    ? { light: 'Light', dark: 'Dark', ocean: 'Ocean', sepia: 'Sepia' }
    : { light: '晴空', dark: '暗夜', ocean: '深海', sepia: '暖纸' };
  const themeBtn = document.getElementById('themeMenuBtn');
  const themePopover = document.getElementById('themePopover');
  const themeLabel = document.getElementById('currentThemeLabel');

  function applyTheme(theme) {
    if (!THEME_NAMES[theme]) theme = 'light';
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('goproxy-docs-theme', theme);
    if (themeLabel) themeLabel.textContent = THEME_NAMES[theme];
    document.querySelectorAll('[data-set-theme]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-set-theme') === theme);
    });
  }

  applyTheme(document.documentElement.getAttribute('data-theme') || 'light');

  if (themeBtn && themePopover) {
    themeBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      const open = themePopover.classList.toggle('open');
      themeBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    document.querySelectorAll('[data-set-theme]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyTheme(btn.getAttribute('data-set-theme'));
        themePopover.classList.remove('open');
        themeBtn.setAttribute('aria-expanded', 'false');
      });
    });
    document.addEventListener('click', function (e) {
      if (!themePopover.contains(e.target) && e.target !== themeBtn) {
        themePopover.classList.remove('open');
        themeBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // 2. 移动端抽屉菜单
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const sidebar = document.getElementById('sidebar');
  const sidebarBackdrop = document.getElementById('sidebarBackdrop');
  if (mobileMenuBtn && sidebar && sidebarBackdrop) {
    const closeDrawer = function () {
      sidebar.classList.remove('open');
      sidebarBackdrop.classList.remove('open');
    };
    mobileMenuBtn.addEventListener('click', function () {
      sidebar.classList.toggle('open');
      sidebarBackdrop.classList.toggle('open');
    });
    sidebarBackdrop.addEventListener('click', closeDrawer);
  }

  // 3. 阅读进度条 + 返回顶部 + 右侧大纲滚动联动
  const progressBar = document.getElementById('readProgress');
  const backTopBtn = document.getElementById('backTopBtn');
  const tocLinks = Array.from(document.querySelectorAll('[data-toc-link]'));
  const headings = tocLinks
    .map(function (a) { return document.getElementById(a.getAttribute('data-toc-link')); })
    .filter(Boolean);

  function onScroll() {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    if (progressBar) {
      const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
      progressBar.style.width = pct + '%';
    }
    if (backTopBtn) {
      backTopBtn.classList.toggle('show', scrollTop > 360);
    }
    if (headings.length > 0) {
      let activeId = headings[0].id;
      for (let i = 0; i < headings.length; i++) {
        if (headings[i].getBoundingClientRect().top <= 110) {
          activeId = headings[i].id;
        } else {
          break;
        }
      }
      tocLinks.forEach(function (a) {
        a.classList.toggle('active', a.getAttribute('data-toc-link') === activeId);
      });
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  if (backTopBtn) {
    backTopBtn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // 4. 代码块一键复制
  const COPY_IDLE = PAGE_LANG === 'en' ? 'Copy' : '复制';
  const COPY_DONE = PAGE_LANG === 'en' ? 'Copied' : '已复制';
  document.querySelectorAll('[data-copy-code]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const card = btn.closest('.code-card');
      const codeEl = card && card.querySelector('pre code');
      if (!codeEl) return;
      navigator.clipboard.writeText(codeEl.innerText).then(function () {
        btn.textContent = COPY_DONE;
        btn.classList.add('copied');
        setTimeout(function () {
          btn.textContent = COPY_IDLE;
          btn.classList.remove('copied');
        }, 1600);
      });
    });
  });

  // 5. 架构图灯箱放大
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxClose = document.getElementById('lightboxClose');

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove('open');
    lightbox.setAttribute('aria-hidden', 'true');
  }

  document.querySelectorAll('img[data-zoomable="true"]').forEach(function (img) {
    img.addEventListener('click', function () {
      if (!lightbox || !lightboxImg) return;
      lightboxImg.src = img.src;
      lightboxImg.alt = img.alt || '';
      lightbox.classList.add('open');
      lightbox.setAttribute('aria-hidden', 'false');
    });
  });
  if (lightbox) {
    lightbox.addEventListener('click', closeLightbox);
  }
  if (lightboxClose) {
    lightboxClose.addEventListener('click', closeLightbox);
  }

  // 6. 全局参数优先搜索（Cmd+K / Ctrl+K / /）
  const searchModal = document.getElementById('searchModal');
  const searchInput = document.getElementById('searchInput');
  const searchResults = document.getElementById('searchResults');
  const searchClearBtn = document.getElementById('searchClearBtn');

  let searchIndex = null;
  let activeHitIdx = 0;

  async function ensureIndex() {
    if (searchIndex) return searchIndex;
    const resp = await fetch(SEARCH_INDEX_URL);
    searchIndex = await resp.json();
    return searchIndex;
  }

  function escapeHTML(str) {
    return str.replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function highlightText(text, terms) {
    let out = escapeHTML(text);
    terms.forEach(function (term) {
      if (!term) return;
      const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      out = out.replace(new RegExp('(' + escaped + ')', 'ig'), '<mark>$1</mark>');
    });
    return out;
  }

  function openSearch(prefill) {
    if (!searchModal || !searchInput) return;
    searchModal.classList.add('open');
    searchModal.setAttribute('aria-hidden', 'false');
    ensureIndex().then(function () {
      if (typeof prefill === 'string' && prefill) {
        searchInput.value = prefill;
      }
      runSearch(searchInput.value);
    });
    setTimeout(function () {
      searchInput.focus();
      searchInput.select();
    }, 20);
  }

  function closeSearch() {
    if (!searchModal) return;
    searchModal.classList.remove('open');
    searchModal.setAttribute('aria-hidden', 'true');
  }

  function runSearch(rawQuery) {
    if (!searchResults) return;
    const q = (rawQuery || '').trim();
    if (searchClearBtn) searchClearBtn.hidden = !q;

    if (!q) {
      searchResults.innerHTML = '<div class="search-empty">输入关键词或参数开始检索，支持参数名优先匹配。</div>';
      return;
    }
    if (!searchIndex) {
      searchResults.innerHTML = '<div class="search-empty">正在加载搜索索引...</div>';
      return;
    }

    const qLower = q.toLowerCase();
    const terms = qLower.split(/\s+/).filter(Boolean);

    const scored = [];
    for (let i = 0; i < searchIndex.length; i++) {
      const item = searchIndex[i];
      const titleL = (item.sectionTitle || '').toLowerCase();
      const pageL = (item.pageTitle || '').toLowerCase();
      const contentL = (item.content || '').toLowerCase();
      const flags = item.flags || [];

      let score = 0;
      let matchedFlags = [];

      // 参数精确/前缀命中权重最高
      for (let f = 0; f < flags.length; f++) {
        const fl = flags[f].toLowerCase();
        if (fl === qLower) {
          score += 120;
          matchedFlags.push(flags[f]);
        } else if (fl.indexOf(qLower) !== -1) {
          score += 70;
          matchedFlags.push(flags[f]);
        }
      }

      // 标题命中
      if (titleL.indexOf(qLower) !== -1) score += 60;
      if (pageL.indexOf(qLower) !== -1) score += 30;

      // 多词匹配正文
      let allTermsHit = true;
      for (let t = 0; t < terms.length; t++) {
        const term = terms[t];
        const hit = titleL.indexOf(term) !== -1 || pageL.indexOf(term) !== -1 || contentL.indexOf(term) !== -1 ||
          flags.some(function (fl) { return fl.toLowerCase().indexOf(term) !== -1; });
        if (!hit) {
          allTermsHit = false;
          break;
        }
        if (contentL.indexOf(term) !== -1) score += 15;
      }

      if (score > 0 && allTermsHit) {
        scored.push({ item: item, score: score, matchedFlags: matchedFlags });
      }
    }

    scored.sort(function (a, b) { return b.score - a.score; });
    const top = scored.slice(0, 18);

    if (top.length === 0) {
      searchResults.innerHTML = '<div class="search-empty">未找到与「' + escapeHTML(q) + '」相关的内容</div>';
      return;
    }

    activeHitIdx = 0;
    searchResults.innerHTML = top.map(function (entry, idx) {
      const it = entry.item;
      const flagsHTML = entry.matchedFlags.length > 0
        ? '<div class="search-hit-flags">' + entry.matchedFlags.slice(0, 5).map(function (f) {
            return '<span class="search-hit-flag">' + escapeHTML(f) + '</span>';
          }).join('') + '</div>'
        : '';
      const headingText = it.pageTitle === it.sectionTitle
        ? it.pageTitle
        : it.pageTitle + ' › ' + it.sectionTitle;

      return '<a class="search-hit' + (idx === 0 ? ' active' : '') + '" href="' + escapeHTML(it.url) + '" data-hit-idx="' + idx + '">' +
        '<div class="search-hit-top">' +
          '<span class="search-hit-group">' + escapeHTML(it.group) + '</span>' +
          '<span class="search-hit-title">' + highlightText(headingText, terms) + '</span>' +
        '</div>' +
        '<div class="search-hit-snippet">' + highlightText(it.content || '', terms) + '</div>' +
        flagsHTML +
      '</a>';
    }).join('');
  }

  document.getElementById('openSearchBtn')?.addEventListener('click', function () { openSearch(''); });
  document.querySelectorAll('[data-open-search]').forEach(function (el) {
    el.addEventListener('click', function () { openSearch(''); });
  });
  document.querySelectorAll('[data-search-flag]').forEach(function (el) {
    el.addEventListener('click', function () { openSearch(el.getAttribute('data-search-flag')); });
  });
  document.querySelectorAll('[data-close-search]').forEach(function (el) {
    el.addEventListener('click', closeSearch);
  });
  searchClearBtn?.addEventListener('click', function () {
    searchInput.value = '';
    runSearch('');
    searchInput.focus();
  });
  searchInput?.addEventListener('input', function () {
    runSearch(searchInput.value);
  });

  // 键盘快捷键
  document.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (searchModal.classList.contains('open')) closeSearch();
      else openSearch('');
      return;
    }
    if (e.key === 'Escape') {
      closeSearch();
      closeLightbox();
      return;
    }
    if (!searchModal || !searchModal.classList.contains('open')) return;
    const hits = Array.from(searchResults.querySelectorAll('.search-hit'));
    if (hits.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      activeHitIdx = (activeHitIdx + 1) % hits.length;
      hits.forEach(function (h, i) { h.classList.toggle('active', i === activeHitIdx); });
      hits[activeHitIdx].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      activeHitIdx = (activeHitIdx - 1 + hits.length) % hits.length;
      hits.forEach(function (h, i) { h.classList.toggle('active', i === activeHitIdx); });
      hits[activeHitIdx].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') {
      e.preventDefault();
      hits[activeHitIdx].click();
      closeSearch();
    }
  });

  // 锚点跳转后视觉微闪提示
  if (location.hash) {
    const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (target) {
      target.classList.add('anchor-flash');
    }
  }
})();
