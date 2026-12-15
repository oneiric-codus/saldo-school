/* =========================================================
   «Сальдо» — демо-кабинет ученика.
   Вход без проверки (любой email + пароль или «демо-ученик»),
   состояние хранится в localStorage (с запасным хранением в памяти).
   Маршруты: #/learn, #/lesson, #/lesson/m2-l3, #/profile
   ========================================================= */
(function () {
  'use strict';
  var D = window.SALDO_DATA;
  var Saldo = window.Saldo;
  var esc = Saldo.escape;
  var icon = Saldo.icon;
  var q = function (s) { return document.querySelector(s); };

  var DEMO = D.demoStudent;
  var course = Saldo.course(DEMO.courseId);
  var tariff = Saldo.tariff(DEMO.tariffId);

  /* Плоский список уроков курса */
  var LESSONS = [];
  course.modules.forEach(function (m, mi) {
    m.lessons.forEach(function (title, li) {
      LESSONS.push({ id: 'm' + (mi + 1) + '-l' + (li + 1), mi: mi, li: li, title: title, module: m.title, n: LESSONS.length + 1 });
    });
  });
  var byId = {};
  LESSONS.forEach(function (l) { byId[l.id] = l; });

  /* ---------- Состояние ---------- */
  var memory = null;
  function load() { return Saldo.store.get('cabinet', null) || memory; }
  function save(s) { memory = s; Saldo.store.set('cabinet', s); }
  var state = load();

  function initialDone() { return LESSONS.slice(0, DEMO.completedAtStart).map(function (l) { return l.id; }); }
  function isDone(id) { return state.done.indexOf(id) !== -1; }
  function currentLesson() {
    for (var i = 0; i < LESSONS.length; i++) if (!isDone(LESSONS[i].id)) return LESSONS[i];
    return null; // всё пройдено
  }
  function status(l) {
    if (isDone(l.id)) return 'done';
    var cur = currentLesson();
    return cur && cur.id === l.id ? 'current' : 'locked';
  }
  function percent() { return Math.round(state.done.length / LESSONS.length * 100); }
  function plural(n, f) { var a = n % 100, b = n % 10; if (a > 10 && a < 20) return f[2]; if (b === 1) return f[0]; if (b > 1 && b < 5) return f[1]; return f[2]; }

  /* ---------- Уведомления ---------- */
  var toastEl = q('[data-toast]'), toastTimer;
  function toast(text) {
    toastEl.textContent = text;
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-on'); }, 2600);
  }

  /* ---------- Вход ---------- */
  var loginEl = q('[data-login]'), appEl = q('[data-app]');

  function nameFromEmail(email) {
    var part = email.split('@')[0].split(/[._\-+]/)[0] || 'ученик';
    return part.charAt(0).toUpperCase() + part.slice(1);
  }
  function login(user) {
    var prev = load();
    state = prev && prev.done ? prev : { done: initialDone(), last: null };
    state.user = user;
    save(state);
    loginEl.hidden = true;
    appEl.hidden = false;
    if (location.hash === '#/learn') route();
    else location.hash = '#/learn';   // после входа всегда начинаем с «Обучения»
  }
  function logout() {
    state.user = null;
    save(state);
    showLogin();
    toast('Вы вышли из кабинета');
  }

  function showLogin() {
    appEl.hidden = true;
    loginEl.hidden = false;
    document.title = 'Вход в кабинет — школа бухгалтеров «Сальдо»';
  }
  function showApp() {
    loginEl.hidden = true;
    appEl.hidden = false;
    if (!location.hash || location.hash === '#') location.hash = '#/learn';
    else route();
  }

  var form = q('[data-login-form]');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var email = form.email.value.trim(), pass = form.password.value;
    var errs = {
      email: !email ? 'Введите email' : (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? '' : 'Похоже, в email опечатка'),
      password: pass ? '' : 'Введите любой пароль — это демо'
    };
    var first = null;
    Object.keys(errs).forEach(function (k) {
      var f = form.querySelector('[data-field="' + k + '"]');
      f.classList.toggle('is-invalid', !!errs[k]);
      f.querySelector('.field__error').textContent = errs[k];
      f.querySelector('input').setAttribute('aria-invalid', errs[k] ? 'true' : 'false');
      if (errs[k] && !first) first = f.querySelector('input');
    });
    if (first) { first.focus(); return; }
    login({ name: nameFromEmail(email), email: email });
  });
  q('[data-demo-login]').addEventListener('click', function () {
    login({ name: DEMO.name, email: 'demo@saldo.school' });
  });
  document.querySelectorAll('[data-logout]').forEach(function (b) { b.addEventListener('click', logout); });

  /* ---------- Общий прогресс (сайдбар и верхняя панель) ---------- */
  function renderChrome(tab) {
    var pct = percent();
    q('[data-side-course]').textContent = course.title;
    q('[data-progress-bar]').style.width = pct + '%';
    q('[data-progress-text]').textContent = 'Пройдено ' + pct + '% — ' + state.done.length + ' из ' + LESSONS.length + ' уроков';
    q('[data-progress-text-mobile]').textContent = pct + '% курса';
    q('[data-ava]').textContent = state.user.name.charAt(0).toUpperCase();
    document.querySelectorAll('[data-tab]').forEach(function (a) {
      if (a.getAttribute('data-tab') === tab) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
  }

  /* ---------- Экран «Обучение» ---------- */
  function greeting() {
    var h = new Date().getHours();
    return h < 5 ? 'Доброй ночи' : h < 12 ? 'Доброе утро' : h < 18 ? 'Добрый день' : 'Добрый вечер';
  }
  function lessonRow(l) {
    var st = status(l);
    var label = { done: 'пройден', current: 'текущий', locked: 'закрыт' }[st];
    var ic = { done: icon('check'), current: icon('play'), locked: icon('lock') }[st];
    var inner = '<span class="les__ico">' + ic + '</span><span>' + l.n + '. ' + esc(l.title) + '</span><span class="les__status">' + label + '</span>';
    if (st === 'locked') return '<li><button type="button" class="les__item is-locked" data-locked aria-disabled="true">' + inner + '</button></li>';
    return '<li><a class="is-' + st + '" href="#/lesson/' + l.id + '"' + (st === 'current' ? ' aria-current="step"' : '') + '>' + inner + '</a></li>';
  }
  function modulesHTML() {
    var cur = currentLesson();
    return '<div class="mods">' + course.modules.map(function (m, mi) {
      var ls = LESSONS.filter(function (l) { return l.mi === mi; });
      var done = ls.filter(function (l) { return isDone(l.id); }).length;
      var open = cur ? cur.mi === mi : mi === 0;
      return '<details' + (open ? ' open' : '') + '><summary><span><span class="mods__name">Модуль ' + (mi + 1) + '. ' + esc(m.title) + '</span>' +
        '<span class="mods__meta">' + done + ' из ' + ls.length + ' ' + plural(ls.length, ['урока', 'уроков', 'уроков']) + ' пройдено</span></span>' +
        '<span class="plus" aria-hidden="true">' + icon('plus') + '</span></summary>' +
        '<ul class="les">' + ls.map(lessonRow).join('') + '</ul></details>';
    }).join('') + '</div>';
  }

  function viewLearn() {
    var cur = currentLesson();
    var qa = D.stream.events.filter(function (e) { return e.type === 'qa'; })[0];
    var pct = percent();
    return '<h1 class="cab-h1" tabindex="-1">' + greeting() + ', ' + esc(state.user.name) + '</h1>' +
      '<p class="cab-sub">' + (cur ? 'Продолжим с того места, где вы остановились.' : 'Вы прошли весь курс — поздравляем!') + '</p>' +
      '<div class="dash">' +
        '<section class="panel enrolled" aria-labelledby="enr-title">' +
          '<div class="enrolled__top"><span class="enrolled__num" aria-hidden="true">' + course.num + '</span>' +
            '<div><h2 class="enrolled__title" id="enr-title">' + esc(course.title) + '</h2>' +
            '<div class="enrolled__tags"><span class="pill pill--marker">Тариф «' + esc(tariff.name) + '»</span><span class="pill">Поток 19 января</span></div></div></div>' +
          '<div><div class="progress" role="progressbar" aria-label="Прогресс по курсу" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><span style="width:' + pct + '%"></span></div>' +
            '<div class="enrolled__stats"><span>Пройдено <b class="num">' + state.done.length + ' из ' + LESSONS.length + '</b> уроков</span><b class="num">' + pct + '%</b></div></div>' +
          (cur
            ? '<div class="enrolled__next"><small>Следующий урок, модуль ' + (cur.mi + 1) + '</small><b>' + esc(cur.title) + '</b></div>' +
              '<a class="btn btn--primary btn--lg" href="#/lesson/' + cur.id + '">' + icon('play') + 'Продолжить с урока ' + cur.n + '</a>'
            : '<a class="btn btn--primary btn--lg" href="#/profile">' + icon('award') + 'Получить сертификат</a>') +
        '</section>' +
        '<section class="panel live on-dark" aria-labelledby="live-title">' +
          '<p>Ближайший живой эфир</p>' +
          '<div class="live__date"><div class="live__day"><div><b>' + qa.day + '</b><span>января</span></div></div>' +
            '<div><h3 id="live-title">' + esc(qa.title) + '</h3><p>Четверг, ' + esc(qa.time) + '</p></div></div>' +
          '<p>Вопросы можно оставить заранее в чате потока — Елена разберёт их в эфире.</p>' +
          '<button class="btn btn--marker" type="button" data-remind>' + icon('calendar') + 'Напомнить об эфире</button>' +
        '</section>' +
      '</div>' +
      '<div class="stats block" style="margin-top:16px">' +
        '<div class="stat-card"><b class="num">' + state.done.length + '</b><span>' + plural(state.done.length, ['урок пройден', 'урока пройдено', 'уроков пройдено']) + '</span></div>' +
        '<div class="stat-card"><b class="num">' + (LESSONS.length - state.done.length) + '</b><span>осталось в программе</span></div>' +
        '<div class="stat-card"><b class="num">48 ч</b><span>на проверку ДЗ куратором</span></div>' +
      '</div>' +
      '<section class="block" aria-labelledby="prog-title"><h2 class="cab-h2" id="prog-title">Программа курса</h2>' +
        (LESSONS.length < course.lessons ? '<p class="cab-sub" style="margin:-8px 0 16px">В демо-кабинете открыты ' + LESSONS.length + ' ключевых урока из ' + course.lessons + '.</p>' : '') + modulesHTML() + '</section>';
  }

  /* ---------- Экран «Урок» ---------- */
  function lessonContent(l) {
    var c = D.cabinetLessons[l.id];
    if (c) return c;
    return {
      sections: [
        { h: 'О чём урок', p: ['Разбираем тему «' + l.title + '»: что это, где встречается в работе и какие ошибки чаще всего допускают новички.', 'Урок входит в модуль «' + l.module + '». После него вы сможете применить тему на учебной компании.'] },
        { h: 'Практика', p: ['После видео откройте шаблон из материалов и повторите действия из урока на своих цифрах. Если что-то не сходится — спросите в чате потока.'] }
      ],
      homework: 'Выполните практическое задание по теме «' + l.title + '» в шаблоне из материалов и загрузите решение в кабинет.'
    };
  }
  function viewLesson(l) {
    var st = status(l);
    var c = lessonContent(l);
    var idx = LESSONS.indexOf(l);
    var next = LESSONS[idx + 1];
    state.last = l.id; save(state);
    var materials = [
      { name: 'Конспект урока ' + l.n, type: 'PDF' },
      { name: 'Шаблон проводок', type: 'XLSX' },
      { name: 'Задание к уроку ' + l.n, type: 'XLSX' }
    ];
    return '<nav class="crumb" aria-label="Где вы"><a href="#/learn">Обучение</a><span aria-hidden="true">/</span><span>Модуль ' + (l.mi + 1) + '. ' + esc(l.module) + '</span></nav>' +
      '<div class="lesson-head"><h1 class="cab-h1" tabindex="-1">Урок ' + l.n + '. ' + esc(l.title) + '</h1>' +
        (st === 'done' ? '<span class="done-badge">' + icon('circle-check') + 'Урок пройден</span>' : '') + '</div>' +
      '<div class="video" data-video>' +
        '<button type="button" class="video__play" data-play aria-label="Смотреть видеоурок">' + icon('play') + '</button>' +
        '<div class="video__meta" aria-hidden="true"><span>Видеоурок</span><span class="num">18:40</span></div>' +
      '</div>' +
      '<div class="lesson-grid">' +
        '<article class="lesson-text">' + c.sections.map(function (s) {
          return '<section><h2>' + esc(s.h) + '</h2>' + s.p.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') +
            (s.table ? '<table class="entries"><thead><tr><th scope="col">Дебет</th><th scope="col">Кредит</th><th scope="col">Операция</th></tr></thead><tbody>' +
              s.table.map(function (r) { return '<tr><td>' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td><td>' + esc(r[2]) + '</td></tr>'; }).join('') + '</tbody></table>' : '') +
            '</section>';
        }).join('') + '</article>' +
        '<aside class="lesson-aside">' +
          '<section class="panel"><h2 class="cab-h2">Материалы</h2><div class="chips">' + materials.map(function (m) {
            return '<button type="button" class="chip" data-file><span class="chip__type' + (m.type === 'XLSX' ? ' chip__type--xlsx' : '') + '">' + m.type + '</span>' + esc(m.name) + '</button>';
          }).join('') + '</div></section>' +
          '<section class="panel"><h2 class="cab-h2">Домашнее задание</h2><div class="hw">' + esc(c.homework) +
            '<small>Куратор проверит в течение 48 часов и оставит комментарии.</small></div>' +
            '<button type="button" class="btn btn--outline btn--block" data-upload style="margin-top:14px">' + icon('download') + 'Загрузить решение</button></section>' +
          '<div class="lesson-actions">' +
            (st === 'done'
              ? ''
              : '<button type="button" class="btn btn--primary btn--lg" data-complete="' + l.id + '">' + icon('check') + 'Отметить пройденным</button>') +
            (next ? '<button type="button" class="btn btn--' + (st === 'done' ? 'primary' : 'outline') + ' btn--lg" data-next="' + next.id + '">Следующий урок' + icon('arrow-right') + '</button>' : '') +
          '</div>' +
        '</aside>' +
      '</div>';
  }

  /* ---------- Экран «Профиль» ---------- */
  function viewProfile() {
    var u = state.user;
    return '<h1 class="cab-h1" tabindex="-1">Профиль</h1>' +
      '<div class="profile">' +
        '<section class="panel"><div class="profile__head"><span class="ava" aria-hidden="true">' + esc(u.name.charAt(0).toUpperCase()) + '</span>' +
          '<div><p class="enrolled__title">' + esc(u.name) + '</p><p class="muted">' + esc(u.email) + '</p></div></div></section>' +
        '<section class="panel"><h2 class="cab-h2">Обучение</h2><dl class="kv">' +
          '<div><dt>Курс</dt><dd>' + esc(course.title) + '</dd></div>' +
          '<div><dt>Тариф</dt><dd>' + esc(tariff.name) + '</dd></div>' +
          '<div><dt>Поток</dt><dd>с 19 января 2027</dd></div>' +
          '<div><dt>Доступ</dt><dd>до ' + esc(DEMO.accessUntil) + '</dd></div>' +
          '<div><dt>Прогресс</dt><dd class="num">' + percent() + '%</dd></div>' +
        '</dl></section>' +
        '<div class="profile__actions">' +
          '<button type="button" class="btn btn--outline" data-reset>' + icon('refresh') + 'Сбросить демо-прогресс</button>' +
          '<button type="button" class="btn btn--ink" data-logout-inline>' + icon('log-out') + 'Выйти</button>' +
        '</div>' +
      '</div>';
  }

  /* ---------- Маршрутизация ---------- */
  var view = q('[data-view]');
  function route() {
    if (!state || !state.user) { showLogin(); return; }
    var h = location.hash.replace(/^#\/?/, '').split('/');
    var tab = h[0] || 'learn', html;
    if (tab === 'lesson') {
      var l = byId[h[1]] || byId[state.last] || currentLesson() || LESSONS[LESSONS.length - 1];
      if (status(l) === 'locked') {
        toast('Этот урок откроется после текущего');
        l = currentLesson();
        history.replaceState(null, '', '#/lesson/' + l.id);
      }
      html = viewLesson(l);
      document.title = 'Урок ' + l.n + '. ' + l.title + ' — кабинет «Сальдо»';
    } else if (tab === 'profile') {
      html = viewProfile();
      document.title = 'Профиль — кабинет «Сальдо»';
    } else {
      tab = 'learn';
      html = viewLearn();
      document.title = 'Обучение — кабинет «Сальдо»';
    }
    view.innerHTML = html;
    renderChrome(tab);
    window.scrollTo(0, 0);
    var h1 = view.querySelector('h1');
    if (h1) h1.focus({ preventScroll: true });
  }
  window.addEventListener('hashchange', route);

  /* ---------- Действия ---------- */
  view.addEventListener('click', function (e) {
    var t = e.target;
    if (t.closest('[data-locked]')) { toast('Урок откроется, когда вы пройдёте предыдущие'); return; }
    var done = t.closest('[data-complete]');
    if (done) {
      var id = done.getAttribute('data-complete');
      if (!isDone(id)) state.done.push(id);
      save(state);
      toast('Урок отмечен пройденным. Прогресс: ' + percent() + '%');
      route();
      return;
    }
    var nx = t.closest('[data-next]');
    if (nx) {
      var target = byId[nx.getAttribute('data-next')];
      if (status(target) === 'locked') { toast('Сначала отметьте этот урок пройденным'); return; }
      location.hash = '#/lesson/' + target.id;
      return;
    }
    if (t.closest('[data-play]')) {
      var v = view.querySelector('[data-video]');
      if (!v.querySelector('.video__msg')) v.insertAdjacentHTML('beforeend', '<span class="video__msg">Демо: здесь будет видеоурок</span>');
      return;
    }
    if (t.closest('[data-file]')) { toast('В демо-версии файлы не скачиваются'); return; }
    if (t.closest('[data-upload]')) { toast('В демо-версии загрузка отключена'); return; }
    if (t.closest('[data-remind]')) { toast('Напомним за час до эфира — 21 января в 18:00 МСК'); return; }
    if (t.closest('[data-reset]')) {
      state.done = initialDone(); state.last = null; save(state);
      toast('Прогресс сброшен к началу демо');
      route();
      return;
    }
    if (t.closest('[data-logout-inline]')) logout();
  });

  /* ---------- Старт ---------- */
  if (/[?&]demo=1/.test(location.search) && !(state && state.user)) {
    login({ name: DEMO.name, email: 'demo@saldo.school' });
    try { history.replaceState(null, '', location.pathname + (location.hash || '#/learn')); } catch (err) {}
  } else if (state && state.user) {
    showApp();
  } else {
    showLogin();
  }
})();
