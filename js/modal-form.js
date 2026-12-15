/* =========================================================
   «Сальдо» — модальное окно заявки.
   Saldo.openApplication({ courseId, tariffId })  — оформление тарифа
   Saldo.openApplication(null)                    — «Получить консультацию»
   Это демо: данные никуда не отправляются.
   ========================================================= */
(function () {
  'use strict';
  var D = window.SALDO_DATA;
  var Saldo = window.Saldo;
  var esc = Saldo.escape;
  var icon = function (name, cls) { return '<svg class="i ' + (cls || '') + '" aria-hidden="true"><use href="#i-' + name + '"/></svg>'; };

  var state = { mode: 'order', courseId: null, tariffId: null, opener: null };

  /* ---------- Разметка ---------- */
  var courseOptions = D.courses.map(function (c) {
    return '<option value="' + c.id + '">' + esc(c.title) + '</option>';
  }).join('');
  var tariffOptions = D.tariffs.map(function (t) {
    return '<option value="' + t.id + '">' + esc(t.name) + '</option>';
  }).join('');
  var currencyOptions = Object.keys(D.currencies).map(function (k) {
    return '<option value="' + k + '">' + D.currencies[k].symbol + '</option>';
  }).join('');

  var root = document.createElement('div');
  root.className = 'modal';
  root.id = 'apply-modal';
  root.setAttribute('aria-hidden', 'true');
  root.innerHTML =
    '<div class="modal__backdrop" data-close></div>' +
    '<div class="modal__dialog" role="dialog" aria-modal="true" aria-labelledby="apply-title">' +
      '<div class="modal__top">' +
        '<h2 class="modal__title" id="apply-title" tabindex="-1">Заявка на обучение</h2>' +
        '<button type="button" class="modal__close" data-close aria-label="Закрыть окно">' + icon('x') + '</button>' +
      '</div>' +
      '<div class="modal__body">' +
        '<div data-view="form">' +
          '<div class="order" data-order>' +
            '<p class="order__kicker">Вы оформляете</p>' +
            '<p class="order__line" data-order-line></p>' +
            '<span class="order__price num" data-order-price aria-live="polite"></span>' +
            '<ul class="order__list" data-order-list></ul>' +
            '<div class="order__selects">' +
              '<div class="field"><label class="field__label" for="f-course">Курс</label><select class="select" id="f-course" name="course">' + courseOptions + '</select></div>' +
              '<div class="field"><label class="field__label" for="f-tariff">Тариф</label><select class="select" id="f-tariff" name="tariff">' + tariffOptions + '</select></div>' +
              '<div class="field"><label class="field__label" for="f-cur">Валюта</label><select class="select" id="f-cur" name="currency">' + currencyOptions + '</select></div>' +
            '</div>' +
          '</div>' +
          '<div class="order" data-consult-intro hidden>' +
            '<p class="order__line">Поможем выбрать курс и тариф</p>' +
            '<p class="muted" style="margin-top:8px">Менеджер позвонит, расскажет о программе и ответит на вопросы. Разговор займёт 10–15 минут и ни к чему не обязывает.</p>' +
            '<div class="field" style="margin-top:16px"><label class="field__label" for="f-interest">Какой курс интересует</label><select class="select" id="f-interest" name="interest"><option value="">Пока не знаю, помогите выбрать</option>' + courseOptions + '</select></div>' +
          '</div>' +
          '<form class="form" novalidate>' +
            '<div class="field" data-field="name"><label class="field__label" for="f-name">Как вас зовут</label>' +
              '<input class="input" id="f-name" name="name" type="text" autocomplete="name" placeholder="Мария" aria-describedby="e-name">' +
              '<p class="field__error" id="e-name" aria-live="polite"></p></div>' +
            '<div class="form__row form__row--2">' +
              '<div class="field" data-field="phone"><label class="field__label" for="f-phone">Телефон</label>' +
                '<input class="input num" id="f-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="+7 (900) 000-00-00" aria-describedby="e-phone">' +
                '<p class="field__error" id="e-phone" aria-live="polite"></p></div>' +
              '<div class="field" data-field="contact"><label class="field__label" for="f-contact">Email или Telegram</label>' +
                '<input class="input" id="f-contact" name="contact" type="text" autocomplete="email" autocapitalize="off" spellcheck="false" placeholder="mail@site.ru или @nick" aria-describedby="e-contact">' +
                '<p class="field__error" id="e-contact" aria-live="polite"></p></div>' +
            '</div>' +
            '<div class="field"><label class="field__label" for="f-comment">Комментарий <span class="opt">— необязательно</span></label>' +
              '<textarea class="textarea" id="f-comment" name="comment" rows="3" placeholder="Например, удобное время для звонка"></textarea></div>' +
            '<div class="field" data-field="consent">' +
              '<label class="checkbox"><input type="checkbox" name="consent" id="f-consent" aria-describedby="e-consent">' +
              '<span>Согласен(на) на обработку персональных данных и принимаю <a href="privacy.html" target="_blank" rel="noopener">политику конфиденциальности</a></span></label>' +
              '<p class="field__error" id="e-consent" aria-live="polite"></p></div>' +
            '<button type="submit" class="btn btn--primary btn--lg btn--block">' +
              '<svg class="i spinner" aria-hidden="true"><use href="#i-loader"/></svg><span class="btn__label">Отправить заявку</span></button>' +
            '<p class="form__note">Демо-версия: заявка никуда не отправляется.</p>' +
          '</form>' +
        '</div>' +
        '<div data-view="success" hidden>' +
          '<div class="success">' +
            '<div class="success__icon">' + icon('check') + '</div>' +
            '<h3 tabindex="-1" data-success-title>Заявка принята!</h3>' +
            '<p>Менеджер свяжется с вами в течение 15 минут в рабочее время.</p>' +
            '<div class="order"><dl class="summary-table" data-success-summary></dl></div>' +
            '<div class="success__actions">' +
              '<a class="btn btn--primary btn--lg" href="cabinet.html?demo=1">Перейти в демо-кабинет</a>' +
              '<button type="button" class="btn btn--outline" data-close>Вернуться на сайт</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';
  document.body.appendChild(root);

  var $ = function (s) { return root.querySelector(s); };
  var dialog = $('.modal__dialog');
  var form = $('form');
  var fCourse = $('#f-course'), fTariff = $('#f-tariff'), fCur = $('#f-cur');
  var fName = $('#f-name'), fPhone = $('#f-phone'), fContact = $('#f-contact'), fConsent = $('#f-consent');
  var submitBtn = form.querySelector('[type="submit"]');

  /* ---------- Сводка заказа (обновляется на лету) ---------- */
  function renderOrder() {
    var c = Saldo.course(fCourse.value), t = Saldo.tariff(fTariff.value), cur = Saldo.getCurrency();
    fCur.value = cur;
    $('[data-order-line]').innerHTML = 'Курс «' + esc(c.title) + '», тариф «' + esc(t.name) + '»';
    $('[data-order-price]').textContent = Saldo.priceOf(c.id, t.id, cur);
    $('[data-order-list]').innerHTML = t.summary.map(function (s) {
      return '<li>' + icon('check') + '<span>' + esc(s) + '</span></li>';
    }).join('');
    updatePhoneMode();
  }
  fCourse.addEventListener('change', renderOrder);
  fTariff.addEventListener('change', renderOrder);
  fCur.addEventListener('change', function () { Saldo.setCurrency(fCur.value); });
  document.addEventListener('saldo:currency', function () { if (state.mode === 'order') renderOrder(); else updatePhoneMode(); });

  /* ---------- Маска телефона ----------
     ₽ и ₸: +7 (XXX) XXX-XX-XX; $: международный номер +XXXXXXXXXXX (10–15 цифр) */
  function isRuKz() { return Saldo.getCurrency() !== 'USD'; }
  function maskRu(value) {
    var d = value.replace(/\D/g, '');
    if (d[0] === '8' || d[0] === '7') d = d.slice(1);
    d = d.slice(0, 10);
    if (!d.length) return value.indexOf('+') === 0 ? '+7 ' : '';
    var out = '+7 (' + d.slice(0, 3);
    if (d.length >= 3) out += ') ' + d.slice(3, 6);
    if (d.length >= 6) out += '-' + d.slice(6, 8);
    if (d.length >= 8) out += '-' + d.slice(8, 10);
    return out;
  }
  function maskIntl(value) {
    var d = value.replace(/\D/g, '').slice(0, 15);
    return d ? '+' + d : '';
  }
  function updatePhoneMode() {
    fPhone.placeholder = isRuKz() ? '+7 (900) 000-00-00' : '+1 555 000 0000';
    if (fPhone.value) fPhone.value = isRuKz() ? maskRu(fPhone.value) : maskIntl(fPhone.value);
  }
  fPhone.addEventListener('input', function () {
    var atEnd = fPhone.selectionStart === fPhone.value.length;
    fPhone.value = isRuKz() ? maskRu(fPhone.value) : maskIntl(fPhone.value);
    if (atEnd) fPhone.setSelectionRange(fPhone.value.length, fPhone.value.length);
  });
  fPhone.addEventListener('focus', function () { if (!fPhone.value && isRuKz()) fPhone.value = '+7 ('; });
  fPhone.addEventListener('blur', function () { if (/^\+7 \(?$/.test(fPhone.value)) fPhone.value = ''; });

  /* ---------- Валидация ---------- */
  var rules = {
    name: function () {
      var v = fName.value.trim();
      if (!v) return 'Напишите, как к вам обращаться';
      if (v.length < 2 || !/[A-Za-zА-Яа-яЁёӘәҒғҚқҢңӨөҰұҮүҺһІі]/.test(v)) return 'Имя должно содержать хотя бы 2 буквы';
      return '';
    },
    phone: function () {
      var d = fPhone.value.replace(/\D/g, '');
      if (!d) return 'Укажите телефон — по нему перезвонит менеджер';
      if (isRuKz() ? d.length !== 11 : (d.length < 10 || d.length > 15)) return 'Проверьте номер: не хватает цифр';
      return '';
    },
    contact: function () {
      var v = fContact.value.trim();
      if (!v) return 'Укажите email или ник в Telegram';
      var email = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
      var tg = /^@?[A-Za-z][A-Za-z0-9_]{4,31}$/.test(v) || /^(https?:\/\/)?t\.me\/[A-Za-z][A-Za-z0-9_]{4,31}$/.test(v);
      return email || tg ? '' : 'Нужен email (mail@site.ru) или Telegram (@nick, от 5 символов)';
    },
    consent: function () { return fConsent.checked ? '' : 'Без согласия мы не сможем обработать заявку'; }
  };
  var inputs = { name: fName, phone: fPhone, contact: fContact, consent: fConsent };

  function check(key) {
    var msg = rules[key]();
    var field = root.querySelector('[data-field="' + key + '"]');
    field.classList.toggle('is-invalid', !!msg);
    inputs[key].setAttribute('aria-invalid', msg ? 'true' : 'false');
    field.querySelector('.field__error').textContent = msg;
    return !msg;
  }
  Object.keys(inputs).forEach(function (key) {
    var el = inputs[key];
    el.addEventListener('blur', function () { if (el.value || key === 'consent') check(key); });
    el.addEventListener(key === 'consent' ? 'change' : 'input', function () {
      if (root.querySelector('[data-field="' + key + '"]').classList.contains('is-invalid')) check(key);
    });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var firstBad = null;
    Object.keys(rules).forEach(function (key) { if (!check(key) && !firstBad) firstBad = inputs[key]; });
    if (firstBad) { firstBad.focus(); return; }

    var cur = Saldo.getCurrency();
    var payload = {
      type: state.mode === 'order' ? 'order' : 'consultation',
      course: state.mode === 'order' ? fCourse.value : ($('#f-interest').value || null),
      tariff: state.mode === 'order' ? fTariff.value : null,
      currency: cur,
      price: state.mode === 'order' ? Saldo.course(fCourse.value).prices[cur][Saldo.tariffIndex(fTariff.value)] : null,
      name: fName.value.trim(),
      phone: fPhone.value.trim(),
      contact: fContact.value.trim(),
      comment: $('#f-comment').value.trim(),
      page: location.pathname,
      createdAt: new Date().toISOString()
    };

    submitBtn.disabled = true;
    submitBtn.classList.add('is-loading');
    submitBtn.querySelector('.btn__label').textContent = 'Отправляем…';

    // TODO: подключить реальную отправку заявки.
    // Здесь отправьте payload в CRM или вебхук, например:
    //   fetch('https://your-crm.example/api/leads', {
    //     method: 'POST',
    //     headers: { 'Content-Type': 'application/json' },
    //     body: JSON.stringify(payload)
    //   }).then(showSuccess).catch(showError);
    // Сейчас это демо: имитируем отправку задержкой ~1 секунда.
    setTimeout(function () {
      Saldo.store.set('lastOrder', payload);
      showSuccess(payload);
    }, 1000);
  });

  function showSuccess(p) {
    var rows = [];
    if (p.type === 'order') {
      var c = Saldo.course(p.course), t = Saldo.tariff(p.tariff);
      rows.push(['Курс', c.title], ['Тариф', t.name], ['Стоимость', Saldo.format(p.price, p.currency)], ['Старт', D.stream.startLabel + ' 2027']);
    } else {
      rows.push(['Тема', p.course ? 'Курс «' + Saldo.course(p.course).title + '»' : 'Подбор курса']);
    }
    rows.push(['Имя', p.name], ['Телефон', p.phone], ['Связь', p.contact]);
    $('[data-success-summary]').innerHTML = rows.map(function (r) {
      return '<div><dt>' + esc(r[0]) + '</dt><dd class="num">' + esc(r[1]) + '</dd></div>';
    }).join('');
    $('[data-view="form"]').hidden = true;
    $('[data-view="success"]').hidden = false;
    $('#apply-title').textContent = 'Готово';
    $('.modal__body').scrollTop = 0;
    $('[data-success-title]').focus();
  }

  function resetForm() {
    form.reset();
    Object.keys(inputs).forEach(function (k) {
      var f = root.querySelector('[data-field="' + k + '"]');
      f.classList.remove('is-invalid');
      f.querySelector('.field__error').textContent = '';
      inputs[k].removeAttribute('aria-invalid');
    });
    submitBtn.disabled = false;
    submitBtn.classList.remove('is-loading');
    submitBtn.querySelector('.btn__label').textContent = 'Отправить заявку';
    $('[data-view="form"]').hidden = false;
    $('[data-view="success"]').hidden = true;
  }

  /* ---------- Открытие / закрытие, фокус ---------- */
  var FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

  Saldo.openApplication = function (opts, opener) {
    resetForm();
    state.opener = opener || document.activeElement;
    if (opts && opts.courseId) {
      state.mode = 'order';
      fCourse.value = Saldo.course(opts.courseId) ? opts.courseId : D.courses[0].id;
      fTariff.value = Saldo.tariff(opts.tariffId) ? opts.tariffId : 'curator';
      $('[data-order]').hidden = false;
      $('[data-consult-intro]').hidden = true;
      $('#apply-title').textContent = 'Заявка на обучение';
      submitBtn.querySelector('.btn__label').textContent = 'Отправить заявку';
      renderOrder();
    } else {
      state.mode = 'consult';
      $('[data-order]').hidden = true;
      $('[data-consult-intro]').hidden = false;
      $('#f-interest').value = (opts && opts.interest) || '';
      $('#apply-title').textContent = 'Получить консультацию';
      submitBtn.querySelector('.btn__label').textContent = 'Жду звонка';
      updatePhoneMode();
    }
    root.classList.add('is-open');
    root.setAttribute('aria-hidden', 'false');
    document.body.classList.add('is-locked');
    $('.modal__body').scrollTop = 0;
    setTimeout(function () { $('#apply-title').focus(); }, 60);
  };

  function close() {
    if (!root.classList.contains('is-open')) return;
    root.classList.remove('is-open');
    root.setAttribute('aria-hidden', 'true');
    if (!document.querySelector('.quiz.is-open')) document.body.classList.remove('is-locked');
    if (state.opener && state.opener.focus) state.opener.focus();
  }
  Saldo.closeApplication = close;

  root.addEventListener('click', function (e) { if (e.target.closest('[data-close]')) close(); });
  document.addEventListener('keydown', function (e) {
    if (!root.classList.contains('is-open')) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key === 'Tab') {
      var list = Array.prototype.filter.call(dialog.querySelectorAll(FOCUSABLE), function (el) { return el.offsetParent !== null; });
      if (!list.length) return;
      var first = list[0], last = list[list.length - 1];
      if (e.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* Экранная клавиатура: держим активное поле в зоне видимости */
  root.addEventListener('focusin', function (e) {
    if (!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || window.innerWidth > 639) return;
    setTimeout(function () { e.target.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 300);
  });

  /* Глубокие ссылки: параметр apply (значение курс:тариф) или якорь #consult,
     например index.html с параметром apply=glavbuh:personal в адресе */
  var m = /[?&]apply=([\w-]+):([\w-]+)/.exec(location.search);
  if (m) Saldo.openApplication({ courseId: m[1], tariffId: m[2] });
  else if (location.hash === '#consult') Saldo.openApplication(null);
})();
