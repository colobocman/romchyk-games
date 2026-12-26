(function (root) {
  'use strict';
  const core = root.core, audio = root.audio, art = root.art;
  if (!core || !audio || !art || !root.music) { if (root.fileLost) root.fileLost(); return; }

  const KEY = 'rc_progress', SOUND = 'rc_sound';
  const PRAISE = ['Молодець!', 'Супер!', 'Чудово!', 'Так тримати!', 'Оце так!', 'Клас!'];
  const THEMES = {
    day: { sky: ['#5bb5f5', '#dff4ff'], far: '#a9d8b8', near: '#7cc65a', soil: '#c9a26a', decor: ['🌳', '🌻', '🌲', '🌷'] },
    autumn: { sky: ['#f7b267', '#fff0d0'], far: '#e0a458', near: '#c98b3c', soil: '#a9743f', decor: ['🍁', '🎃', '🌳', '🍄'] },
    winter: { sky: ['#8ec5ea', '#f0f9ff'], far: '#cfe6f5', near: '#eef7fc', soil: '#c3d6e2', decor: ['🌲', '⛄', '🎄', '🌲'], snow: true },
    beach: { sky: ['#3fb8f0', '#d5f5ff'], far: '#4cc3e0', near: '#f7e2a0', soil: '#e3c57c', decor: ['🌴', '⛱️', '🐚', '🌴'] },
    night: { sky: ['#141d47', '#46579c'], far: '#2b3b6e', near: '#33467f', soil: '#27355f', decor: ['🌲', '🍄', '🌲', '🦉'], dark: true },
    candy: { sky: ['#ff9ec7', '#fff0f7'], far: '#ffc9de', near: '#c8efc0', soil: '#f3b6cf', decor: ['🍭', '🧁', '🍩', '🍦'] }
  };
  const ANIMALS = ['🐰', '🐮', '🐑', '🐔', '🐷'], CARS = ['🚗', '🚕', '🚓', '🚙', '🚑'];
  const GOLD = ['#ffd000', '#fff3a0', '#ff9500'], PARTY = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#ff8fab'];
  // Дві розкладки: на горизонтальному екрані блоки лежать праворуч, на вертикальному — попереду, внизу.
  const WIDE = { W: 1000, H: 560, bw: 92, bh: 62, rh: 62, ground: 500, site: 420, jib: 62, mast: 74, end: 990, pile: { x: 812, y: 469, pitch: 112, row: 76 }, card: [162, 215], cardW: 128 };
  const TALL = { W: 560, H: 1000, bw: 104, bh: 78, rh: 78, ground: 740, site: 318, jib: 196, mast: 62, end: 550, pile: { x: 280, y: 925, pitch: 132, row: 92 }, card: [250, 78], cardW: 190 };

  const canvas = document.getElementById('game'), ctx = canvas.getContext('2d'), back = document.createElement('canvas');
  const $ = function (id) { return document.getElementById(id); };
  let store = null;
  try { store = window.localStorage; } catch (e) { /* приватний режим */ }
  const read = function (k) { try { return store.getItem(k); } catch (e) { return null; } };
  const write = function (k, v) { try { store.setItem(k, v); } catch (e) { /* без збереження */ } };

  const progress = core.load(read(KEY));
  let state = 'menu'; // menu, enter, build, finish, party, gift
  let t = 0, stateT = 0, idle = 0, askT = 0, lv = null, run = null, theme = THEMES.day, view = null, G = WIDE;
  let bits = [], floats = [], items = [], fin = null, updateReady = false, helped = false, asked = false;
  let held = null, finger = null, finKey = 0;
  let sway = 0, swayV = 0, tidy = 0;            // хитання вежі; tidy — наскільки блоки вже вирівнялись
  const trolley = { x: 0, y: 0, tx: 0, v: 0 };  // tx — візок на стрілі, x — гак, що гойдається під ним

  function resize() {
    const w = window.innerWidth, h = window.innerHeight, dpr = Math.min(window.devicePixelRatio || 1, 2), was = G;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    G = h > w ? TALL : WIDE;
    const s = Math.min(w / G.W, h / G.H);
    view = { s: s, k: s * dpr, w: w / s, h: h / s, ox: (w / s - G.W) / 2, oy: (h / s - G.H) / 2 };
    if (!lv) return;
    if (was !== G) { held = null; finger = null; layPile(true); if (fin) layItems(); trolley.tx = trolley.x = G.site; trolley.y = G.jib + 70; }
    paintBack();
  }
  const toWorld = function (e) { return [e.clientX / view.s - view.ox, e.clientY / view.s - view.oy]; };
  function setState(s) { state = s; stateT = 0; idle = 0; buttons(); }
  function buttons() { $('next').hidden = !(state === 'gift' && stateT > 1.2); }

  function spark(x, y, n, colors) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28, v = 60 + Math.random() * 220;
      bits.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.6 + Math.random() * 0.7, c: colors[i % colors.length], r: 4 + Math.random() * 5 });
    }
    if (bits.length > 300) bits.splice(0, bits.length - 300);
  }

  // --- де що стоїть ---
  function slotPos(s) { return [G.site + (s.col - (lv.cols - 1) / 2) * G.bw, G.ground - (s.row + (s.roof ? 0 : 0.5)) * G.bh - (s.roof ? G.rh / 2 : 0)]; }
  function size(b) { return b.roof ? [lv.cols * G.bw, G.rh] : [G.bw, G.bh]; }
  function pilePos(i, n) {
    const p = G.pile, cols = n > 4 ? 3 : n === 4 && G === WIDE ? 2 : n, rows = Math.ceil(n / cols), row = Math.floor(i / cols), inRow = row === rows - 1 ? n - row * cols : cols;
    // Нижній ряд повний, решта — на ньому.
    return [p.x + (i % cols - (inRow - 1) / 2) * p.pitch, p.y - row * p.row];
  }
  // Хитання росте з висотою.
  function lean(row) { return sway * Math.pow(row + 1, 1.5); }

  function layPile(still) {
    const list = run.pile();
    items = list.map(function (b, i) {
      const old = items.filter(function (q) { return q.b === b; })[0], h = pilePos(i, list.length);
      const it = old || { b: b, x: h[0], y: h[1], pop: still ? 1 : -0.12 * i, shake: 0 };
      it.hx = h[0]; it.hy = h[1];
      if (still) { it.x = h[0]; it.y = h[1]; it.mode = 'home'; }
      if (!it.mode) it.mode = 'home';
      return it;
    });
  }

  // --- рівень ---
  function openLevel() {
    if (updateReady) { location.reload(); return; }
    core.merge(progress, read(KEY));
    lv = core.makeLevel(progress.level);
    run = core.createRun(lv);
    theme = THEMES[lv.theme];
    bits = []; floats = []; items = []; fin = null; held = null; finger = null; helped = false; sway = swayV = tidy = 0;
    trolley.tx = trolley.x = G.site; trolley.v = 0; trolley.y = G.jib + 70;
    paintBack();
    audio.playMusic(['city', 'rails', 'sea', 'mountains'][lv.n % 4]);
    setState('enter');
    audio.sfx('honk');
    audio.speak('Збудуй!');
  }
  const wordKey = function (w) { return w[0] + w.slice(1).toLowerCase() + '!'; };
  function nextStep() {
    helped = asked = false; askT = 0; idle = 0;
    run.streak = 0;
    layPile();
    ask(true);
  }
  // Завдання вголос.
  function ask(queue) {
    const s = run.next();
    if (!s) return;
    const q = s.ask, k = lv.kind;
    if (s.roof) { if (!queue) audio.speak('Збудуй!'); return; }
    if (k === 'letter') audio.speak(['Знайди букву', q.key, q.key], queue);
    else if (k === 'count') audio.speak('Порахуй...', queue);
    else if (k === 'first') audio.speak([wordKey(q.word), 'Яка перша літера?'], queue);
    else if (k === 'sum') audio.speak(['Скільки буде', q.a + (q.minus ? ' мінус' : ' плюс'), q.b + '?'], queue);
    else if (k === 'word') { if (!run.placed.length || !queue) audio.speak([wordKey(lv.word[0]), 'Склади слово!'], queue); }
    else if (k === 'order') {
      if (!run.placed.length) audio.speak(['Знайди цифру...', s.key + '!'], queue);
      else if (run.placed.length === 1 || !queue) audio.speak('Яка цифра йде далі?', queue);
    } else if (!queue) audio.speak('Збудуй!');
  }

  // --- кран ---
  function grab(it, p) {
    held = it; it.mode = 'held'; it.vy = 0; it.grab = t;
    trolley.y = Math.max(trolley.y, G.jib + 50);
    finger = p ? { x: p[0], y: p[1], x0: p[0], y0: p[1], t: t } : null;
    if (it.b.text) audio.speak(it.b.text + (/\d/.test(it.b.text) ? '!' : ''));
    audio.sfx('winch');
  }
  const overSite = function (x) { return Math.abs(x - G.site) < lv.cols * G.bw / 2 + G.bw * 0.75; };
  // Найнижче, куди можна опустити вантаж на цьому місці.
  function floorAt(it, x) {
    const sz = size(it.b);
    if (!overSite(x)) return G.H - sz[1] / 2 - 6;
    return slotPos(it.slot || target(it, x))[1];
  }
  function target(it, x) {
    if (it.b.roof || lv.cols === 1) return run.slotAt();
    return run.slotAt((x - G.site) / G.bw + (lv.cols - 1) / 2);
  }
  function release() {
    const it = held, f = finger;
    finger = null;
    if (!it || it.mode !== 'held') return;
    const tap = f && t - f.t < 0.4 && Math.hypot(f.x - f.x0, f.y - f.y0) < 24;
    if (!tap && overSite(it.x)) { fall(it, target(it, it.x)); return; }
    // Передумав і поклав назад — теж добре.
    if (!tap && Math.hypot(it.x - it.hx, it.y - it.hy) < G.bw * 0.8) { goHome(it); return; }
    it.mode = 'auto'; it.slot = run.slotAt(); // дотик або відпустив дорогою: кран довезе сам
  }
  function fall(it, slot) { it.slot = slot; it.mode = 'fall'; it.vy = 0; }
  function goHome(it) { it.mode = 'back'; it.slot = null; it.bt = 0; it.x0 = it.x; it.y0 = it.y; if (held === it) held = null; }

  function landed(it) {
    const s = it.slot, p = slotPos(s), dx = Math.max(-16, Math.min(16, (it.x - p[0]) * 0.5)), res = run.drop(it.b, s);
    held = null;
    swayV += (dx || (Math.random() - 0.5) * 8) * 0.35 + (Math.random() < 0.5 ? -1 : 1) * 2.2;
    if (res === 'wrong') {
      audio.sfx('boing');
      audio.speak(run.streak > 1 ? 'Нічого страшного!' : 'Майже! Спробуй ще раз!');
      swayV *= 1.6;
      goHome(it);
      if (run.streak > 1) helped = true; // правильний блок підсвітиться
      idle = 0;
      return;
    }
    items = items.filter(function (q) { return q !== it; });
    audio.sfx('place');
    spark(p[0], p[1] + size(it.b)[1] / 2, 12, GOLD);
    if (res === 'roof') { crown(); return; }
    run.placed[run.placed.length - 1].dx = dx;
    learned(s, it.b);
    floats.push({ x: p[0] + (lv.cols > 1 ? 0 : G.bw * 0.95), y: p[1], text: lv.kind === 'color' ? String(run.placed.length) : it.b.text, t: 0 });
    audio.star(run.placed.length);
    if (lv.kind === 'color') audio.speak(run.placed.length + '!');
    else audio.speak([it.b.text + (/\d/.test(it.b.text) ? '!' : '')]);
    if (run.next().roof) {
      if (lv.word) audio.speak(wordKey(lv.word[0]), true);
      else if (lv.kind === 'order') audio.speak('Усі цифри на місці!', true);
      audio.speak(PRAISE[lv.n % PRAISE.length], true);
    } else if (lv.slots[0].ask) audio.speak(PRAISE[(lv.n + run.placed.length) % PRAISE.length], true);
    nextStep();
  }
  let slips = 0; // скільки разів помилився на цьому поверсі
  function learned(s, b) {
    const ok = run.wrong === slips && !helped, saw = helped && run.wrong === slips;
    slips = run.wrong;
    if (!root.stats || saw) return; // відповідь показала гра — у «вивчене» не пишемо
    const q = s.ask, k = lv.kind;
    if (k === 'letter' || k === 'first') root.stats.answer('letter', b.key, ok);
    else if (k === 'count' || k === 'order') root.stats.answer('number', b.key, ok);
    else if (k === 'sum') root.stats.answer('math', q.a + (q.minus ? ' − ' : ' + ') + q.b, ok);
  }

  // --- фініш: у кожної будівлі своя робота ---
  function crown() {
    items = [];
    audio.sfx('ding');
    const m = lv.mission;
    fin = { type: m, n: 0, need: m === 'rocket' ? 4 : m === 'castle' ? 5 : m === 'lighthouse' ? 1 : lv.slots.length, items: [], over: 0, fly: 0, lit: 0 };
    layItems();
    setState('finish');
    if (m === 'house') audio.speak('Порахуймо тваринок!', true);
    else if (m === 'garage') audio.speak('Порахуй...', true);
    else if (m === 'castle') audio.speak('Ура!', true);
    else audio.speak(PRAISE[(lv.n + 1) % PRAISE.length], true);
  }
  function layItems() {
    if (fin.type !== 'house' && fin.type !== 'garage') return;
    const n = fin.need, look = fin.type === 'house' ? ANIMALS : CARS, step = G === WIDE ? 82 : 98;
    // Поруч із будівлею: праворуч або попереду.
    const x0 = G === WIDE ? 800 : 280, y = G === WIDE ? 470 : 890;
    for (let i = 0; i < n; i++) {
      const it = fin.items[i] || (fin.items[i] = { pic: look[(i + lv.n) % 5], in: false, k: 0 });
      it.x = x0 + (i - (n - 1) / 2) * (G === WIDE ? Math.min(step, 370 / n) : step); it.y = y; it.slot = it.slot || lv.slots[i];
    }
  }
  function finTap(p) {
    if (fin.over || stateT < 0.6) return;
    if (fin.items.length) {
      const free = fin.items.filter(function (i) { return !i.in; });
      const near = p ? free.filter(function (i) { return Math.hypot(i.x - p[0], i.y - p[1]) < 62; }).sort(function (a, b) { return Math.hypot(a.x - p[0], a.y - p[1]) - Math.hypot(b.x - p[0], b.y - p[1]); })[0] : free[0];
      if (!near) { spark(p[0], p[1], 6, GOLD); return; }
      // Заселяємо знизу вгору, хоч кого торкнись першим.
      near.in = true; near.k = 0; near.slot = lv.slots[fin.n];
      audio.sfx(fin.type === 'garage' ? 'honk' : 'pop');
    }
    idle = 0;
    fin.n++;
    audio.star(Math.min(6, fin.n));
    if (fin.type === 'rocket') {
      audio.speak(['Три', 'Два', 'Один', 'Пуск!'][fin.n - 1]);
      floats.push({ x: G.site + G.bw * 1.3, y: G.ground - G.bh * 2, text: ['3', '2', '1', '🔥'][fin.n - 1], t: 0 });
      swayV += 2;
    } else if (fin.type === 'castle') { firework(p); audio.speak(fin.n + '!'); }
    else if (fin.type !== 'lighthouse') audio.speak(fin.n + '!');
    if (fin.n < fin.need) return;
    fin.over = 0.001;
    if (fin.type === 'rocket') { audio.sfx('rocket'); audio.speak('Ракета! Летимо у космос!', true); }
    else if (fin.type === 'castle') audio.speak('Який салют! Аж зірки танцюють!', true);
    else if (fin.type === 'lighthouse') { audio.sfx('gift'); audio.speak('Маяк світить! Кораблі кажуть дякую!'); }
    else if (fin.type === 'garage') audio.speak('Бі-бі!', true);
    else audio.speak('Ура!', true);
  }
  function firework(p) {
    const x = p ? p[0] : G.site + (Math.random() - 0.5) * 300, y = p ? Math.min(p[1], G.ground - 200) : G.jib + 60 + Math.random() * 100;
    spark(x, y, 40, PARTY); audio.sfx('pop');
  }
  function finishLevel() {
    core.merge(progress, read(KEY));
    progress.level = Math.max(progress.level, lv.n + 1); // друга вкладка могла пройти цей самий рівень
    write(KEY, JSON.stringify(progress));
    if (root.stats) root.stats.level(lv.crane.name);
    audio.sfx('win');
    audio.speak(['Це було чудово!', 'Ти справжній герой!', 'Справжній майстер!'][lv.n % 3], true);
    setState('party');
  }

  // --- палець ---
  function down(e) {
    audio.wake();
    if (!lv) return;
    e.preventDefault();
    const p = toWorld(e);
    if (state === 'party' || state === 'gift') { spark(p[0], p[1], 22, PARTY); audio.star(1 + Math.floor(Math.random() * 6)); return; }
    if (state === 'finish') { finTap(p); return; }
    if (state !== 'build' || held) { if (!finger) spark(p[0], p[1], 6, GOLD); return; }
    const reach = Math.max(8, 26 / view.s - G.bh / 2);
    const it = items.filter(function (q) {
      const sz = size(q.b);
      return q.mode === 'home' && Math.abs(q.x - p[0]) < sz[0] / 2 + 8 && Math.abs(q.y - p[1]) < sz[1] / 2 + reach;
    }).sort(function (a, b) { return Math.hypot(a.x - p[0], a.y - p[1]) - Math.hypot(b.x - p[0], b.y - p[1]); })[0];
    if (it) { finKey = e.pointerId; try { canvas.setPointerCapture(finKey); } catch (x) { /* штучна подія */ } idle = 0; grab(it, p); return; }
    const card = Math.abs(p[0] - G.card[0]) < G.cardW / 2 + 10 && Math.abs(p[1] - G.card[1]) < 72;
    if (card) { ask(false); return; }
    spark(p[0], p[1], 6, GOLD);
  }
  function move(e) { if (finger && e.pointerId === finKey) { const p = toWorld(e); finger.x = p[0]; finger.y = p[1]; idle = 0; } }
  function up(e) { if (finger && e.pointerId === finKey) release(); }

  // --- час ---
  function update(dt) {
    t += dt; stateT += dt; idle += dt; askT += dt;
    bits.forEach(function (b) { b.life -= dt; b.vy += 500 * dt; b.x += b.vx * dt; b.y += b.vy * dt; });
    bits = bits.filter(function (b) { return b.life > 0; });
    floats.forEach(function (f) { f.t += dt; });
    floats = floats.filter(function (f) { return f.t < 1.2; });
    if (!lv) return;
    swayV += (-sway * 90 - swayV * 2.6) * dt; sway += swayV * dt;
    sway = Math.max(-1.6, Math.min(1.6, sway));
    if (state === 'enter' && stateT > 1.5) { slips = 0; setState('build'); nextStep(); }
    if (state === 'build') buildStep(dt);
    if (state === 'finish') finStep(dt);
    if (state === 'party') {
      if (Math.floor(stateT * 2.2) !== Math.floor((stateT - dt) * 2.2)) spark(-view.ox + Math.random() * view.w, -view.oy + Math.random() * view.h * 0.5, 18, PARTY);
      if (stateT > 3.4) { setState('gift'); audio.sfx('gift'); audio.speak('Сюрприз!', true); spark(G.W / 2, G.H / 2, 50, PARTY); }
    }
    if (state === 'gift') { buttons(); if (stateT > 14 && idle > 8) openLevel(); }
  }
  function buildStep(dt) {
    items.forEach(function (it) {
      if (it.pop < 1) it.pop = Math.min(1, it.pop + dt * 3.2);
      if (it.mode === 'home') { const k = Math.min(1, dt * 9); it.x += (it.hx - it.x) * k; it.y += (it.hy - it.y) * k; }
      if (it.mode === 'back') { // дугою назад до купки
        it.bt = Math.min(1, it.bt + dt * 1.7);
        const k = it.bt;
        it.x = it.x0 + (it.hx - it.x0) * k; it.y = it.y0 + (it.hy - it.y0) * k - Math.sin(k * Math.PI) * 90;
        if (k === 1) { it.mode = 'home'; audio.sfx('cone'); }
      }
    });
    const it = held;
    let gx = G.site, gy = G.jib + 64;
    if (it) {
      const sz = size(it.b), min = G.jib + 46 + sz[1] / 2;
      idle = 0;
      if (it.mode === 'fall') {
        const p = slotPos(it.slot);
        it.vy += 1500 * dt; it.y += it.vy * dt; it.x += (p[0] - it.x) * Math.min(1, dt * 5);
        gx = p[0];
        if (it.y >= p[1]) { it.y = p[1]; landed(it); }
      } else {
        let wx, wy;
        if (it.mode === 'auto') {
          const p = slotPos(it.slot), high = Math.max(min, p[1] - G.bh * 1.15);
          wx = Math.abs(it.y - high) < 30 || overSite(it.x) ? p[0] : it.x; wy = high;
          if (Math.abs(it.x - p[0]) < 10 && Math.abs(it.y - high) < 14) { fall(it, it.slot); }
        } else { wx = finger.x; wy = finger.y - 34; }
        wy = Math.max(min, Math.min(wy, floorAt(it, it.x)));
        gx = Math.max(G.mast + 60, Math.min(G.end - 20, wx));
        swing(dt, gx, it.mode === 'auto' ? 6 : 16);
        it.x = trolley.x;
        it.y += (wy - it.y) * Math.min(1, dt * (it.mode === 'auto' ? 6 : 16));
        trolley.y = it.y - sz[1] / 2;
        return;
      }
    }
    swing(dt, gx, 5);
    trolley.y += (gy - trolley.y) * Math.min(1, dt * 6);
    if (audio.isSpeaking()) { idle = Math.min(idle, 1); return; } // думати починаємо, коли завдання дослухано
    // Спершу гра повторює питання, далі показує блок, а згодом ставить сама.
    if (!held && !asked && idle > 7) { asked = true; ask(false); }
    if (!held && idle > 13 + (lv.n < 3 ? 0 : 5)) {
      const a = items.filter(function (q) { return q.b === run.answer(); })[0];
      if (a && a.mode === 'home') { helped = true; idle = 0; grab(a, null); a.mode = 'auto'; a.slot = run.open().filter(function (s) { return s.key === a.b.key; })[0]; }
    }
  }
  // Гак гойдається під візком, як справжній.
  function swing(dt, gx, speed) {
    trolley.tx += (gx - trolley.tx) * Math.min(1, dt * speed);
    trolley.v += ((trolley.tx - trolley.x) * 190 - trolley.v * 15) * dt;
    trolley.x += trolley.v * dt;
  }
  function finStep(dt) {
    tidy = Math.min(1, tidy + dt * 2);
    swing(dt, G.end - 40, 2);
    trolley.y += (G.jib + 50 - trolley.y) * Math.min(1, dt * 3);
    fin.items.forEach(function (i) { if (i.in) i.k = Math.min(1, i.k + dt * 1.7); });
    if (audio.isSpeaking() && !fin.over) idle = Math.min(idle, 2);
    if (!fin.over) { if (idle > 7) finTap(null); return; }
    fin.over += dt;
    if (fin.type === 'rocket' && fin.over > 0.7) fin.fly += (60 + fin.fly * 2.1) * dt;
    if (fin.type === 'lighthouse') fin.lit = Math.min(1, fin.lit + dt * 1.6);
    if (fin.type === 'castle' && Math.floor(fin.over * 2.5) !== Math.floor((fin.over - dt) * 2.5)) firework(null);
    if (fin.over > (fin.type === 'house' || fin.type === 'garage' ? 1.8 : 3.6)) finishLevel();
  }

  // --- малювання ---
  function paintBack() {
    back.width = canvas.width; back.height = canvas.height;
    const g = back.getContext('2d'), rng = core.rngOf(lv.n + 300), X = -view.ox, Y = -view.oy, R = X + view.w, B = Y + view.h;
    art.use(g);
    g.setTransform(view.k, 0, 0, view.k, view.ox * view.k, view.oy * view.k);
    const sky = g.createLinearGradient(0, Y, 0, G.ground);
    sky.addColorStop(0, theme.sky[0]); sky.addColorStop(1, theme.sky[1]);
    g.fillStyle = sky; g.fillRect(X, Y, view.w, view.h);
    if (theme.dark) { for (let i = 0; i < 60; i++) art.dot(X + rng() * view.w, Y + rng() * (G.ground - Y - 120), 1 + rng() * 1.8, 'rgba(255,255,255,' + (0.4 + rng() * 0.6) + ')'); art.dot(R - 170, Y + 150, 34, '#fff7c9'); }
    // місто вдалині
    g.globalAlpha = 0.45;
    for (let x = X; x < R; ) {
      const w = 46 + rng() * 46, h = 60 + rng() * (G === WIDE ? 150 : 230);
      art.box(x, G.ground - 30 - h, w - 6, h + 30, 5, theme.far);
      for (let y = G.ground - 16 - h; y < G.ground - 60; y += 26) for (let q = x + 9; q < x + w - 20; q += 17) if (rng() < 0.6) art.box(q, y, 9, 12, 2, theme.dark ? '#ffe082' : 'rgba(255,255,255,.75)');
      x += w;
    }
    g.globalAlpha = 1;
    g.fillStyle = theme.near; g.beginPath(); g.moveTo(X, B);
    for (let x = X; x <= R + 30; x += 30) g.lineTo(x, G.ground - 26 + Math.sin(x * 0.011 + lv.n) * 9);
    g.lineTo(R + 30, B); g.fill();
    for (let i = 0; i < 14; i++) {
      const x = X + view.w * (i + 0.5) / 14;
      const clear = G === WIDE && Math.abs(x - G.pile.x) < 195; // за блоками нічого зайвого
      if (!clear && Math.abs(x - G.site) > lv.cols * G.bw / 2 + 60) art.pic(theme.decor[Math.floor(rng() * 4)], x, G.ground - 44 + rng() * 10, 34 + rng() * 18);
    }
    g.fillStyle = theme.soil; g.fillRect(X, G.ground, view.w, B - G.ground); // будмайданчик
    g.fillStyle = 'rgba(0,0,0,.1)'; g.fillRect(X, G.ground, view.w, 7);
    for (let i = 0; i < 40; i++) art.dot(X + rng() * view.w, G.ground + 14 + rng() * (B - G.ground), 2 + rng() * 4, 'rgba(0,0,0,.09)');
    if (G === TALL) art.box(18, 806, 524, 184, 24, 'rgba(255,255,255,.28)'); // майданчик для блоків
    art.use(ctx);
  }

  function drawBuilding() {
    const w = lv.cols * G.bw, m = lv.mission, up = fin ? fin.fly : 0, open = state === 'build' || state === 'enter' ? run.open() : [];
    ctx.save(); ctx.translate(0, -up);
    art.foot(m, G.site, G.ground, w, fin && fin.type === 'rocket' && fin.over > 0, t);
    // Привид наступного місця. Готову відповідь показує лише на початку.
    if (state === 'build') open.forEach(function (s, i) {
      if (s.roof) return;
      const p = slotPos(s), easy = lv.n < 7, text = lv.kind === 'color' ? '' : lv.kind === 'word' ? (easy || s.col === 0 ? s.key : '?') : lv.kind === 'order' && (easy || s.row === 0) ? s.key : '?';
      art.ghost(p[0] + lean(s.row), p[1], G.bw, G.bh, lv.kind === 'color' ? s.color : '#fb8c00', text, 1 + (i ? 0 : Math.sin(t * 6) * 0.03));
    });
    run.placed.forEach(function (q) {
      const p = slotPos(q.slot), who = fin && fin.items.filter(function (i) { return i.in && i.k === 1 && i.slot === q.slot; })[0];
      art.block(q.block, p[0] + (q.dx || 0) * (1 - tidy) * (lv.cols > 1 ? 0.3 : 1) + lean(q.slot.row), p[1], G.bw, G.bh, m, who && who.pic);
    });
    if (run.roof) art.roof(m, G.site + lean(lv.rows), G.ground - lv.rows * G.bh, w, G.rh, t, fin && fin.lit > 0);
    else if (state === 'build' && open[0] && open[0].roof) { const p = slotPos(open[0]); art.ghost(p[0] + lean(lv.rows), p[1], w, G.rh, '#fb8c00', '', 1 + Math.sin(t * 6) * 0.03); }
    ctx.restore();
  }
  function drawItem(it) {
    const sz = size(it.b), k = Math.max(0, it.pop), s = k < 1 ? k * (1.35 - 0.35 * k) : 1, tilt = it === held && it.mode !== 'fall' ? Math.max(-0.35, Math.min(0.35, (trolley.x - trolley.tx) * 0.006)) : 0;
    const glow = helped && it.mode === 'home' && it.b === run.answer();
    ctx.save(); ctx.translate(it.x, it.y); ctx.rotate(-tilt); ctx.scale(s, s);
    if (it.mode === 'home') { ctx.beginPath(); ctx.ellipse(0, sz[1] / 2 + 2, sz[0] * 0.5, 7, 0, 0, 7); ctx.fillStyle = 'rgba(0,0,0,.16)'; ctx.fill(); }
    if (glow) { ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 7); art.box(-sz[0] / 2 - 9, -sz[1] / 2 - 9, sz[0] + 18, sz[1] + 18, 16, '#ffeb3b'); ctx.globalAlpha = 1; }
    if (it.b.roof) art.roof(lv.mission, 0, sz[1] / 2, sz[0], sz[1], t, false); else art.block(it.b, 0, 0, sz[0], sz[1], lv.mission);
    ctx.restore();
  }
  // Табличка із завданням.
  function drawCard() {
    const s = run.next();
    if (state !== 'build' || !s || s.roof) return;
    const q = s.ask, k = lv.kind;
    if (k === 'order' || k === 'color') return; // тут усе видно на самій вежі
    const w = G.cardW, h = 116, a = Math.min(1, askT * 4), b = 1 + Math.max(0, 0.4 - askT) * 0.4;
    ctx.save(); ctx.translate(G.card[0], G.card[1]); ctx.scale(a * b, a * b);
    art.box(-w / 2, -h / 2, w, h, 22, '#fff', '#ffb300', 6);
    if (k === 'letter') art.text(q.key, 0, 5, 78, '#1d3557');
    else if (k === 'word') art.pic(lv.word[1], 0, 4, 78);
    else if (k === 'first') {
      art.pic(q.pic, G === WIDE ? 0 : -46, G === WIDE ? -18 : 3, 58);
      const y = G === WIDE ? 36 : 4, x = G === WIDE ? 0 : 44, z = 26, n = q.word.length;
      for (let i = 0; i < n; i++) art.text(i ? q.word[i] : '?', x + (i - (n - 1) / 2) * 24, y, i ? z : z + 8, i ? '#78909c' : '#fb8c00');
    } else if (k === 'sum') art.text(q.a + (q.minus ? '−' : '+') + q.b, 0, 5, 54, '#1d3557');
    else {
      const n = q.num, cols = n < 4 ? n : n < 5 ? 2 : 3, rows = Math.ceil(n / cols), z = rows > 2 ? 29 : 35;
      for (let i = 0; i < n; i++) { const r = Math.floor(i / cols), c = r === rows - 1 ? n - r * cols : cols; art.pic(q.pic, (i % cols - (c - 1) / 2) * 38, (r - (rows - 1) / 2) * (z + 4) + 2, z); }
    }
    ctx.restore();
  }
  function drawFinish() {
    if (!fin) return;
    if (fin.lit) { // маяк: темніє, промінь іде по колу
      const y = G.ground - lv.rows * G.bh - G.rh * 0.42;
      ctx.fillStyle = 'rgba(10,18,60,' + 0.5 * fin.lit + ')'; ctx.fillRect(-view.ox, -view.oy, view.w, view.h);
      ctx.globalAlpha = 0.75 * fin.lit;
      [0, Math.PI].forEach(function (o) {
        const a = Math.sin(t * 1.1) * 0.35 + o, r = 1100;
        const g = ctx.createRadialGradient(G.site, y, 10, G.site, y, r * 0.7); g.addColorStop(0, 'rgba(255,245,150,.95)'); g.addColorStop(1, 'rgba(255,245,150,0)');
        ctx.beginPath(); ctx.moveTo(G.site, y); ctx.lineTo(G.site + Math.cos(a - 0.13) * r, y + Math.sin(a - 0.13) * r); ctx.lineTo(G.site + Math.cos(a + 0.13) * r, y + Math.sin(a + 0.13) * r); ctx.fillStyle = g; ctx.fill();
      });
      ctx.globalAlpha = 1;
      art.dot(G.site, y, 16, '#fffde7');
      art.pic('🚢', G.site + G.bw + 60 + fin.over * 45, G.ground - 14, 62);
    }
    fin.items.forEach(function (i, n) {
      if (i.in && i.k === 1) return;
      const p = slotPos(i.slot), k = i.k, e = k * k * (3 - 2 * k);
      const x = i.in ? i.x + (p[0] - i.x) * e : i.x, y = i.in ? i.y + (p[1] - i.y) * e - Math.sin(k * Math.PI) * 90 : i.y - Math.abs(Math.sin(t * 4 + n)) * 9;
      art.pic(i.pic, x, y, i.in ? 58 - 20 * k : 58);
    });
  }

  function hand(x, y) { ctx.font = '62px system-ui'; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillStyle = '#000'; ctx.fillText('👆', x - 22, y); }
  function hint() {
    if (state === 'finish' && !fin.over && idle > 2.5) {
      const f = fin.items.filter(function (i) { return !i.in; })[0], y = G.ground - (fin.type === 'lighthouse' ? lv.rows * G.bh + G.rh * 0.3 : G.bh * 1.2);
      hand(f ? f.x : G.site, (f ? f.y + 6 : y) + Math.abs(Math.sin(t * 4)) * 12);
      return;
    }
    if (state !== 'build' || held) return;
    const quiz = !!run.next().ask, roof = run.next().roof;
    // Питання рука не видає: показує лише там, де відповідь і так видно на місці.
    const wait = roof ? 2 : lv.n < 2 && !run.placed.length ? 1 : quiz ? 11 : 6;
    if (idle < wait) return;
    const a = items.filter(function (q) { return q.b === run.answer(); })[0];
    if (!a || a.mode !== 'home') return;
    if (!roof && !(lv.n < 2)) helped = true;
    const s = run.open().filter(function (q) { return q.key === a.b.key; })[0], p = slotPos(s), k = Math.min(1, ((t * 0.55) % 1.35)), e = k * k * (3 - 2 * k);
    hand(a.x + (p[0] - a.x) * e, a.y + (p[1] - a.y) * e - Math.sin(e * Math.PI) * 60);
  }

  function giftDraw() {
    const X = -view.ox, Y = -view.oy, cx = G.W / 2, next = core.CRANES[(lv.n + 1) % core.CRANES.length], k = Math.min(1, stateT / 0.7), e = 1 - Math.pow(1 - k, 3), g = G === WIDE ? 470 : 760, x = G === WIDE ? cx - 150 : 170;
    ctx.fillStyle = '#62b6f7'; ctx.fillRect(X, Y, view.w, view.h);
    ctx.fillStyle = 'rgba(255,255,255,.22)';
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + t * 0.25; ctx.beginPath(); ctx.moveTo(cx, G.H / 2); ctx.lineTo(cx + Math.cos(a) * 1400, G.H / 2 + Math.sin(a) * 1400); ctx.lineTo(cx + Math.cos(a + 0.26) * 1400, G.H / 2 + Math.sin(a + 0.26) * 1400); ctx.fill(); }
    ctx.fillStyle = '#7cc65a'; ctx.fillRect(X, g, view.w, view.h);
    ctx.save(); ctx.translate((e - 1) * 700, 0);
    const jib = g - (G === WIDE ? 285 : 430), end = x + (G === WIDE ? 390 : 330), hx = x + 230 + Math.sin(t * 2) * 14;
    art.crane(next, x, g, jib, end, [Math.sin(t * 2), 0.2], t);
    art.hook(x + 230, jib, hx, jib + 120);
    art.pic('🎁', hx, jib + 158, 72);
    ctx.restore();
    art.text('Новий кран', cx, G === WIDE ? 78 : 170, G === WIDE ? 58 : 62, '#fff', '#1d6fb8');
  }

  function draw() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (!lv) { ctx.clearRect(0, 0, canvas.width, canvas.height); return; }
    ctx.setTransform(view.k, 0, 0, view.k, view.ox * view.k, view.oy * view.k);
    if (state === 'gift') { giftDraw(); sparks(); return; }
    ctx.drawImage(back, -view.ox, -view.oy, view.w, view.h);
    if (!theme.dark) for (let i = 0; i < 3; i++) { const x = ((i * 420 + t * 9) % (view.w + 240)) - 120 - view.ox, y = -view.oy + (G === WIDE ? 120 : 300) + i * 46; ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(x, y, 22, 0, 7); ctx.arc(x + 28, y - 10, 28, 0, 7); ctx.arc(x + 58, y, 20, 0, 7); ctx.fill(); }
    if (theme.snow) for (let i = 0; i < 40; i++) art.dot(-view.ox + (i * 137.5 + Math.sin(t + i) * 20) % view.w, -view.oy + (i * 71.3 + t * (30 + i % 5 * 9)) % view.h, 2 + i % 3, '#fff');
    drawBuilding();
    const roll = state === 'enter' ? Math.pow(1 - Math.min(1, stateT / 1.2), 3) * -900 : 0;
    const lx = held ? held : { x: trolley.x, y: trolley.y }, d = Math.hypot(lx.x - G.mast, lx.y - G.jib) || 1;
    ctx.save(); ctx.translate(roll, 0);
    art.crane(lv.crane, G.mast, G.ground, G.jib, G.end, [(lx.x - G.mast) / d, (lx.y - G.jib) / d], t);
    const busy = held && held.mode !== 'fall';
    art.hook(trolley.tx, G.jib, busy ? held.x : trolley.x, busy ? held.y - size(held.b)[1] / 2 + (held.b.roof ? 6 : 0) : trolley.y, busy && !held.b.roof ? G.bw * 0.36 : 0);
    ctx.restore();
    items.forEach(function (it) { if (it !== held) drawItem(it); });
    if (held) drawItem(held);
    drawCard();
    drawFinish();
    hint();
    if (state === 'enter') art.text('Рівень ' + (lv.n + 1), G.W / 2, G.H * 0.42, 68, '#fff', '#1d6fb8');
    floats.forEach(function (f) { ctx.globalAlpha = Math.min(1, (1.2 - f.t) * 2); art.text(f.text, f.x, f.y - f.t * 40, 64, '#ff8c1a', '#fff'); ctx.globalAlpha = 1; });
    if (state === 'party') art.text('🏆', G.W / 2, G.H * 0.42, 120 + Math.sin(t * 4) * 6, '#000');
    sparks();
  }
  function sparks() {
    bits.forEach(function (b) { ctx.globalAlpha = Math.min(1, b.life * 2); art.dot(b.x, b.y, b.r, b.c); });
    ctx.globalAlpha = 1;
  }

  let last = 0;
  function frame(now) {
    requestAnimationFrame(frame); // першим: один збій кадру не зупиняє гру
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    update(dt);
    draw();
  }

  // --- кнопки ---
  const ICON = ['🔊', '🔉', '🔇']; // усе, без музики, тиша
  let sound = Math.max(0, ICON.indexOf(read(SOUND)));
  function applySound() { audio.setMusic(sound === 0); audio.setMuted(sound === 2); $('sound').textContent = ICON[sound]; }
  $('sound').addEventListener('click', function () { sound = (sound + 1) % 3; write(SOUND, ICON[sound]); applySound(); });
  $('play').addEventListener('click', function () {
    audio.init();
    applySound();
    $('menu').hidden = true;
    document.body.classList.add('playing');
    openLevel();
  });
  $('next').addEventListener('click', function () { audio.sfx('click'); openLevel(); });
  if (progress.level) $('level').textContent = 'Рівень ' + (progress.level + 1);

  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  ['pointerup', 'pointercancel'].forEach(function (n) { canvas.addEventListener(n, up); });
  ['pointerdown', 'pointerup', 'touchend'].forEach(function (n) { window.addEventListener(n, function () { audio.wake(); }, true); }); // iPhone зараховує дотик, коли палець відпустили
  ['touchstart', 'touchmove'].forEach(function (n) { canvas.addEventListener(n, function (e) { e.preventDefault(); }, { passive: false }); });
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', function () {
    audio.setHidden(document.hidden);
    if (document.hidden) { if (finger) release(); } else if (state === 'build' && !held) ask(false); // нагадуємо завдання
  });
  if (root.stats) root.stats.onClose = function () { if (updateReady && state === 'menu') location.reload(); };

  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
    // Першого разу сторінкою керує сторож меню, тож дивимось саме на свого.
    const mine = function () { const c = navigator.serviceWorker.controller; return !!c && c.scriptURL === new URL('sw.js', location.href).href; };
    const had = mine();
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (!had || updateReady) return;
      updateReady = true;
      if (state === 'menu' && !(root.stats && root.stats.isOpen())) location.reload(); // посеред гри чекаємо кінця рівня
    });
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(function () {}); });
  }

  art.use(ctx);
  resize();
  requestAnimationFrame(frame);
  root.main = {
    update: update,
    peek: function () { return { state: state, lv: lv, run: run, items: items, held: held, fin: fin, view: view, idle: idle, helped: helped, progress: progress, slotPos: slotPos, G: G, sway: sway }; }
  };
})(window.RG = window.RG || {});
