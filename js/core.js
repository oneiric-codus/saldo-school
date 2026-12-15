/* =========================================================
   «Сальдо» — общее ядро для всех страниц:
   безопасный localStorage, валюта и цены, шапка, анимации,
   делегирование кнопок «Оформить» / «Консультация» / «Подбор».
   ========================================================= */
(function () {
  'use strict';
  var D = window.SALDO_DATA;
  var Saldo = window.Saldo = window.Saldo || {};
  document.documentElement.classList.add('js');

  /* ---------- localStorage: всегда через try/catch ---------- */
  Saldo.store = {
    get: function (key, fallback) {
      try {
        var raw = window.localStorage.getItem('saldo.' + key);
        return raw === null ? fallback : JSON.parse(raw);
      } catch (e) { return fallback; }
    },
    set: function (key, value) {
      try { window.localStorage.setItem('saldo.' + key, JSON.stringify(value)); return true; }
      catch (e) { return false; }
    },
    remove: function (key) {
      try { window.localStorage.removeItem('saldo.' + key); } catch (e) {}
    }
  };

  /* ---------- Справочники ---------- */
  Saldo.course = function (id) {
    for (var i = 0; i < D.courses.length; i++) if (D.courses[i].id === id) return D.courses[i];
    return null;
  };
  Saldo.tariffIndex = function (id) {
    for (var i = 0; i < D.tariffs.length; i++) if (D.tariffs[i].id === id) return i;
    return -1;
  };
  Saldo.tariff = function (id) { return D.tariffs[Saldo.tariffIndex(id)] || null; };
  Saldo.escape = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  Saldo.icon = function (name, cls) {
    return '<svg class="i ' + (cls || '') + '" aria-hidden="true"><use href="#i-' + name + '"/></svg>';
  };

  /* ---------- Карточки тарифов (лендинг и страница курса) ---------- */
  Saldo.renderTariffs = function (tariffsEl, courseId) {
    var c = Saldo.course(courseId);
    tariffsEl.innerHTML = window.SALDO_DATA.tariffs.map(function (t) {
      var hit = t.hit;
      return '<article class="tariff' + (hit ? ' tariff--hit on-dark' : '') + '">' +
        (hit ? '<span class="pill pill--marker hit">Хит</span>' : '') +
        '<div><h3 class="tariff__name">' + Saldo.escape(t.name) + '</h3><p class="tariff__lead">' + Saldo.escape(t.lead) + '</p></div>' +
        '<div><div class="tariff__price num" data-price="' + c.id + ':' + t.id + '"></div>' +
        '<p class="tariff__meta">за курс «' + Saldo.escape(c.short) + '», доступ ' + Saldo.escape(t.access) + '</p></div>' +
        '<ul class="checklist">' +
          t.features.map(function (f) { return '<li>' + Saldo.icon('check') + '<span>' + Saldo.escape(f) + '</span></li>'; }).join('') +
          t.missing.map(function (f) { return '<li class="is-off">' + Saldo.icon('x') + '<span><span class="sr-only">Не входит: </span>' + Saldo.escape(f) + '</span></li>'; }).join('') +
        '</ul>' +
        '<button class="btn ' + (hit ? 'btn--marker' : 'btn--primary') + ' btn--block" type="button" data-apply data-course="' + c.id + '" data-tariff="' + t.id + '">Оформить<span class="sr-only"> тариф «' + Saldo.escape(t.name) + '»</span></button>' +
      '</article>';
    }).join('');
    Saldo.renderPrices(tariffsEl);
  };

  /* ---------- Валюта ---------- */
  var THIN = ' ';   // узкий неразрывный пробел между тысячами
  var NBSP = ' ';   // неразрывный пробел перед знаком валюты

  /* валюта живёт в памяти; localStorage — только чтобы запомнить выбор
     (если хранилище недоступно, переключатель всё равно работает) */
  var currentCurrency = (function () {
    var c = Saldo.store.get('currency', D.defaultCurrency);
    return D.currencies[c] ? c : D.defaultCurrency;
  })();
  Saldo.getCurrency = function () { return currentCurrency; };

  Saldo.format = function (amount, cur) {
    cur = cur || Saldo.getCurrency();
    var c = D.currencies[cur];
    var n = String(Math.round(amount)).replace(/\B(?=(\d{3})+(?!\d))/g, THIN);
    return c.position === 'before' ? c.symbol + n : n + NBSP + c.symbol;
  };

  Saldo.priceOf = function (courseId, tariffId, cur) {
    var course = Saldo.course(courseId);
    var idx = Saldo.tariffIndex(tariffId);
    if (!course || idx < 0) return '';
    cur = cur || Saldo.getCurrency();
    return Saldo.format(course.prices[cur][idx], cur);
  };

  /* Обновить все цены на странице:
     data-price="courseId:tariffId"  — цена тарифа
     data-price-from="courseId"       — «от …» (тариф «Сам») */
  Saldo.renderPrices = function (root) {
    root = root || document;
    var cur = Saldo.getCurrency();
    root.querySelectorAll('[data-price]').forEach(function (el) {
      var p = el.getAttribute('data-price').split(':');
      el.textContent = Saldo.priceOf(p[0], p[1], cur);
    });
    root.querySelectorAll('[data-price-from]').forEach(function (el) {
      el.textContent = 'от ' + Saldo.priceOf(el.getAttribute('data-price-from'), 'self', cur);
    });
    document.querySelectorAll('[data-currency-switch] button').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-cur') === cur ? 'true' : 'false');
    });
  };

  Saldo.setCurrency = function (cur) {
    if (!D.currencies[cur]) return;
    currentCurrency = cur;
    Saldo.store.set('currency', cur);
    Saldo.renderPrices();
    document.dispatchEvent(new CustomEvent('saldo:currency', { detail: { currency: cur } }));
  };

  /* синхронизация между вкладками */
  window.addEventListener('storage', function (e) {
    if (e.key === 'saldo.currency') {
      var c = Saldo.store.get('currency', currentCurrency);
      if (D.currencies[c]) currentCurrency = c;
      Saldo.renderPrices();
      document.dispatchEvent(new CustomEvent('saldo:currency', { detail: { currency: Saldo.getCurrency() } }));
    }
  });

  /* ---------- Делегирование кликов ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-cur], [data-apply], [data-consult], [data-quiz-open]');
    if (!t) return;

    if (t.hasAttribute('data-cur') && t.closest('[data-currency-switch]')) {
      Saldo.setCurrency(t.getAttribute('data-cur'));
      return;
    }
    if (t.hasAttribute('data-apply')) {
      e.preventDefault();
      if (Saldo.openApplication) {
        Saldo.openApplication({
          courseId: t.getAttribute('data-course') || 'buhgalter-s-nulya',
          tariffId: t.getAttribute('data-tariff') || 'curator'
        }, t);
      }
      return;
    }
    if (t.hasAttribute('data-consult')) {
      e.preventDefault();
      if (Saldo.openApplication) {
        var interest = t.getAttribute('data-course');
        Saldo.openApplication(interest ? { interest: interest } : null, t);
      }
      return;
    }
    if (t.hasAttribute('data-quiz-open')) {
      e.preventDefault();
      Saldo.closeMenu();
      if (Saldo.openQuiz) Saldo.openQuiz(t);
      else {
        var q = document.getElementById('podbor');
        if (q) q.scrollIntoView({ behavior: 'smooth' });
        else window.location.href = 'index.html#podbor';
      }
    }
  });

  /* ---------- Шапка ---------- */
  var header = document.querySelector('.header');
  var burger = document.querySelector('.burger');
  Saldo.closeMenu = function () {
    if (!header || !header.classList.contains('is-open')) return;
    header.classList.remove('is-open');
    if (burger) burger.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('is-locked');
  };
  if (burger) {
    burger.addEventListener('click', function () {
      var open = !header.classList.contains('is-open');
      header.classList.toggle('is-open', open);
      burger.setAttribute('aria-expanded', String(open));
      document.body.classList.toggle('is-locked', open);
    });
    document.querySelectorAll('.mobile-menu a').forEach(function (a) {
      a.addEventListener('click', Saldo.closeMenu);
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') Saldo.closeMenu(); });
    window.addEventListener('resize', function () { if (window.innerWidth >= 900) Saldo.closeMenu(); });
  }
  if (header) {
    var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 8); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- Фото: если файла нет — нейтральная заглушка ---------- */
  document.querySelectorAll('.photo img').forEach(function (img) {
    var fail = function () { img.closest('.photo').classList.add('is-missing'); };
    if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) fail();
    img.addEventListener('error', fail);
  });

  /* ---------- Появление при прокрутке ---------- */
  var reveal = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveal.forEach(function (el) { io.observe(el); });
  } else {
    reveal.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* маркер в заголовке «прорисовывается» один раз после загрузки */
  requestAnimationFrame(function () {
    requestAnimationFrame(function () { document.body.classList.add('is-ready'); });
  });

  /* ---------- Горизонтальные слайдеры со стрелками ---------- */
  Saldo.initSlider = function (track, prev, next) {
    if (!track) return;
    var step = function () {
      var first = track.firstElementChild;
      var gap = parseFloat(getComputedStyle(track).columnGap) || 16;
      return first ? first.getBoundingClientRect().width + gap : track.clientWidth * 0.8;
    };
    var update = function () {
      var max = track.scrollWidth - track.clientWidth - 4;
      if (prev) prev.disabled = track.scrollLeft <= 4;
      if (next) next.disabled = track.scrollLeft >= max;
    };
    if (prev) prev.addEventListener('click', function () { track.scrollBy({ left: -step(), behavior: 'smooth' }); });
    if (next) next.addEventListener('click', function () { track.scrollBy({ left: step(), behavior: 'smooth' }); });
    track.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  };

  /* ---------- Подвал ---------- */
  var fc = document.querySelector('[data-footer-courses]');
  if (fc) fc.innerHTML = D.courses.map(function (c) {
    return '<li><a href="course.html?id=' + c.id + '">' + Saldo.escape(c.short) + '</a></li>';
  }).join('');

  /* ---------- Линейный «волновой» узор на тёмных карточках ---------- */
  document.querySelectorAll('[data-wave]').forEach(function (svg) {
    svg.setAttribute('viewBox', '0 0 600 400');
    svg.setAttribute('preserveAspectRatio', 'none');
    var paths = '';
    for (var k = 0; k < 14; k++) {
      var y0 = 40 + k * 26;
      paths += '<path d="M-10 ' + y0 + ' C 120 ' + (y0 - 60) + ', 260 ' + (y0 + 70) + ', 380 ' + (y0 + 10) + ' S 560 ' + (y0 - 50) + ', 620 ' + (y0 + 20) + '" fill="none" stroke="currentColor" stroke-width="1" vector-effect="non-scaling-stroke"/>';
    }
    svg.innerHTML = paths;
  });

  Saldo.renderPrices();
})();
