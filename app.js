(function () {
  'use strict';
  const SEEN = 'romchyk-games-seen', SOUND = 'romchyk-games-sound', GAMES = window.GAMES;
  const $ = function (id) { return document.getElementById(id); };
  const get = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const set = function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* приватний режим */ } };

  function seen() { try { const a = JSON.parse(get(SEEN)); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function fresh(g) { const s = seen(); return g.news.filter(function (n) { return s.indexOf(n.id) < 0; }); }
  function markSeen(list) {
    const s = seen();
    list.forEach(function (n) { if (s.indexOf(n.id) < 0) s.push(n.id); });
    set(SEEN, JSON.stringify(s));
  }
  // Ігри живуть на тій самій адресі, тож рівень видно одразу.
  function level(g) { try { const n = g.level(get); return n > 0 && isFinite(n) ? Math.floor(n) + 1 : 0; } catch (e) { return 0; } }

  // --- голос: записи Leda з voice.js, системного голосу немає навмисно ---
  let ctx = null, src = null, run = 0, muted = get(SOUND) === '0';
  function wake() {
    if (muted) return;
    try {
      if (navigator.audioSession) navigator.audioSession.type = 'playback';
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state !== 'running') { const p = ctx.resume(); if (p && p.catch) p.catch(function () {}); }
    } catch (e) { ctx = null; }
  }
  function hush() { run++; if (src) { try { src.onended = null; src.stop(); } catch (e) { /* уже стих */ } src = null; } }
  // Каже фрази по черзі, тоді кличе done. Без звуку done настає за wait мс.
  function say(keys, done, wait) {
    hush();
    const my = run, V = window.VOICE || {}, list = keys.filter(function (k) { return V[k]; });
    const end = function () { if (my === run && done) done(); };
    if (!ctx || muted || !list.length) { if (done) setTimeout(end, wait || 0); return; }
    const guard = setTimeout(end, 9000); // звук не прокинувся — не стоїмо
    const next = function (i) {
      if (my !== run) return;
      if (i >= list.length) { clearTimeout(guard); end(); return; }
      const bin = atob(V[list[i]]), b = new Uint8Array(bin.length);
      for (let k = 0; k < bin.length; k++) b[k] = bin.charCodeAt(k);
      ctx.decodeAudioData(b.buffer, function (buf) {
        if (my !== run) return;
        src = ctx.createBufferSource();
        src.buffer = buf;
        src.connect(ctx.destination);
        src.onended = function () { next(i + 1); };
        src.start();
      }, function () { next(i + 1); });
    };
    next(0);
  }

  // --- картки ---
  const STAR = '<svg viewBox="-50 -50 100 100" aria-hidden="true"><polygon fill="#ff1744" stroke="#fff" stroke-width="4" points="' +
    Array.from({ length: 24 }, function (_, i) { const a = i * Math.PI / 12, r = i % 2 ? 36 : 46; return (Math.cos(a) * r).toFixed(1) + ',' + (Math.sin(a) * r).toFixed(1); }).join(' ') + '"/></svg>';
  function render() {
    const box = $('games');
    box.textContent = '';
    GAMES.forEach(function (g, i) {
      const card = document.createElement('div'), n = fresh(g).length, lv = level(g);
      card.className = 'game';
      card.setAttribute('role', 'button');
      card.tabIndex = 0;
      card.setAttribute('aria-label', g.name + (n ? ' Є новинки.' : ''));
      card.style.setProperty('--c', g.color);
      card.style.animationDelay = i * 0.08 + 's';
      const img = new Image();
      img.src = 'pics/' + g.pic + '.jpg';
      img.alt = '';
      card.appendChild(img);
      const name = document.createElement('span');
      name.className = 'name';
      name.textContent = g.name;
      card.appendChild(name);
      if (lv > 1) { const l = document.createElement('span'); l.className = 'level'; l.textContent = '⭐ ' + lv; card.appendChild(l); }
      if (n) {
        const b = document.createElement('span');
        b.className = 'new';
        b.innerHTML = STAR + '<i>НОВЕ</i>';
        card.appendChild(b);
      } else { // усе вже бачив — подарунок показує новинки ще раз
        const b = document.createElement('button');
        b.className = 'gift';
        b.textContent = '🎁';
        b.setAttribute('aria-label', 'Новинки');
        b.addEventListener('click', function (e) { e.stopPropagation(); wake(); open(g, g.news); });
        card.appendChild(b);
      }
      const pick = function () { wake(); if (fresh(g).length) open(g, fresh(g)); else launch(g); };
      card.addEventListener('click', pick);
      card.addEventListener('keydown', function (e) { if (e.target === card && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(); } });
      box.appendChild(card);
    });
  }

  // --- попередні версії: g.old = { path, level } у news.js ---
  // Окремий екран, щоб головне меню лишалося простим: шість нових ігор.
  const OLD = GAMES.filter(function (g) { return g.old; });
  function renderOld() {
    const box = $('oldGames');
    box.textContent = '';
    OLD.forEach(function (g) {
      const b = document.createElement('button'), img = new Image(), name = document.createElement('span'), lv = level(g.old);
      b.className = 'old';
      b.style.setProperty('--c', g.color);
      b.setAttribute('aria-label', g.name + ' Попередня версія.');
      img.src = 'pics/' + (g.old.pic || g.pic) + '.jpg';
      img.alt = '';
      name.textContent = g.name;
      b.appendChild(img); b.appendChild(name);
      if (lv > 1) { const l = document.createElement('span'); l.className = 'level'; l.textContent = '⭐ ' + lv; b.appendChild(l); }
      b.addEventListener('click', function () {
        if (Date.now() - openedAt < 500) return;
        wake();
        launch({ id: g.id, name: g.name, say: g.say, color: g.color, path: home(g) + g.old.path, card: b });
      });
      box.appendChild(b);
    });
  }
  $('oldBtn').hidden = !OLD.length;
  $('oldBtn').addEventListener('click', function () { openedAt = Date.now(); renderOld(); $('old').hidden = false; });
  $('oldClose').addEventListener('click', function () { $('old').hidden = true; if (pending) location.reload(); });

  // --- новинки ---
  let cur = null, list = [], at = 0, timer = 0, openedAt = 0, pending = false;
  // Другий дотик швидкого подвійного тицяння не повинен натиснути те, що щойно з'явилось під пальцем.
  const early = function () { return Date.now() - openedAt < 500; };
  function open(g, items) {
    cur = g; list = items; at = 0; openedAt = Date.now();
    $('news').style.setProperty('--c', g.color);
    $('news').hidden = false;
    show(true);
  }
  function show(first) {
    clearTimeout(timer);
    const n = list[at], old = document.querySelector('#slide img'), img = new Image();
    img.src = 'pics/' + n.pic + '.jpg';
    img.alt = n.text;
    old.replaceWith(img);
    $('caption').textContent = n.text;
    $('dots').innerHTML = list.map(function (_, i) { return i === at ? '<i class="on"></i>' : '<i></i>'; }).join('');
    $('prev').disabled = !at;
    $('next').disabled = at === list.length - 1;
    markSeen([n]);
    const my = at;
    // Далі само, коли голос договорив; останній кадр чекає на «Грати».
    say((first ? ['Дивись, що нового!'] : []).concat(n.text), function () {
      if (at < list.length - 1) timer = setTimeout(function () { if (cur && at === my) step(1); }, 1400);
      else if (my === at) timer = setTimeout(function () { if (cur) say(['Граймо!']); }, 900);
    }, 2600);
  }
  function step(d) { if (!cur || !list[at + d]) return; at += d; show(false); }
  function close() { clearTimeout(timer); hush(); cur = null; $('news').hidden = true; if (pending) location.reload(); else render(); }

  const home = function (g) { return g.path || '../' + g.id + '/'; };
  // Без інтернету відкриється лише гра, яку вже колись відкривали: решта картка хитає головою.
  function launch(g) {
    if (navigator.onLine !== false || !window.caches) { drive(g); return; }
    caches.match(new URL(home(g), location.href).href).then(function (r) { if (r) drive(g); else shake(g); }, function () { drive(g); });
  }
  function shake(g) {
    const el = g.card || (cur ? $('slide') : $('games').children[GAMES.indexOf(g)]);
    el.classList.remove('shake');
    void el.offsetWidth;
    el.classList.add('shake');
    if (cur) $('caption').textContent = '📶 Потрібен інтернет';
  }
  function drive(g) {
    clearTimeout(timer);
    if ($('go')) return;
    const go = document.createElement('div');
    go.id = 'go';
    go.style.setProperty('--c', g.color);
    go.innerHTML = '<span>' + ({ 'romchyk-farm': '🚜', 'romchyk-game': '🚒', 'romchyk-train': '🚂', 'romchyk-crane': '🏗️' }[g.id] || '🏎️').replace(/^/, '<b style="display:inline-block;transform:scaleX(-1);font-weight:400">') + '</b></span>';
    document.body.appendChild(go);
    // Даємо договорити назву, але довго не чекаємо.
    const t0 = Date.now();
    let left = false;
    const leave = function () { if (left) return; left = true; location.href = home(g); };
    say([g.say || g.name], function () { setTimeout(leave, Math.max(0, 1100 - (Date.now() - t0))); });
    setTimeout(leave, 2300);
  }

  $('play').addEventListener('click', function () { const g = cur; if (g && !early()) launch(g); });
  $('close').addEventListener('click', function () { if (!early()) close(); });
  $('next').addEventListener('click', function () { if (!early()) step(1); });
  $('prev').addEventListener('click', function () { step(-1); });
  $('slide').addEventListener('click', function () { if (!early()) step(1); });
  function sound() { $('sound').textContent = muted ? '🔇' : '🔊'; }
  $('sound').addEventListener('click', function () {
    muted = !muted;
    set(SOUND, muted ? '0' : '1');
    sound();
    if (muted) hush(); else { wake(); say(['Обери гру!']); }
  });
  window.addEventListener('pointerdown', wake, true);
  document.addEventListener('keydown', function (e) {
    if (!cur) { if (e.key === 'Escape') $('old').hidden = true; return; }
    if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1);
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden) { hush(); clearTimeout(timer); } });
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); }); // щипком не масштабуємо
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  // Повернення кнопкою «назад» показує сторінку з пам'яті: прибираємо заставку, оновлюємо рівні.
  window.addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    const go = $('go');
    if (go) go.remove();
    close();
  });
  sound();
  render();

  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
    const had = !!navigator.serviceWorker.controller;
    let done = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (!had || done || $('go')) return;
      if (cur || !$('old').hidden) { pending = true; return; } // посеред перегляду не смикаємо, оновимось після закриття
      done = true;
      location.reload();
    });
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(function () {}); });
  }
})();
