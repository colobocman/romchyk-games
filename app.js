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
  const SHOW = 3;
  const done = function (g) { return window.Stats ? Stats.done(g.id) : 0; };
  function make(name, cls, text, parent) {
    const e = document.createElement(name);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function picture(name, parent) { const i = new Image(); i.src = 'pics/' + name + '.jpg'; i.alt = ''; parent.appendChild(i); return i; }
  function render() {
    const box = $('games');
    box.textContent = '';
    let total = 0, red = 2; // червоний подарунок — щонайбільше на двох картках, інакше він нічого не виділяє
    GAMES.forEach(function (g, i) {
      const card = make('div', 'game', null, box), n = fresh(g).length && red-- > 0 ? 1 : 0, stars = done(g), won = AWARDS.won(g.id, stars);
      total += won.length;
      card.setAttribute('role', 'button');
      card.tabIndex = 0;
      card.setAttribute('aria-label', g.name + (stars ? ' Пройдено рівнів: ' + stars + '.' : '') + (n ? ' Є новинки.' : ''));
      card.style.setProperty('--c', g.color);
      card.style.animationDelay = i * 0.06 + 's';
      const shot = make('div', 'shot', null, card);
      picture(g.pic, shot);
      if (stars) make('span', 'level', '⭐ ' + stars, shot);
      make('span', 'name', g.name, card);
      if (won.length) make('span', 'badge', won[won.length - 1], card); // остання нагорода з цієї гри
      const b = make('button', 'gift' + (n ? ' new' : ''), '🎁', card); // червоний — є новинки, білий показує їх ще раз
      b.setAttribute('aria-label', 'Новинки');
      b.addEventListener('click', function (e) { e.stopPropagation(); wake(); open(g, fresh(g).length ? fresh(g) : g.news); });
      const pick = function () { wake(); if (n) open(g, fresh(g)); else launch(g); };
      card.addEventListener('click', pick);
      card.addEventListener('keydown', function (e) { if (e.target === card && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(); } });
    });
    $('cupN').textContent = total;
  }
  // Найбільші картки, які вміщаються на екран без прокрутки.
  function fit() {
    const box = $('games'), W = box.clientWidth, H = box.clientHeight, n = GAMES.length, gap = Math.max(12, Math.min(26, Math.min(W, H) * 0.035));
    let best = null;
    for (let c = 1; c <= n; c++) {
      const r = Math.ceil(n / c), cw = (W - gap * (c - 1)) / c, ch = (H - gap * (r - 1)) / r;
      const w = Math.min(cw, ch * 1.6, 420), h = Math.min(ch, w / 1.12);
      if (!best || w * h > best[0]) best = [w * h, w, h];
    }
    box.style.setProperty('--gap', gap + 'px');
    box.style.setProperty('--w', Math.floor(best[1]) + 'px');
    box.style.setProperty('--h', Math.floor(best[2]) + 'px');
  }

  // --- підказка: якщо нічого не чіпають, рука показує на картку, де найменше зірок ---
  let wait = 0;
  function idle() {
    clearTimeout(wait);
    const old = $('hand');
    if (old) old.remove();
    wait = setTimeout(function () {
      if (document.hidden || $('go') || document.querySelector('.over:not([hidden])') || (window.Stats && Stats.isOpen())) { idle(); return; }
      const g = GAMES.reduce(function (a, b) { return done(b) < done(a) ? b : a; });
      make('span', '', '👆', $('games').children[GAMES.indexOf(g)]).id = 'hand';
      say(['Обери гру!']);
    }, 9000);
  }
  window.addEventListener('pointerdown', idle, true);

  // --- прості звуки без записів ---
  function tone(list, type) {
    if (!ctx || muted) return;
    list.forEach(function (f, i) {
      const o = ctx.createOscillator(), v = ctx.createGain(), t = ctx.currentTime + i * 0.09;
      o.type = type || 'triangle';
      o.frequency.value = f;
      v.gain.setValueAtTime(0.0001, t);
      v.gain.exponentialRampToValueAtTime(0.16, t + 0.02);
      v.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      o.connect(v); v.connect(ctx.destination);
      o.start(t); o.stop(t + 0.4);
    });
  }
  const buzz = function () { tone([220, 180], 'sine'); };

  // --- подарунок: нові нагороди після гри ---
  const PRIZES = 'romchyk-games-awards';
  let opened = 0, later = 0;
  function known() { try { const o = JSON.parse(get(PRIZES)); return o && typeof o === 'object' ? o : null; } catch (e) { return null; } }
  function prizes() {
    const was = known(), now = {}, got = [];
    GAMES.forEach(function (g) {
      const won = AWARDS.won(g.id, done(g)), had = was && was[g.id] || 0;
      now[g.id] = Math.max(had, won.length);
      if (was) got.push.apply(got, won.slice(had));
    });
    set(PRIZES, JSON.stringify(now));
    if (!was) { if (+$('cupN').textContent) $('cup').classList.add('hop'); return; } // нагороди за давні рівні вже чекають в альбомі
    if (!got.length) return;
    const p = $('prize');
    p.textContent = '';
    p.hidden = false;
    opened = 0;
    openedAt = Date.now();
    make('div', '', null, p).id = 'rays';
    make('div', '', '🎁', p).id = 'box';
    p.got = got.slice(-3);
    say(['Торкнись подарунка!']);
    clearTimeout(later);
    later = setTimeout(prizeTap, 6000); // не натиснув — відкриється само
  }
  function prizeTap() {
    const p = $('prize');
    clearTimeout(later);
    if (p.hidden) return;
    if (opened) { if (Date.now() - opened < 700) return; p.hidden = true; $('cup').classList.remove('hop'); void $('cup').offsetWidth; $('cup').classList.add('hop'); if (pending) location.reload(); idle(); return; }
    opened = Date.now();
    $('box').remove();
    const row = make('div', '', null, p);
    row.id = 'got';
    row.style.setProperty('--s', Math.min(46, 84 / p.got.length) + 'vmin');
    p.got.forEach(function (x, i) { make('span', '', x, row).style.animationDelay = i * 0.25 + 's'; });
    for (let i = 0; i < 14; i++) {
      const c = make('i', '', ['⭐', '🎉', '🎈', '✨'][i % 4], p);
      c.style.left = (i * 37 % 100) + '%';
      c.style.animationDelay = -(i * 0.31 % 2.6) + 's';
    }
    tone([523, 659, 784, 1047]);
    say(['Подарунок!', 'Нова наліпка!', 'Молодець, чемпіоне!']);
    later = setTimeout(prizeTap, 5000);
  }
  $('prize').addEventListener('click', function () { if (!early()) { wake(); prizeTap(); } });

  // --- альбом нагород: наліпки за рівні, зібрані літери, слова й числа ---
  const ABC = 'АБВГҐДЕЄЖЗИІЇЙКЛМНОПРСТУФХЦЧШЩЬЮЯ'.split(''), PAINT = ['#e53935', '#fb8c00', '#43a047', '#1e88e5', '#8e24aa', '#00897b'];
  function hop(e) { e.classList.remove('hop'); void e.offsetWidth; e.classList.add('hop'); }
  // Голос літер і слів важкий, тож вантажиться лише разом з альбомом.
  function albumVoice() {
    if ($('albumVoice')) return;
    const s = document.createElement('script');
    s.id = 'albumVoice';
    s.src = 'voice-album.js';
    s.onload = function () { Object.assign(window.VOICE = window.VOICE || {}, window.VOICE_ALBUM); };
    s.onerror = function () { s.remove(); };
    document.body.appendChild(s);
  }
  function tiles(title, list, box, cls) { // [напис, фраза, чи вже є]
    make('h3', '', title, box);
    const row = make('div', 'tiles', null, box);
    list.forEach(function (x, i) {
      const b = make('button', 'tile' + (cls || '') + (x[2] ? '' : ' off'), x[0], row);
      b.style.setProperty('--c', PAINT[i % PAINT.length]);
      b.addEventListener('click', function () { hop(b); if ((window.VOICE || {})[x[1]]) say([x[1]]); else tone([659, 880]); });
    });
  }
  function openAlbum() {
    const box = $('albumIn'), L = window.Stats ? Stats.learned() : {};
    const got = function (kind, id) { const a = (L[kind] || {})[id]; return !!a && a[0] > 0; };
    albumVoice();
    box.textContent = '';
    make('h2', '', '🏆 Мої нагороди', box);
    GAMES.forEach(function (g) {
      const n = done(g), won = AWARDS.won(g.id, n).length, row = make('div', 'shelf', null, box);
      row.style.setProperty('--c', g.color);
      const b = make('button', '', null, row);
      b.setAttribute('aria-label', g.name);
      picture(g.pic, b);
      if (n) make('span', 'level', '⭐ ' + n, b);
      b.addEventListener('click', function () { if (early()) return; wake(); launch({ id: g.id, name: g.name, say: g.say, color: g.color, path: g.path, card: b }); });
      const shelf = make('div', 'stickers', null, row);
      AWARDS.list(g.id).forEach(function (x, i) {
        const s = make('button', 'st' + (i < won ? '' : ' off') + (i === won ? ' next' : ''), null, shelf);
        make('i', '', x, s);
        s.setAttribute('aria-label', i < won ? 'Нагорода' : 'Ще попереду');
        if (i === won) make('small', '', '⭐' + (AWARDS.STEPS[i] - n), s); // стільки зірок лишилось
        s.addEventListener('click', function () { wake(); hop(s); if (i < won) tone([659, 880]); else buzz(); });
      });
    });
    tiles('🔤 Мої літери', ABC.map(function (c) { return [c, c, got('letter', c)]; }), box);
    const nums = [];
    for (let i = 1; i <= 20; i++) nums.push([i, i + '!', got('number', i)]);
    tiles('🔢 Мої числа', nums, box);
    const words = Object.keys(L.word || {}).filter(function (w) { return got('word', w); });
    if (words.length) tiles('📖 Мої слова', words.map(function (w) { return [(AWARDS.WORDS[w] ? AWARDS.WORDS[w] + ' ' : '') + w, w[0] + w.slice(1).toLowerCase() + '!', true]; }), box, ' word');
    openedAt = Date.now();
    $('album').hidden = false;
    $('album').scrollTop = 0;
    say(['Мої нагороди!']);
  }
  function closeAlbum() { hush(); $('album').hidden = true; if (pending) location.reload(); idle(); }
  $('cup').addEventListener('click', function () { wake(); tone([523, 784]); openAlbum(); });
  $('albumClose').addEventListener('click', function () { if (!early()) closeAlbum(); });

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
  $('oldClose').addEventListener('click', function () { $('old').hidden = true; if (pending) location.reload(); idle(); });

  // --- новинки ---
  let cur = null, list = [], at = 0, timer = 0, openedAt = 0, pending = false;
  // Другий дотик швидкого подвійного тицяння не повинен натиснути те, що щойно з'явилось під пальцем.
  const early = function () { return Date.now() - openedAt < 500; };
  // Дитина чекає на гру, тож показуємо щонайбільше три найновіші кадри; решту вважаємо баченою.
  function open(g, items) {
    cur = g; list = items.slice(0, SHOW); markSeen(items); at = 0; openedAt = Date.now();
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
    const my = at;
    // Далі само, коли голос договорив; останній кадр чекає на «Грати».
    say((first ? ['Дивись, що нового!'] : []).concat(n.text), function () {
      if (at < list.length - 1) timer = setTimeout(function () { if (cur && at === my) step(1); }, 1400);
      else if (my === at) timer = setTimeout(function () { if (cur) say(['Граймо!']); }, 900);
    }, 2600);
  }
  function step(d) { if (!cur || !list[at + d]) return; at += d; show(false); }
  function close() { clearTimeout(timer); hush(); cur = null; $('news').hidden = true; if (pending) location.reload(); else { render(); idle(); } }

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
    else buzz();
  }
  function drive(g) {
    clearTimeout(timer);
    if ($('go')) return;
    const go = document.createElement('div');
    go.id = 'go';
    go.style.setProperty('--c', g.color);
    go.innerHTML = '<span>' + ({ 'romchyk-tunnel': '⛏️', 'romchyk-farm': '🚜', 'romchyk-game': '🚒', 'romchyk-train': '🚂', 'romchyk-crane': '🏗️' }[g.id] || '🏎️').replace(/^/, '<b style="display:inline-block;transform:scaleX(-1);font-weight:400">') + '</b></span>';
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
  // iPhone зараховує дотик лише тоді, коли палець відпустили.
  ['pointerdown', 'pointerup', 'touchend'].forEach(function (n) { window.addEventListener(n, wake, true); });
  document.addEventListener('keydown', function (e) {
    if (!cur) { if (e.key === 'Escape') { $('old').hidden = true; if (!$('album').hidden) closeAlbum(); if (!$('prize').hidden) prizeTap(); } return; }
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
    prizes();
  });
  sound();
  render();
  fit();
  window.addEventListener('resize', fit);
  prizes();
  idle();

  if (window.Stats) Stats.onClose = function () { if (pending) location.reload(); };
  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
    const had = !!navigator.serviceWorker.controller;
    let done = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (!had || done || $('go')) return;
      if (document.querySelector('.over:not([hidden])') || (window.Stats && Stats.isOpen())) { pending = true; return; } // посеред перегляду не смикаємо, оновимось після закриття
      done = true;
      location.reload();
    });
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(function () {}); });
    // Поки дитина вибирає, просимо оновитися всі ігри, у які вже заходили: інакше перший вхід відкрив би стару версію.
    // Попередні версії (v1/) не змінюються, а ігор, яких ще не відкривали, наперед не качаємо.
    let asked = 0;
    const refresh = function () {
      if (document.hidden || navigator.onLine === false || Date.now() - asked < 300000 || !navigator.serviceWorker.getRegistrations) return;
      asked = Date.now();
      const net = navigator.connection || {};
      if (net.saveData || /2g$/.test(net.effectiveType || '')) return; // повільна мережа хай лишається грі, яку зараз відкриють
      // По одній: усі разом на слабкій мережі забрали б голос у гри, яку дитина щойно відкрила.
      navigator.serviceWorker.getRegistrations().then(function (list) {
        const next = function () {
          const r = list.shift();
          if (!r || $('go')) return;
          if (/\/v\d+\/$/.test(r.scope)) { next(); return; }
          r.update().then(function () {
            const w = r.installing;
            if (!w) { next(); return; }
            let on = true;
            w.addEventListener('statechange', function () { if (on && w.state !== 'installing') { on = false; next(); } });
          }).catch(next);
        };
        next();
      }).catch(function () {});
    };
    window.addEventListener('load', function () { setTimeout(refresh, 2000); });
    document.addEventListener('visibilitychange', function () { setTimeout(refresh, 1000); });
    window.addEventListener('pageshow', function (e) { if (e.persisted) setTimeout(refresh, 1000); });
  }
})();
