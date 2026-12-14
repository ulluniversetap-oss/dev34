// ЖК «Герои поколений» — скрипты главного экрана (перенос из «Жить хорошо»)

/* Мобильное меню */
(function () {
  const nav = document.getElementById('mobileNav');
  const burger = document.querySelector('[data-burger]');
  if (!nav || !burger) return;
  function toggle(forceClose) {
    const willOpen = forceClose === true ? false : !nav.classList.contains('is-open');
    nav.classList.toggle('is-open', willOpen);
    burger.classList.toggle('is-open', willOpen);
    burger.setAttribute('aria-expanded', String(willOpen));
    burger.setAttribute('aria-label', willOpen ? 'Закрыть меню' : 'Открыть меню');
    document.body.classList.toggle('nav-open', willOpen);
  }
  burger.addEventListener('click', () => toggle());
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) toggle(true); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') toggle(true); });
})();

/* Шапка: на ПК после прокрутки становится плавающей капсулой,
   на мобильном получает тёмную подложку */
(function () {
  const h = document.querySelector('.header');
  if (!h) return;
  const sp = document.createElement('div');
  sp.className = 'header-spacer';
  sp.setAttribute('aria-hidden', 'true');
  h.insertAdjacentElement('afterend', sp);
  let bottom = 140;
  function upd() {
    const y = window.pageYOffset || document.documentElement.scrollTop;
    const desk = window.innerWidth > 900;
    if (desk && !h.classList.contains('is-stuck')) {
      document.documentElement.style.setProperty('--hdr-h', h.offsetHeight + 'px');
      bottom = h.offsetTop + h.offsetHeight;
    }
    h.classList.toggle('is-stuck', y > (desk ? bottom + 40 : 16));
  }
  window.addEventListener('resize', upd);
  window.addEventListener('scroll', upd, { passive: true });
  upd();
})();

/* О проекте: блок закреплён, дом поднимается и заходит на надпись */
(function () {
  var stage = document.querySelector('[data-about-stage]');
  if (!stage || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var pin = stage.querySelector('.about__pin');
  var ticking = false;
  function update() {
    ticking = false;
    var r = stage.getBoundingClientRect();
    var stickTop = parseFloat(getComputedStyle(pin).top) || 0;
    var run = r.height - pin.offsetHeight;          // путь, пока блок закреплён
    var p = run > 0 ? (stickTop - r.top) / run : 1;
    p = Math.max(0, Math.min(1, p));
    p = 1 - Math.pow(1 - p, 2);                      // мягкое торможение в конце
    stage.style.setProperty('--p', p.toFixed(4));
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  update();
})();

/* ===== Генплан =====
 * Данные очередей и объектов. Сейчас — ДЕМО-цифры для вёрстки.
 * Потом: подтягивать из MacroCRM в loadGenplanData() и вернуть объект той же формы.
 */
var GENPLAN_DEMO = {
  queues: {
    q1: { title: '1-я очередь', tags: ['Дома сданы', 'Квартиры с ключами'],
          rooms: [['Студии', 4, 3.1], ['1-комнатные', 6, 3.9], ['2-комнатные', 3, 5.6]], link: '#layouts' },
    q2: { title: '2-я очередь', tags: ['Открыты продажи', 'Сдача — 2026'],
          rooms: [['Студии', 18, 2.9], ['1-комнатные', 41, 3.7], ['2-комнатные', 27, 5.2], ['3-комнатные', 9, 7.1]], link: '#layouts' },
    q3: { title: '3-я очередь', tags: ['Старт продаж', 'Сдача — 2027'],
          rooms: [['Студии', 22, 2.8], ['1-комнатные', 35, 3.6], ['2-комнатные', 30, 5.0], ['3-комнатные', 12, 6.9]], link: '#layouts' }
  },
  infra: {
    school: { title: 'Школа', sub: 'В шаговой доступности от домов' },
    kg1:    { title: 'Детский сад', sub: 'Внутри квартала' },
    kg2:    { title: 'Детский сад', sub: 'Рядом с 3-й очередью' },
    park1:  { title: 'Парк', sub: 'Срок реализации — 2028 год' },
    park2:  { title: 'Парк', sub: 'Срок реализации — 2029 год' },
    admin:  { title: 'Административное здание', sub: '' },
    mall:   { title: 'ТРЦ «Мармелад»', sub: '' },
    tower:  { title: 'Главная высота города', sub: '' }
  }
};

function loadGenplanData() {
  // TODO MacroCRM: заменить на fetch к API и привести ответ к форме GENPLAN_DEMO
  return Promise.resolve(GENPLAN_DEMO);
}

(function () {
  var frame = document.querySelector('[data-genplan]');
  if (!frame) return;
  var map = frame.querySelector('.genplan__map');
  var scroller = frame.querySelector('.genplan__scroll');
  var card = frame.querySelector('[data-card]');
  var cut = frame.querySelector('.gp-cut');
  var zones = frame.querySelectorAll('.gp-zone');
  var marks = frame.querySelectorAll('.gp-house, .gp-poi');
  var data = { queues: {}, infra: {} };
  var pinned = null;
  var mobile = window.matchMedia('(max-width: 900px)');

  function each(list, fn) { Array.prototype.forEach.call(list, fn); }
  var BTN_ARROW = '<span class="btn__icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7 17 17 7M9 7h8v8"/></svg></span>';
  function esc(s) { return String(s).replace(/[&<>"]/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]; }); }
  function price(m) { return 'от ' + String(m.toFixed(1)).replace('.', ',') + ' млн ₽'; }
  function plural(n, a, b, c) { var m = n % 10, h = n % 100; return m === 1 && h !== 11 ? a : (m >= 2 && m <= 4 && (h < 12 || h > 14) ? b : c); }
  function sum(q) { return q.rooms.reduce(function (s, r) { return s + r[1]; }, 0); }

  function cardHtml(id) {
    var q = data.queues[id], p = data.infra[id];
    var close = '<button class="gp-card__close" type="button" data-close aria-label="Закрыть">×</button>';
    if (q) {
      var n = sum(q);
      return close + '<p class="gp-card__title">' + esc(q.title) + '</p>' +
        '<ul class="gp-card__tags">' + q.tags.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' +
        '<ul class="gp-card__rows">' + q.rooms.map(function (r) {
          return '<li><span>' + esc(r[0]) + '</span><b>' + r[1] + '</b><span>' + price(r[2]) + '</span></li>';
        }).join('') + '</ul>' +
        '<a class="btn btn--block" href="' + esc(q.link) + '">Смотреть ' + n + ' ' + plural(n, 'квартиру', 'квартиры', 'квартир') + BTN_ARROW + '</a>';
    }
    if (p) return close + '<p class="gp-card__title">' + esc(p.title) + '</p>' + (p.sub ? '<p class="gp-card__sub">' + esc(p.sub) + '</p>' : '');
    return '';
  }

  function placeCard(mark) {
    if (mobile.matches) {
      // на телефоне карточка снизу, а карту подкручиваем, чтобы маркер был по центру
      var target = mark.offsetLeft - scroller.clientWidth / 2;
      scroller.scrollTo({ left: Math.max(0, target), behavior: 'smooth' });
      return;
    }
    var f = frame.getBoundingClientRect(), m = mark.getBoundingClientRect();
    var w = card.offsetWidth, h = card.offsetHeight, gap = 16;
    var x = m.right - f.left + gap;
    if (x + w > f.width - 12) x = m.left - f.left - gap - w;
    var y = m.top - f.top + m.height / 2 - h / 2;
    y = Math.max(12, Math.min(y, f.height - h - 12));
    card.style.left = Math.max(12, x) + 'px';
    card.style.top = y + 'px';
  }

  function show(id, mark) {
    var zone = frame.querySelector('.gp-zone[data-id="' + id + '"]');
    each(zones, function (z) { z.classList.toggle('is-hot', z === zone); });
    each(marks, function (k) { k.classList.toggle('is-hot', k.getAttribute('data-id') === id); });
    cut.setAttribute('points', zone ? zone.getAttribute('points') : '');
    frame.classList.add('is-focus');
    card.innerHTML = cardHtml(id);
    card.hidden = !card.innerHTML;
    if (!card.hidden) placeCard(mark);
  }
  function hide() {
    if (pinned) return;
    frame.classList.remove('is-focus');
    each(zones, function (z) { z.classList.remove('is-hot'); });
    each(marks, function (k) { k.classList.remove('is-hot'); });
    card.hidden = true;
  }

  // Один общий таймер скрытия: раньше таймер ухода с одной плашки
  // срабатывал уже после наведения на другую и прятал её карточку.
  var hideTimer = null;
  function cancelHide() { clearTimeout(hideTimer); hideTimer = null; }
  function hideSoon() {
    cancelHide();
    hideTimer = setTimeout(function () {
      if (!card.matches(':hover') && !frame.querySelector('.gp-house:hover, .gp-poi:hover')) hide();
    }, 220); // запас, чтобы успеть перевести курсор на карточку
  }

  each(marks, function (k) {
    var id = k.getAttribute('data-id');
    k.addEventListener('mouseenter', function () { cancelHide(); if (!pinned) show(id, k); });
    k.addEventListener('mouseleave', hideSoon);
    k.addEventListener('focus', function () { if (!pinned) show(id, k); });
    k.addEventListener('click', function (e) {
      e.stopPropagation();
      if (pinned === id) { pinned = null; hide(); return; }
      pinned = id; show(id, k);
    });
  });
  card.addEventListener('mouseenter', cancelHide);
  card.addEventListener('mouseleave', hideSoon);
  card.addEventListener('click', function (e) {
    if (e.target.closest('[data-close]')) { pinned = null; hide(); }
  });
  document.addEventListener('click', function (e) {
    if (pinned && !card.contains(e.target)) { pinned = null; hide(); }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && pinned) { pinned = null; hide(); } });

  frame.querySelector('[data-infra]').addEventListener('change', function (e) {
    frame.classList.toggle('is-no-infra', !e.target.checked);
    if (pinned && data.infra[pinned]) { pinned = null; hide(); }
  });

  var fs = frame.querySelector('[data-fullscreen]');
  if (!frame.requestFullscreen) fs.hidden = true;
  fs.addEventListener('click', function () {
    if (document.fullscreenElement) document.exitFullscreen(); else frame.requestFullscreen();
  });

  loadGenplanData().then(function (d) {
    data = d;
    var total = 0;
    each(frame.querySelectorAll('.gp-house'), function (k) {
      var q = data.queues[k.getAttribute('data-id')];
      if (!q) return;
      var n = sum(q); total += n;
      k.querySelector('[data-count]').textContent = n + ' ' + plural(n, 'квартира', 'квартиры', 'квартир');
    });
    each(frame.querySelectorAll('.gp-poi'), function (k) {
      var p = data.infra[k.getAttribute('data-id')];
      if (p) { k.querySelector('[data-title]').textContent = p.title; k.setAttribute('aria-label', p.title); }
    });
    if (total) frame.querySelector('[data-total]').textContent = 'Смотреть ' + total + ' ' + plural(total, 'квартиру', 'квартиры', 'квартир');
  });

  // на телефоне сразу показываем середину карты
  if (mobile.matches) requestAnimationFrame(function () { scroller.scrollLeft = (scroller.scrollWidth - scroller.clientWidth) * 0.3; });
})();


/* Презентация: видео грузится, только когда баннер рядом с экраном.
   Свой ролик (вид сверху на ЖК), крутится целиком и чуть медленнее. */
(function () {
  var v = document.querySelector('[data-deck-video]');
  if (!v) return;
  var START = 0, RATE = 0.7; // ролик короткий (вид сверху, 5,8 с) — крутим целиком, чуть медленнее
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return; // остаётся постер
  function load() {
    [].forEach.call(v.querySelectorAll('source[data-src]'), function (s) { s.src = s.getAttribute('data-src'); });
    v.load();
    v.addEventListener('loadedmetadata', function () { v.currentTime = START; v.playbackRate = RATE; v.play().catch(function () {}); }, { once: true });
    // зацикливаем только кусок от START до конца
    v.addEventListener('timeupdate', function () { if (v.currentTime < START - 0.2) v.currentTime = START; });
    v.addEventListener('play', function () { v.playbackRate = RATE; });
  }
  if (!('IntersectionObserver' in window)) { load(); return; }
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) { if (v.src || v.currentSrc) v.pause(); return; }
      if (!v.currentSrc) load(); else v.play().catch(function () {});
    });
  }, { rootMargin: '300px 0px' });
  io.observe(v);
})();


/* Очереди: слайдер фона в карточке — кнопки «назад/вперёд» справа снизу. */
(function () {
  [].forEach.call(document.querySelectorAll('[data-qcard]'), function (card) {
    var imgs = card.querySelectorAll('.qcard__bg'), cur = 0;
    if (imgs.length < 2) return;
    function go(i) {
      cur = (i + imgs.length) % imgs.length;
      [].forEach.call(imgs, function (im, k) {
        if (k === cur) im.loading = 'eager';
        im.classList.toggle('is-active', k === cur);
      });
      var nx = imgs[(cur + 1) % imgs.length]; nx.loading = 'eager'; // следующее подгружаем заранее
    }
    card.querySelector('[data-qcard-prev]').addEventListener('click', function () { go(cur - 1); });
    card.querySelector('[data-qcard-next]').addEventListener('click', function () { go(cur + 1); });
  });
})();

/* Главное о ЖК: вкладки (с клавиатурой ←/→) и раскрытие описания в карточке. */
(function () {
  var root = document.querySelector('.feats');
  if (!root) return;
  var tabs = [].slice.call(root.querySelectorAll('[role="tab"]'));
  function select(t, focus) {
    tabs.forEach(function (x) {
      var on = x === t;
      x.setAttribute('aria-selected', on ? 'true' : 'false');
      x.tabIndex = on ? 0 : -1;
      document.getElementById(x.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) t.focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { select(t); });
    t.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      select(tabs[(i + d + tabs.length) % tabs.length], true);
    });
  });
  [].forEach.call(root.querySelectorAll('.feat__go'), function (b) {
    b.addEventListener('click', function () {
      var card = b.closest('.feat'), open = !card.classList.contains('is-open');
      card.classList.toggle('is-open', open);
      b.setAttribute('aria-expanded', open ? 'true' : 'false');
      b.setAttribute('aria-label', open ? 'Свернуть' : 'Подробнее');
    });
  });
})();

/* Видео о проекте: слайдер из двух роликов. Видео грузится только по нажатию
   на «Play»; при перелистывании ролик останавливается и снова показывается обложка. */
(function () {
  var root = document.querySelector('.videos');
  if (!root) return;
  var slides = [].slice.call(root.querySelectorAll('[data-video-slide]'));
  var cur = 0, curEl = root.querySelector('[data-video-cur]');
  var sd = window.matchMedia('(max-width: 900px)').matches;
  function stop(s) {
    var v = s.querySelector('video');
    if (v) { v.pause(); v.remove(); }
    s.classList.remove('is-playing');
  }
  function go(i) {
    stop(slides[cur]);
    cur = (i + slides.length) % slides.length;
    slides.forEach(function (s, k) {
      s.classList.toggle('is-active', k === cur);
      if (k === cur) s.removeAttribute('aria-hidden'); else s.setAttribute('aria-hidden', 'true');
    });
    if (curEl) curEl.textContent = cur + 1;
  }
  root.querySelector('[data-video-prev]').addEventListener('click', function () { go(cur - 1); });
  root.querySelector('[data-video-next]').addEventListener('click', function () { go(cur + 1); });
  slides.forEach(function (s) {
    s.querySelector('[data-video-play]').addEventListener('click', function () {
      var v = document.createElement('video');
      v.src = s.getAttribute(sd ? 'data-src-sd' : 'data-src-hd');
      v.controls = true; v.playsInline = true; v.preload = 'auto';
      s.appendChild(v);
      s.classList.add('is-playing');
      var p = v.play(); if (p && p.catch) p.catch(function () {});
      v.focus();
    });
  });
})();

/* Планировки: лупа открывает планировку крупно в окне поверх страницы. */
(function () {
  var dlg = document.querySelector('[data-plan-dialog]');
  if (!dlg || typeof dlg.showModal !== 'function') return;
  var img = dlg.querySelector('img');
  [].forEach.call(document.querySelectorAll('[data-plan-zoom]'), function (b) {
    b.addEventListener('click', function () {
      var src = b.parentNode.querySelector('img');
      img.src = src.currentSrc || src.src; img.alt = src.alt;
      dlg.showModal();
    });
  });
  dlg.querySelector('[data-plan-close]').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); }); // клик по фону
})();

/* Планировки: клик по карточке (кроме лупы и самой кнопки) = клик по «Смотреть подробнее». */
(function () {
  [].forEach.call(document.querySelectorAll('.plan'), function (card) {
    var link = card.querySelector('.plan__more');
    if (!link) return;
    card.addEventListener('click', function (e) {
      if (e.target.closest('a, button')) return;
      window.open(link.href, '_blank', 'noopener');
    });
  });
})();
