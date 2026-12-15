/* =========================================================
   «Сальдо» — страница курса. Один шаблон для всех курсов:
   course.html?id=nalogi-ip | 1c-praktika | zarplata-kadry |
                  buhgalter-s-nulya | glavbuh
   ========================================================= */
(function () {
  'use strict';
  var D = window.SALDO_DATA;
  var Saldo = window.Saldo;
  var esc = Saldo.escape;
  var icon = Saldo.icon;
  var q = function (s) { return document.querySelector(s); };
  var setC = function (key, text) {
    document.querySelectorAll('[data-c="' + key + '"]').forEach(function (el) { el.textContent = text; });
  };
  var plural = function (n, forms) {
    var a = n % 100, b = n % 10;
    if (a > 10 && a < 20) return forms[2];
    if (b === 1) return forms[0];
    if (b > 1 && b < 5) return forms[1];
    return forms[2];
  };

  var id = new URLSearchParams(location.search).get('id');
  var c = id && Saldo.course(id);

  /* ---------- Курс не найден ---------- */
  if (!c) {
    q('[data-course-page]').hidden = true;
    q('[data-missing]').hidden = false;
    q('.mobile-bar').remove();
    document.body.classList.remove('has-mobile-bar');
    document.title = 'Курс не найден — школа «Сальдо»';
    var robots = document.createElement('meta');
    robots.name = 'robots'; robots.content = 'noindex';
    document.head.appendChild(robots);
    return;
  }

  q('[data-missing]').remove();   // на странице остаётся один H1 — название курса

  /* ---------- SEO: уникальные title, description, canonical, OG ---------- */
  var url = 'https://oneiric-codus.github.io/saldo-school/course.html?id=' + c.id;
  var title = c.title + ' — онлайн-курс | «Сальдо»';
  var desc = c.promise + ' ' + c.duration + ', ' + c.lessons + ' ' + plural(c.lessons, ['урок', 'урока', 'уроков']) + ', старт 19 января. Первый урок бесплатно.';
  document.title = title;
  var meta = function (sel, attr, val) { var el = q(sel); if (el) el.setAttribute(attr, val); };
  meta('meta[name="description"]', 'content', desc);
  meta('link[rel="canonical"]', 'href', url);
  meta('meta[property="og:title"]', 'content', title);
  meta('meta[property="og:description"]', 'content', desc);
  meta('meta[property="og:url"]', 'content', url);

  /* ---------- Hero ---------- */
  setC('short', c.short);
  setC('title', c.title);
  setC('promise', c.promise);
  setC('level', c.flagship ? 'Флагман' : 'Уровень: ' + c.level);
  setC('level2', c.flagship ? 'Флагман' : c.level);
  setC('num', c.num);
  setC('duration', c.duration);
  setC('lessons', c.lessons + ' ' + plural(c.lessons, ['урок', 'урока', 'уроков']));
  q('[data-c="icon"] use').setAttribute('href', '#i-' + c.icon);
  if (c.flagship) {
    q('.c-cover').classList.add('c-cover--flag');
    q('[data-c="level"]').classList.add('pill--marker');
  }
  q('[data-c="price-from"]').setAttribute('data-price-from', c.id);
  q('[data-c="price-from-bar"]').setAttribute('data-price-from', c.id);
  document.querySelectorAll('[data-c-consult]').forEach(function (b) { b.setAttribute('data-course', c.id); });

  /* ---------- Списки ---------- */
  q('[data-c-list="outcomes"]').innerHTML = c.outcomes.map(function (o) {
    return '<li><span class="tick">' + icon('check') + '</span><span>' + esc(o) + '</span></li>';
  }).join('');

  var audIcons = ['user', 'target', 'briefcase'];
  q('[data-c-list="audience"]').innerHTML = c.audience.map(function (a, i) {
    return '<li>' + icon(audIcons[i % 3]) + '<span>' + esc(a) + '</span></li>';
  }).join('');

  var fmtIcons = ['video', 'pen', 'circle-check'];
  q('[data-c-list="format"]').innerHTML = c.format.map(function (f, i) {
    return '<li>' + icon(fmtIcons[i % 3]) + '<span>' + esc(f) + '</span></li>';
  }).join('');

  /* ---------- Программа ---------- */
  var shown = c.modules.reduce(function (s, m) { return s + m.lessons.length; }, 0);
  setC('program-sum', c.modules.length + ' ' + plural(c.modules.length, ['модуль', 'модуля', 'модулей']) + ' и ' + c.lessons + ' ' +
    plural(c.lessons, ['урок', 'урока', 'уроков']) + '. ' +
    (shown < c.lessons ? 'Здесь — ключевые темы каждого модуля, полный план откроется в кабинете.' : 'Каждый модуль заканчивается тестом.'));

  var modulesEl = q('[data-c-modules]');
  modulesEl.innerHTML = c.modules.map(function (m, i) {
    return '<details' + (i === 0 ? ' open' : '') + '>' +
      '<summary><span class="module__head"><span class="module__num">Модуль ' + (i + 1) + ', ' + m.lessons.length + ' ' + plural(m.lessons.length, ['тема', 'темы', 'тем']) + '</span>' +
      '<span>' + esc(m.title) + '</span></span>' +
      '<span class="plus" aria-hidden="true">' + icon('plus') + '</span></summary>' +
      '<ol class="lessons">' + m.lessons.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ol>' +
    '</details>';
  }).join('');

  var openAll = q('[data-open-all]');
  var syncOpenAll = function () {
    var all = modulesEl.querySelectorAll('details');
    var allOpen = Array.prototype.every.call(all, function (d) { return d.open; });
    openAll.textContent = allOpen ? 'Свернуть все модули' : 'Развернуть все модули';
    return allOpen;
  };
  openAll.addEventListener('click', function () {
    var open = !syncOpenAll();
    modulesEl.querySelectorAll('details').forEach(function (d) { d.open = open; });
    syncOpenAll();
  });
  modulesEl.addEventListener('toggle', syncOpenAll, true);

  /* ---------- Тарифы ---------- */
  Saldo.renderTariffs(q('[data-tariffs]'), c.id);

  /* ---------- Другие курсы ---------- */
  q('[data-others]').innerHTML = D.courses.filter(function (o) { return o.id !== c.id; }).map(function (o) {
    return '<li><a class="other" href="course.html?id=' + o.id + '">' +
      '<span class="other__num" aria-hidden="true">' + o.num + '</span>' +
      '<span><span class="other__title">' + esc(o.title) + '</span><br><span class="other__meta">' + esc(o.duration) + ', <span class="num" data-price-from="' + o.id + '"></span></span></span>' +
      '<span class="round-btn" aria-hidden="true">' + icon('arrow-right') + '</span></a></li>';
  }).join('');

  /* ---------- Липкая панель: после hero, прячется у тарифов и подвала ---------- */
  var bar = q('.mobile-bar');
  if (bar && 'IntersectionObserver' in window) {
    var seen = { hero: true, tariffs: false, footer: false };
    var sync = function () { bar.classList.toggle('is-visible', !seen.hero && !seen.tariffs && !seen.footer); };
    [['hero', '.c-hero'], ['tariffs', '#tarify'], ['footer', '.footer']].forEach(function (p) {
      new IntersectionObserver(function (en) { seen[p[0]] = en[0].isIntersecting; sync(); }).observe(q(p[1]));
    });
  }

  /* ---------- Schema.org Course ---------- */
  var ld = document.createElement('script');
  ld.type = 'application/ld+json';
  ld.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: c.title,
    description: c.promise,
    url: url,
    inLanguage: 'ru',
    provider: { '@type': 'EducationalOrganization', name: 'Сальдо', sameAs: 'https://oneiric-codus.github.io/saldo-school/' },
    teaches: c.outcomes,
    offers: {
      '@type': 'AggregateOffer', priceCurrency: 'RUB', offerCount: 3,
      lowPrice: c.prices.RUB[0], highPrice: c.prices.RUB[2], category: 'Paid'
    },
    hasCourseInstance: { '@type': 'CourseInstance', courseMode: 'online', startDate: D.stream.start, courseWorkload: c.duration }
  });
  document.head.appendChild(ld);

  Saldo.renderPrices();
})();
