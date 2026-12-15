/* =========================================================
   «Сальдо» — квиз «Подбор курса» (полноэкранное окно).
   Saldo.openQuiz()  — открыть; также #quiz в адресе.
   Логика подбора — в функции recommend() ниже.
   ========================================================= */
(function () {
  'use strict';
  var D = window.SALDO_DATA;
  var Saldo = window.Saldo;
  var esc = Saldo.escape;
  var icon = Saldo.icon;

  /* ---------- Вопросы ---------- */
  var STEPS = [
    { key: 'exp', q: 'Какой у вас опыт в бухгалтерии?', answers: [
      { id: 'zero', t: 'С нуля', s: 'Никогда не работал(а) с учётом' },
      { id: 'base', t: 'Есть база', s: 'Учился(ась) или вёл(а) учёт для себя' },
      { id: 'pro',  t: 'Уже работаю бухгалтером', s: 'Хочу расти или сменить участок' }
    ] },
    { key: 'goal', q: 'Какая у вас цель?', answers: [
      { id: 'job',     t: 'Первая работа в бухгалтерии', s: 'Сменить профессию' },
      { id: 'ip',      t: 'Вести учёт своего ИП', s: 'Налоги, взносы, декларации' },
      { id: 'c1',      t: 'Освоить 1С', s: 'Уверенно работать в программе' },
      { id: 'payroll', t: 'Зарплата и кадры', s: 'Узкая востребованная специализация' },
      { id: 'chief',   t: 'Вырасти до главбуха', s: 'Отчётность и проверки целиком' }
    ] },
    { key: 'time', q: 'Сколько времени в неделю готовы учиться?', answers: [
      { id: 'lt3',  t: 'До 3 часов', s: 'Пара уроков по вечерам' },
      { id: 'mid',  t: '3–6 часов', s: 'Уроки и практика каждую неделю' },
      { id: 'gt6',  t: '6 часов и больше', s: 'Хочу погрузиться полностью' }
    ] },
    { key: 'feedback', q: 'Нужна ли вам обратная связь?', answers: [
      { id: 'self',   t: 'Разберусь сам(а)', s: 'Хватит видео, тестов и шпаргалок' },
      { id: 'hw',     t: 'Хочу проверку ДЗ', s: 'Чтобы куратор разбирал ошибки' },
      { id: 'mentor', t: 'Хочу личного наставника', s: 'Созвоны с автором курса' }
    ] },
    { key: 'start', q: 'Когда хотите начать?', answers: [
      { id: 'now',   t: 'В ближайший поток', s: 'Старт 19 января' },
      { id: 'later', t: 'Через 1–2 месяца', s: 'Нужно время подготовиться' },
      { id: 'look',  t: 'Пока присматриваюсь', s: 'Хочу сначала попробовать' }
    ] }
  ];

  /* ---------- Логика подбора ----------
     Цель → курс: ИП → 01, 1С → 02, зарплата → 03, первая работа → 04,
     главбух → 05 (но при опыте «с нуля» — 04, а 05 как следующий шаг).
     Обратная связь → тариф: сам → «Сам», ДЗ → «С куратором», наставник → «Персональный». */
  var GOAL_COURSE = { ip: 'nalogi-ip', c1: '1c-praktika', payroll: 'zarplata-kadry', job: 'buhgalter-s-nulya', chief: 'glavbuh' };
  var ALT_COURSE  = { 'nalogi-ip': '1c-praktika', '1c-praktika': 'buhgalter-s-nulya', 'zarplata-kadry': '1c-praktika', 'buhgalter-s-nulya': '1c-praktika', 'glavbuh': 'zarplata-kadry' };
  var FEEDBACK_TARIFF = { self: 'self', hw: 'curator', mentor: 'personal' };

  function recommend(a) {
    var courseId = GOAL_COURSE[a.goal];
    var altId = ALT_COURSE[courseId];
    var nextStep = false;
    if (a.goal === 'chief' && a.exp === 'zero') { courseId = 'buhgalter-s-nulya'; altId = 'glavbuh'; nextStep = true; }
    if (a.goal === 'c1' && a.exp === 'pro') altId = 'zarplata-kadry';
    var tariffId = FEEDBACK_TARIFF[a.feedback];
    var c = Saldo.course(courseId), t = Saldo.tariff(tariffId);

    var reasons = [];
    // 1. опыт
    if (nextStep) reasons.push('Сначала база: главным бухгалтером не становятся с нуля. Флагман даст основу и первую работу, а курс главбуха станет следующим шагом.');
    else if (a.exp === 'zero') reasons.push('Вы начинаете с нуля — «' + c.short + '» объясняет всё с азов, без знания терминов.');
    else if (a.exp === 'base') reasons.push('У вас уже есть база — не будем повторять очевидное, сразу перейдём к практике.');
    else reasons.push('Вы уже работаете бухгалтером — курс закроет пробелы и добавит новую специализацию.');
    // 2. время
    if (a.time === 'lt3') reasons.push('До 3 часов в неделю хватит: уроки по 15–25 минут, а ' + (t.access === 'навсегда' ? 'доступ навсегда' : 'доступ на ' + t.access) + ' позволяет идти в своём темпе.');
    else if (a.time === 'mid') reasons.push('3–6 часов в неделю — ровно столько, чтобы пройти программу за ' + c.duration + ' без спешки.');
    else reasons.push('6+ часов в неделю — пройдёте программу в срок и с запасом на дополнительную практику.');
    // 3. обратная связь
    if (a.feedback === 'self') reasons.push('Тариф «Сам»: видео, тесты и шпаргалки без доплаты за поддержку.');
    else if (a.feedback === 'hw') reasons.push('Тариф «С куратором»: каждое домашнее задание проверит практик, ошибки не закрепятся.');
    else reasons.push('Тариф «Персональный»: 3 личных созвона с автором и разбор вашего резюме или рабочего кейса.');

    var note = {
      now: 'Ближайший поток стартует 19 января — успеете подготовиться.',
      later: 'Оставьте заявку сейчас — менеджер подскажет даты следующего потока.',
      look: 'Не готовы решать? Начните с бесплатного первого урока.'
    }[a.start];

    return { course: c, tariff: t, alt: Saldo.course(altId), nextStep: nextStep, reasons: reasons, note: note };
  }
  Saldo.quizRecommend = recommend; // для тестов в консоли

  /* ---------- Разметка ---------- */
  var root = document.createElement('div');
  root.className = 'quiz';
  root.id = 'quiz';
  root.setAttribute('aria-hidden', 'true');
  root.innerHTML =
    '<div class="quiz__dialog" role="dialog" aria-modal="true" aria-labelledby="quiz-q">' +
      '<div class="quiz__top container">' +
        '<div class="quiz__meta"><span class="quiz__label">Подбор курса</span><span class="quiz__count num" data-quiz-count aria-live="polite"></span></div>' +
        '<div class="quiz__bar" aria-hidden="true">' + STEPS.map(function () { return '<span></span>'; }).join('') + '</div>' +
        '<div class="currency quiz__cur" data-currency-switch role="group" aria-label="Валюта цен">' +
          '<button type="button" data-cur="RUB" aria-label="Рубли">₽</button><button type="button" data-cur="USD" aria-label="Доллары">$</button><button type="button" data-cur="KZT" aria-label="Тенге">₸</button></div>' +
        '<button type="button" class="modal__close" data-quiz-close aria-label="Закрыть подбор">' + icon('x') + '</button>' +
      '</div>' +
      '<div class="quiz__body container" data-quiz-body></div>' +
    '</div>';
  document.body.appendChild(root);

  var body = root.querySelector('[data-quiz-body]');
  var countEl = root.querySelector('[data-quiz-count]');
  var bars = root.querySelectorAll('.quiz__bar span');
  var state = { step: 0, answers: {}, opener: null, dir: 1 };

  function renderStep() {
    var s = STEPS[state.step];
    countEl.textContent = 'Вопрос ' + (state.step + 1) + ' из ' + STEPS.length;
    bars.forEach(function (b, i) { b.className = i < state.step ? 'is-done' : (i === state.step ? 'is-current' : ''); });
    var chosen = state.answers[s.key];
    body.innerHTML =
      '<div class="quiz__step" data-dir="' + state.dir + '">' +
        '<h2 class="quiz__q" id="quiz-q" tabindex="-1">' + esc(s.q) + '</h2>' +
        '<div class="quiz__answers quiz__answers--' + s.answers.length + '" role="group" aria-labelledby="quiz-q">' +
          s.answers.map(function (a, i) {
            return '<button type="button" class="q-answer' + (chosen === a.id ? ' is-selected' : '') + '" data-answer="' + a.id + '" aria-pressed="' + (chosen === a.id) + '">' +
              '<span class="q-answer__key num" aria-hidden="true">' + (i + 1) + '</span>' +
              '<span class="q-answer__text"><b>' + esc(a.t) + '</b><span>' + esc(a.s) + '</span></span>' +
              '<span class="q-answer__check" aria-hidden="true">' + icon('check') + '</span>' +
            '</button>';
          }).join('') +
        '</div>' +
        '<div class="quiz__nav">' +
          (state.step > 0 ? '<button type="button" class="btn btn--outline" data-quiz-back>' + icon('arrow-left') + 'Назад</button>' : '<span></span>') +
          '<span class="quiz__hint">Можно нажать цифру на клавиатуре</span>' +
        '</div>' +
      '</div>';
    root.querySelector('#quiz-q').focus({ preventScroll: true });
    root.querySelector('.quiz__dialog').scrollTop = 0;
  }

  function renderResult() {
    var r = recommend(state.answers);
    var c = r.course, t = r.tariff, alt = r.alt;
    countEl.textContent = 'Готово';
    bars.forEach(function (b) { b.className = 'is-done'; });
    body.innerHTML =
      '<div class="quiz__step quiz__result" data-dir="1">' +
        '<h2 class="quiz__q" id="quiz-q" tabindex="-1">Вам подойдёт</h2>' +
        '<div class="result">' +
          '<article class="result__main">' +
            '<div class="result__head">' +
              '<span class="result__num" aria-hidden="true">' + c.num + '</span>' +
              '<div><h3 class="result__title">' + esc(c.title) + '</h3>' +
              '<p class="result__meta">' + esc(c.duration) + ', ' + c.lessons + ' уроков, старт ' + D.stream.startLabel + '</p></div>' +
            '</div>' +
            '<div class="result__price"><span class="pill pill--marker">Тариф «' + esc(t.name) + '»</span>' +
              '<b class="num" data-price="' + c.id + ':' + t.id + '"></b></div>' +
            '<h4 class="result__why">Почему вам подходит</h4>' +
            '<ul class="result__reasons">' + r.reasons.map(function (x) { return '<li>' + icon('check') + '<span>' + esc(x) + '</span></li>'; }).join('') + '</ul>' +
            '<p class="result__note">' + icon('calendar') + '<span>' + esc(r.note) + '</span></p>' +
            '<div class="result__actions">' +
              '<button type="button" class="btn btn--primary btn--lg" data-apply data-course="' + c.id + '" data-tariff="' + t.id + '">Оформить</button>' +
              (state.answers.start === 'look'
                ? '<button type="button" class="btn btn--outline btn--lg" data-consult data-course="' + c.id + '">Получить бесплатный урок</button>'
                : '<a class="btn btn--outline btn--lg" href="course.html?id=' + c.id + '">Программа курса</a>') +
            '</div>' +
          '</article>' +
          '<aside class="result__alt">' +
            '<p class="result__alt-label">' + (r.nextStep ? 'Следующий шаг после флагмана' : 'Ещё вариант') + '</p>' +
            '<h3>' + esc(alt.title) + '</h3>' +
            '<p class="muted">' + esc(alt.promise) + '</p>' +
            '<p class="result__alt-price">Тариф «' + esc(t.name) + '» — <b class="num" data-price="' + alt.id + ':' + t.id + '"></b></p>' +
            '<a class="btn btn--outline" href="course.html?id=' + alt.id + '">Подробнее о курсе</a>' +
            '<button type="button" class="btn btn--ink result__restart" data-quiz-restart>' + icon('refresh') + 'Пройти заново</button>' +
          '</aside>' +
        '</div>' +
      '</div>';
    Saldo.renderPrices(body);
    Saldo.store.set('quizResult', { course: c.id, tariff: t.id, answers: state.answers });
    root.querySelector('#quiz-q').focus({ preventScroll: true });
    root.querySelector('.quiz__dialog').scrollTop = 0;
  }

  function choose(id) {
    var s = STEPS[state.step];
    state.answers[s.key] = id;
    root.querySelectorAll('.q-answer').forEach(function (b) {
      var on = b.getAttribute('data-answer') === id;
      b.classList.toggle('is-selected', on);
      b.setAttribute('aria-pressed', String(on));
    });
    setTimeout(function () {
      state.dir = 1;
      if (state.step < STEPS.length - 1) { state.step++; renderStep(); }
      else renderResult();
    }, 220);
  }

  /* ---------- Открытие / закрытие ---------- */
  Saldo.openQuiz = function (opener) {
    state.opener = opener || document.activeElement;
    state.step = 0; state.answers = {}; state.dir = 1;
    var pre = opener && opener.getAttribute && opener.getAttribute('data-quiz-answer');
    root.classList.add('is-open');
    root.setAttribute('aria-hidden', 'false');
    document.body.classList.add('is-locked');
    if (pre) { state.answers.exp = pre; state.step = 1; }
    renderStep();
  };
  function close() {
    if (!root.classList.contains('is-open')) return;
    root.classList.remove('is-open');
    root.setAttribute('aria-hidden', 'true');
    if (!document.querySelector('.modal.is-open')) document.body.classList.remove('is-locked');
    if (state.opener && state.opener.focus) state.opener.focus();
  }
  Saldo.closeQuiz = close;

  root.addEventListener('click', function (e) {
    var t = e.target;
    var ans = t.closest('[data-answer]');
    if (ans) { choose(ans.getAttribute('data-answer')); return; }
    if (t.closest('[data-quiz-back]')) { state.dir = -1; state.step = Math.max(0, state.step - 1); renderStep(); return; }
    if (t.closest('[data-quiz-restart]')) { state.step = 0; state.answers = {}; state.dir = -1; renderStep(); return; }
    if (t.closest('[data-quiz-close]')) { close(); return; }
    if (t.closest('a[href]')) close();
  });

  document.addEventListener('keydown', function (e) {
    if (!root.classList.contains('is-open') || document.querySelector('.modal.is-open')) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    var n = parseInt(e.key, 10);
    var btns = root.querySelectorAll('.q-answer');
    if (n >= 1 && n <= btns.length && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); btns[n - 1].click(); return; }
    if (e.key === 'Tab') {
      var list = Array.prototype.filter.call(root.querySelectorAll('a[href], button:not([disabled])'), function (el) { return el.offsetParent !== null; });
      if (!list.length) return;
      var first = list[0], last = list[list.length - 1];
      if (e.shiftKey && (document.activeElement === first || !root.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* цена в результате следует за валютой */
  document.addEventListener('saldo:currency', function () { Saldo.renderPrices(body); });

  Saldo.renderPrices();
  if (location.hash === '#quiz') Saldo.openQuiz();
})();
