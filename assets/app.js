/* 별아리 | 별거 아닌 리뷰 — 쿠팡파트너스 추천템 모아보기
 * 상품 데이터: data/products.json  (11번 이후 상품은 이 파일에 이어 붙이면 됩니다)
 */
(function () {
  'use strict';

  var DATA_URL = 'data/products.json';
  var SORT_KEY = 'byeolari-sort-v1';
  var ALL = '전체';
  var NUM_RE = /^#?\s*0*(\d{1,3})\s*번?$/;

  var state = {
    products: [],
    categories: [],
    query: '',
    category: ALL,
    sort: 'desc',
    targetId: null,
    loaded: false
  };

  var els = {
    form: document.getElementById('search-form'),
    input: document.getElementById('search-input'),
    clear: document.getElementById('search-clear'),
    chips: document.getElementById('category-chips'),
    count: document.getElementById('result-count'),
    sortBtns: Array.prototype.slice.call(document.querySelectorAll('.sort-btn')),
    list: document.getElementById('product-list'),
    empty: document.getElementById('empty-state'),
    error: document.getElementById('load-error'),
    retry: document.getElementById('retry-load'),
    reset: document.getElementById('reset-filters'),
    toTop: document.getElementById('to-top'),
    live: document.getElementById('live-region'),
    sticky: document.getElementById('search-sticky'),
    title: document.querySelector('.site-title')
  };

  var ICONS = {
    cart: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5.5 8.5h13l-1 11h-11z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 8.5V7a3 3 0 0 1 6 0v1.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    play: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10.2 8.4v7.2l5.8-3.6z" fill="currentColor"/></svg>',
    bag: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5.5 8.5h13l-1 11h-11z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 8.5V7a3 3 0 0 1 6 0v1.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="14" r="1.6" fill="currentColor"/></svg>'
  };

  /* ── helpers ─────────────────────────────────────── */

  function svg(markup) {
    var tpl = document.createElement('template');
    tpl.innerHTML = markup.trim();
    return tpl.content.firstChild;
  }

  function spanText(text, className) {
    var s = document.createElement('span');
    if (className) s.className = className;
    s.textContent = text;
    return s;
  }

  function isSafeUrl(u) {
    return typeof u === 'string' && /^https:\/\//.test(u);
  }

  function norm(s) {
    return String(s)
      .normalize('NFC')
      .toLowerCase()
      .replace(/[\u00b7\u318d\u2027\u30fb]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function prefersReduced() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  var liveTimer = null;
  function announce(message, delay) {
    if (!els.live) return;
    if (liveTimer) clearTimeout(liveTimer);
    liveTimer = setTimeout(function () {
      liveTimer = null;
      els.live.textContent = '';
      setTimeout(function () { els.live.textContent = message; }, 40);
    }, delay || 40);
  }

  /* ── URL / 상태 ──────────────────────────────────── */

  function numericQueryId() {
    var m = state.query.trim().match(NUM_RE);
    if (!m) return null;
    var id = parseInt(m[1], 10);
    for (var i = 0; i < state.products.length; i++) {
      if (state.products[i].id === id) return id;
    }
    return null;
  }

  function hashTargetId() {
    var raw = location.hash.replace(/^#\/?/, '').trim();
    if (!raw) return null;
    var decoded = raw;
    try { decoded = decodeURIComponent(raw); } catch (e) { /* keep raw */ }
    var m = decoded.match(/^(?:item[-_]?)?0*(\d{1,3})$/i);
    if (!m) return null;
    var id = parseInt(m[1], 10);
    for (var i = 0; i < state.products.length; i++) {
      if (state.products[i].id === id) return id;
    }
    return null;
  }

  function syncTargetFromQuery() {
    var nid = numericQueryId();
    state.targetId = nid !== null ? nid : hashTargetId();
  }

  function initStateFromUrl() {
    var params = new URLSearchParams(location.search);
    var q = params.get('q');
    if (q !== null) {
      state.query = q;
      els.input.value = q;
    }
    var cat = params.get('cat');
    if (cat && state.categories.indexOf(cat) !== -1) state.category = cat;

    var sortParam = params.get('sort');
    if (sortParam === 'asc' || sortParam === 'desc') {
      state.sort = sortParam;
    } else {
      try {
        var saved = localStorage.getItem(SORT_KEY);
        if (saved === 'asc' || saved === 'desc') state.sort = saved;
      } catch (e) { /* storage unavailable */ }
    }

    if (numericQueryId() !== null) state.category = ALL;

    var hid = hashTargetId();
    if (hid !== null && state.category !== ALL) {
      var hit = state.products.filter(function (p) { return p.id === hid; })[0];
      if (hit && hit.category !== state.category) state.category = ALL;
    }

    syncTargetFromQuery();
  }

  /* ── 필터 / 정렬 ─────────────────────────────────── */

  function getFiltered() {
    var q = state.query.trim();
    var list = state.products.slice();
    var numericId = null;

    var m = q.match(NUM_RE);
    if (m) {
      var id = parseInt(m[1], 10);
      var hit = state.products.filter(function (p) { return p.id === id; })[0];
      if (hit) {
        list = [hit];
        numericId = id;
      }
    }

    if (state.category !== ALL) {
      list = list.filter(function (p) { return p.category === state.category; });
    }

    if (numericId === null && q) {
      var tokens = norm(q).split(' ').filter(Boolean);
      list = list.filter(function (p) {
        var hay = norm(p.name + ' ' + p.category + ' ' + p.reason);
        return tokens.every(function (t) { return hay.indexOf(t) !== -1; });
      });
    }

    list.sort(function (a, b) {
      return state.sort === 'asc' ? a.id - b.id : b.id - a.id;
    });

    return { list: list, numericId: numericId };
  }

  /* ── 렌더 ────────────────────────────────────────── */

  function buildCard(p) {
    var isTarget = state.targetId === p.id;

    var li = document.createElement('li');
    li.className = 'product-item' + (isTarget ? ' is-target' : '');
    li.id = 'item-' + p.id;
    li.dataset.id = String(p.id);

    var article = document.createElement('article');
    article.className = 'card';
    article.setAttribute('aria-labelledby', 'item-' + p.id + '-name');

    // 이미지 영역
    var media = document.createElement('div');
    media.className = 'card-media';

    var frame = document.createElement('div');
    frame.className = 'thumb-frame';

    var fallback = document.createElement('div');
    fallback.className = 'thumb-fallback';
    fallback.hidden = true;
    fallback.setAttribute('role', 'img');
    fallback.setAttribute('aria-label', p.id + '번 ' + p.name + ' 이미지 준비 중');
    fallback.appendChild(svg(ICONS.bag));
    var fbText = spanText('이미지 준비 중');
    fbText.setAttribute('aria-hidden', 'true');
    fallback.appendChild(fbText);

    var img = document.createElement('img');
    img.className = 'thumb-img';
    img.alt = p.id + '번 ' + p.name + ' 상품 썸네일';
    img.width = 480;
    img.height = 360;
    img.loading = 'lazy';
    img.decoding = 'async';
    img.referrerPolicy = 'no-referrer';

    var showFallback = function () {
      if (img.parentNode) img.parentNode.removeChild(img);
      fallback.hidden = false;
    };
    img.addEventListener('load', function () {
      // YouTube가 없는 영상에 돌려주는 120x90 안내 이미지는 썸네일로 쓰지 않는다
      if (img.naturalWidth > 0 && img.naturalWidth < 200) {
        showFallback();
        return;
      }
      img.classList.add('is-loaded');
    }, { once: true });
    img.addEventListener('error', showFallback, { once: true });
    img.src = p.thumbnailUrl;
    if (img.complete) {
      if (img.naturalWidth >= 200) img.classList.add('is-loaded');
      else if (img.naturalWidth > 0) showFallback();
    }

    frame.appendChild(img);
    frame.appendChild(fallback);

    var badge = document.createElement('span');
    badge.className = 'badge';
    badge.setAttribute('aria-hidden', 'true');
    badge.appendChild(document.createTextNode(String(p.id)));
    badge.appendChild(spanText('번', 'badge-unit'));

    var tag = document.createElement('span');
    tag.className = 'cat-tag';
    tag.textContent = p.category;

    media.appendChild(frame);
    media.appendChild(badge);
    media.appendChild(tag);

    // 본문
    var body = document.createElement('div');
    body.className = 'card-body';

    var h2 = document.createElement('h2');
    h2.className = 'card-name';
    h2.id = 'item-' + p.id + '-name';
    h2.appendChild(spanText(p.id + '번 ', 'sr-only'));
    h2.appendChild(document.createTextNode(p.name));

    var reason = document.createElement('p');
    reason.className = 'card-reason';
    reason.textContent = p.reason;

    var actions = document.createElement('div');
    actions.className = 'card-actions';

    var coupang = document.createElement('a');
    coupang.className = 'btn btn-primary';
    coupang.href = isSafeUrl(p.coupangUrl) ? p.coupangUrl : '#';
    coupang.target = '_blank';
    coupang.rel = 'noopener noreferrer sponsored';
    coupang.setAttribute('aria-label', p.id + '번 ' + p.name + ' 쿠팡에서 보기 (새 창)');
    coupang.appendChild(svg(ICONS.cart));
    coupang.appendChild(spanText('쿠팡에서 보기'));

    actions.appendChild(coupang);

    // 쇼츠 영상 주소가 아직 없으면(빈 값) 버튼을 숨기고 쿠팡 버튼만 꽉 차게 표시한다
    if (isSafeUrl(p.youtubeUrl)) {
      var shorts = document.createElement('a');
      shorts.className = 'btn btn-secondary';
      shorts.href = p.youtubeUrl;
      shorts.target = '_blank';
      shorts.rel = 'noopener noreferrer';
      shorts.setAttribute('aria-label', p.id + '번 ' + p.name + ' 쇼츠 영상 보기 (새 창)');
      shorts.appendChild(svg(ICONS.play));
      shorts.appendChild(spanText('쇼츠 영상 보기'));
      actions.appendChild(shorts);
    } else {
      actions.classList.add('is-single');
    }

    body.appendChild(h2);
    body.appendChild(reason);
    body.appendChild(actions);

    article.appendChild(media);
    article.appendChild(body);
    li.appendChild(article);
    return li;
  }

  function buildChips() {
    var frag = document.createDocumentFragment();
    state.categories.forEach(function (c) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.dataset.category = c;
      b.textContent = c;
      b.setAttribute('aria-pressed', c === state.category ? 'true' : 'false');
      b.addEventListener('click', function () {
        state.category = c;
        if (numericQueryId() !== null) {
          state.query = '';
          els.input.value = '';
        }
        syncTargetFromQuery();
        render();
        var n = els.list.children.length;
        announce(c + ' 카테고리, ' + (n ? n + '개 상품' : '상품 없음'));
      });
      frag.appendChild(b);
    });
    els.chips.replaceChildren(frag);
  }

  function render() {
    if (!state.loaded) return;
    var result = getFiltered();
    var list = result.list;

    var frag = document.createDocumentFragment();
    list.forEach(function (p) { frag.appendChild(buildCard(p)); });
    els.list.replaceChildren(frag);

    els.list.hidden = list.length === 0;
    els.empty.hidden = list.length !== 0;

    var total = state.products.length;
    var countText;
    if (result.numericId !== null && list.length === 1) {
      countText = result.numericId + '번 상품을 찾았어요';
    } else if (!state.query.trim() && state.category === ALL) {
      countText = '전체 ' + total + '개 상품';
    } else {
      countText = list.length + '개 표시 (전체 ' + total + '개)';
    }
    els.count.textContent = countText;

    Array.prototype.forEach.call(els.chips.querySelectorAll('.chip'), function (b) {
      b.setAttribute('aria-pressed', b.dataset.category === state.category ? 'true' : 'false');
    });
    els.sortBtns.forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.sort === state.sort));
    });
    els.clear.hidden = els.input.value.length === 0;

    updateScrollUi();
  }

  function scrollToTarget(id) {
    var el = document.getElementById('item-' + id);
    if (!el) return;
    requestAnimationFrame(function () {
      el.scrollIntoView({ behavior: prefersReduced() ? 'auto' : 'smooth', block: 'start' });
    });
  }

  /* ── 스크롤 UI ───────────────────────────────────── */

  var scrollTicking = false;
  function updateScrollUi() {
    var y = window.scrollY || document.documentElement.scrollTop || 0;
    if (els.toTop) els.toTop.hidden = y < 600;
    if (els.sticky) {
      var stuck = y > 10 && els.sticky.getBoundingClientRect().top <= 0.5;
      els.sticky.classList.toggle('is-stuck', stuck);
    }
  }
  function onScroll() {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(function () {
      scrollTicking = false;
      updateScrollUi();
    });
  }

  /* ── 이벤트 ──────────────────────────────────────── */

  function bindEvents() {
    els.form.addEventListener('submit', function (e) {
      e.preventDefault();
      var first = els.list.querySelector('.product-item');
      if (!first) return;
      if (els.input.value.trim()) els.input.blur();
      first.scrollIntoView({ behavior: prefersReduced() ? 'auto' : 'smooth', block: 'start' });
      var id = first.dataset.id;
      if (id) announce(id + '번 상품으로 이동했어요');
    });

    els.input.addEventListener('input', function () {
      state.query = els.input.value;
      if (numericQueryId() !== null && state.category !== ALL) state.category = ALL;
      syncTargetFromQuery();
      render();
      var n = els.list.children.length;
      announce(state.query.trim() ? (n ? '검색 결과 ' + n + '개' : '검색 결과가 없어요') : '전체 ' + state.products.length + '개 상품', 450);
    });

    els.clear.addEventListener('click', function () {
      els.input.value = '';
      state.query = '';
      syncTargetFromQuery();
      render();
      els.input.focus();
      var n = els.list.children.length;
      announce(n ? n + '개 상품' : '검색어를 지웠어요');
    });

    els.sortBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.sort = btn.dataset.sort === 'asc' ? 'asc' : 'desc';
        try { localStorage.setItem(SORT_KEY, state.sort); } catch (e) { /* ignore */ }
        render();
        announce(state.sort === 'asc' ? '번호순, 1번부터 정렬했어요' : '최신순, 큰 번호부터 정렬했어요');
      });
    });

    els.reset.addEventListener('click', function () {
      state.query = '';
      state.category = ALL;
      els.input.value = '';
      if (location.hash) history.replaceState(null, '', location.pathname + location.search);
      syncTargetFromQuery();
      render();
      els.input.focus();
      announce('전체 ' + state.products.length + '개 상품을 보여드려요');
    });

    els.retry.addEventListener('click', load);

    window.addEventListener('hashchange', function () {
      syncTargetFromQuery();
      render();
      if (state.targetId !== null) {
        scrollToTarget(state.targetId);
        announce(state.targetId + '번 상품을 찾았어요');
      }
    });

    window.addEventListener('scroll', onScroll, { passive: true });

    els.toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: prefersReduced() ? 'auto' : 'smooth' });
      if (els.title) els.title.focus({ preventScroll: true });
    });
  }

  /* ── 데이터 로드 ─────────────────────────────────── */

  function validateProduct(p) {
    return p && typeof p === 'object'
      && Number.isInteger(Number(p.id))
      && typeof p.name === 'string' && p.name.trim() !== ''
      && typeof p.category === 'string' && p.category.trim() !== ''
      && typeof p.reason === 'string' && p.reason.trim() !== ''
      && isSafeUrl(p.coupangUrl) && isSafeUrl(p.thumbnailUrl)
      && (p.youtubeUrl == null || p.youtubeUrl === '' || isSafeUrl(p.youtubeUrl));
  }

  var isLoading = false;
  function load() {
    if (isLoading) return;
    isLoading = true;
    els.error.hidden = true;
    els.count.textContent = '불러오는 중…';

    fetch(DATA_URL, { cache: 'no-cache' })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        var products = Array.isArray(data) ? data : (data && data.products);
        if (!Array.isArray(products)) throw new Error('bad data');
        var clean = products.filter(validateProduct).map(function (p) {
          return {
            id: Number(p.id),
            name: String(p.name).trim(),
            category: String(p.category).trim(),
            reason: String(p.reason).trim(),
            coupangUrl: p.coupangUrl,
            thumbnailUrl: p.thumbnailUrl,
            youtubeUrl: isSafeUrl(p.youtubeUrl) ? p.youtubeUrl : ''
          };
        }).sort(function (a, b) { return a.id - b.id; });
        if (clean.length === 0) throw new Error('no products');

        state.products = clean;
        var cats = [ALL];
        clean.forEach(function (p) {
          if (cats.indexOf(p.category) === -1) cats.push(p.category);
        });
        state.categories = cats;
        state.loaded = true;

        initStateFromUrl();
        buildChips();
        render();

        if (state.targetId !== null) {
          scrollToTarget(state.targetId);
          announce(state.targetId + '번 상품을 찾았어요');
        } else {
          announce('상품 ' + clean.length + '개를 불러왔어요');
        }
      })
      .catch(function () {
        state.loaded = false;
        els.list.hidden = true;
        els.empty.hidden = true;
        els.error.hidden = false;
        els.count.textContent = '상품을 불러오지 못했어요';
      })
      .then(function () {
        isLoading = false;
      });
  }

  bindEvents();
  load();
})();
