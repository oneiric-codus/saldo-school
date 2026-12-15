/* =========================================================
   «Сальдо» — лендинг: курсы, тарифы, календарь, отзывы, FAQ.
   Всё собирается из js/data.js.
   ========================================================= */
(function () {
  'use strict';
  var D = window.SALDO_DATA;
  var Saldo = window.Saldo;
  var esc = Saldo.escape;
  var icon = function (name, cls) { return '<svg class="i ' + (cls || '') + '" aria-hidden="true"><use href="#i-' + name + '"/></svg>'; };
  var q = function (s) { return document.querySelector(s); };

  /* ---------- Курсы ---------- */
  var coursesEl = q('[data-courses]');
  if (coursesEl) {
    coursesEl.innerHTML = D.courses.map(function (c) {
      return '<li class="course-card' + (c.flagship ? ' course-card--flag' : '') + '">' +
        '<div class="cover" aria-hidden="true">' +
          '<div class="cover__top"><span class="pill' + (c.flagship ? ' pill--marker' : '') + '">' + (c.flagship ? 'Флагман' : esc(c.level)) + '</span>' + icon(c.icon, 'i--xl') + '</div>' +
          '<span class="cover__num">' + c.num + '</span>' +
        '</div>' +
        '<div class="course-card__body">' +
          '<span class="course-card__start">Старт потока ' + D.stream.startLabel + '</span>' +
          '<h3 class="course-card__title">' + esc(c.title) + '</h3>' +
          '<p class="course-card__for">' + esc(c.audienceShort) + '</p>' +
          '<div class="meta"><span>' + icon('clock') + esc(c.duration) + '</span><span>' + icon('book-open') + c.lessons + ' уроков</span>' + (c.flagship ? '' : '<span>' + icon('target') + esc(c.level) + '</span>') + '</div>' +
          '<div class="course-card__foot"><span class="course-card__price num" data-price-from="' + c.id + '"></span></div>' +
          '<a class="btn btn--ink" href="course.html?id=' + c.id + '">Подробнее<span class="sr-only"> о курсе «' + esc(c.title) + '»</span></a>' +
        '</div>' +
      '</li>';
    }).join('') +
    '<li class="course-card course-card--quiz">' +
      '<div><h3>Не знаете, с&nbsp;чего начать?</h3><p>Ответьте на 5 вопросов — подскажем курс и тариф под вашу цель.</p></div>' +
      '<button class="btn btn--marker" type="button" data-quiz-open>' + icon('compass') + 'Подобрать курс</button>' +
    '</li>';
  }

  /* ---------- Тарифы ---------- */
  var tariffSelect = q('[data-tariff-course]');
  var tariffsEl = q('[data-tariffs]');
  if (tariffSelect && tariffsEl) {
    tariffSelect.innerHTML = D.courses.map(function (c) {
      return '<option value="' + c.id + '"' + (c.flagship ? ' selected' : '') + '>' + esc(c.title) + '</option>';
    }).join('');
    tariffSelect.addEventListener('change', function () { Saldo.renderTariffs(tariffsEl, tariffSelect.value); });
    Saldo.renderTariffs(tariffsEl, tariffSelect.value);
  }

  /* ---------- Календарь ---------- */
  var calEl = q('[data-calendar]');
  var eventsEl = q('[data-events]');
  if (calEl) {
    var y = D.stream.month.year, m = D.stream.month.month;
    var first = new Date(y, m, 1);
    var days = new Date(y, m + 1, 0).getDate();
    var lead = (first.getDay() + 6) % 7;           // понедельник = 0
    var monthName = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'][m];
    var monthGen = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'][m];
    var dows = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
    var label = { start: 'старт', qa: 'Q&A', intro: 'эфир' };
    var byDay = {};
    D.stream.events.forEach(function (ev) {
      for (var d = ev.day; d <= (ev.to || ev.day); d++) byDay[d] = ev;
    });
    var html = '<div class="cal__head"><h3 class="cal__month">' + monthName + ' ' + y + '</h3><span class="muted">Поток ' + D.stream.startLabel + '</span></div>' +
      '<div class="cal__grid" role="grid" aria-label="Календарь: ' + monthName + ' ' + y + '">';
    html += dows.map(function (d) { return '<div class="cal__dow" role="columnheader">' + d + '</div>'; }).join('');
    for (var i = 0; i < lead; i++) html += '<div class="cal__day cal__day--empty" aria-hidden="true"></div>';
    for (var d = 1; d <= days; d++) {
      var ev = byDay[d];
      var dow = (lead + d - 1) % 7;
      var cls = 'cal__day' + (dow > 4 ? ' cal__day--weekend' : '') + (ev ? ' cal__day--' + ev.type : '');
      var aria = d + ' ' + monthGen + (ev ? ': ' + ev.title : '');
      html += '<div class="' + cls + '" role="gridcell" aria-label="' + esc(aria) + '"><span aria-hidden="true">' + d + '</span>' +
        (ev && label[ev.type] ? '<small aria-hidden="true">' + label[ev.type] + '</small>' : '') + '</div>';
    }
    html += '</div>';
    calEl.innerHTML = html;

    if (eventsEl) {
      eventsEl.innerHTML = D.stream.events.filter(function (e) { return e.type !== 'holiday'; }).map(function (e) {
        var wd = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'][new Date(y, m, e.day).getDay()];
        return '<li class="event event--' + e.type + '"><div class="event__date"><b class="num">' + e.day + '</b><span>' + monthGen.slice(0, 3) + ', ' + wd + '</span></div>' +
          '<div><h3>' + esc(e.title) + '</h3><p>' + esc(e.time || '') + '</p></div></li>';
      }).join('');
    }
  }

  /* ---------- Отзывы ---------- */
  var reviewsEl = q('[data-reviews]');
  if (reviewsEl) {
    reviewsEl.innerHTML = D.reviews.map(function (r) {
      return '<li class="review">' +
        '<p class="review__text">' + esc(r.text) + '</p>' +
        '<span class="pill pill--soft review__result">' + esc(r.result) + '</span>' +
        '<div class="review__who"><span class="review__ava" aria-hidden="true">' + esc(r.initials) + '</span>' +
        '<div><p class="review__name">' + esc(r.name) + '</p><p class="review__course">Курс «' + esc(r.course) + '»</p></div></div>' +
      '</li>';
    }).join('');
  }

  /* ---------- FAQ ---------- */
  var faqEl = q('[data-faq]');
  if (faqEl) {
    faqEl.innerHTML = D.faq.map(function (f) {
      return '<details><summary>' + esc(f.q) + '<span class="plus" aria-hidden="true">' + icon('plus') + '</span></summary>' +
        '<div class="acc__body"><p>' + esc(f.a) + '</p></div></details>';
    }).join('');
  }

  /* ---------- Слайдеры ---------- */
  ['courses', 'reviews'].forEach(function (name) {
    Saldo.initSlider(q('[data-slider="' + name + '"]'), q('[data-slider-prev="' + name + '"]'), q('[data-slider-next="' + name + '"]'));
  });

  /* ---------- Липкая панель на мобильном: после hero ---------- */
  var bar = q('.mobile-bar');
  var hero = q('.hero');
  var footer = q('.footer');
  if (bar && hero && 'IntersectionObserver' in window) {
    var heroVisible = true, footerVisible = false;
    var sync = function () { bar.classList.toggle('is-visible', !heroVisible && !footerVisible); };
    new IntersectionObserver(function (en) { heroVisible = en[0].isIntersecting; sync(); }).observe(hero);
    new IntersectionObserver(function (en) { footerVisible = en[0].isIntersecting; sync(); }).observe(footer);
  }

  /* ---------- Schema.org: курсы и FAQ ---------- */
  var ld = function (obj) {
    var s = document.createElement('script');
    s.type = 'application/ld+json';
    s.textContent = JSON.stringify(obj);
    document.head.appendChild(s);
  };
  ld({
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: D.courses.map(function (c, i) {
      return {
        '@type': 'ListItem', position: i + 1,
        item: {
          '@type': 'Course', name: c.title, description: c.promise,
          url: 'https://oneiric-codus.github.io/saldo-school/course.html?id=' + c.id,
          provider: { '@type': 'EducationalOrganization', name: 'Сальдо', sameAs: 'https://oneiric-codus.github.io/saldo-school/' },
          offers: { '@type': 'Offer', category: 'Paid', price: c.prices.RUB[0], priceCurrency: 'RUB' },
          hasCourseInstance: { '@type': 'CourseInstance', courseMode: 'online', startDate: D.stream.start }
        }
      };
    })
  });
  ld({
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: D.faq.map(function (f) {
      return { '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } };
    })
  });

  Saldo.renderPrices();
})();
