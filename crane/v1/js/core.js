// Правила гри без малювання: рівні, блоки, що куди ставити. Перевіряється в Node.
(function (root) {
  'use strict';
  const core = {};
  core.THEMES = ['day', 'autumn', 'winter', 'beach', 'night', 'candy'];
  // Що будуємо: у кожної будівлі своя робота на фініші.
  core.MISSIONS = ['house', 'garage', 'lighthouse', 'castle', 'rocket'];
  core.CRANES = [
    { id: 'yellow', name: 'Жовтий кран', base: 'tower', body: '#f9a825', cab: '#fb8c00' },
    { id: 'red', name: 'Червоний автокран', base: 'truck', body: '#e53935', cab: '#b71c1c' },
    { id: 'green', name: 'Зелений гусеничний кран', base: 'crawler', body: '#43a047', cab: '#1b5e20' },
    { id: 'blue', name: 'Синій кран на рейках', base: 'rail', body: '#1e88e5', cab: '#0d47a1' },
    { id: 'orange', name: 'Помаранчевий автокран', base: 'truck', body: '#fb8c00', cab: '#e65100' },
    { id: 'violet', name: 'Фіолетовий кран', base: 'tower', body: '#8e24aa', cab: '#5e1675' },
    { id: 'teal', name: 'Бірюзовий гусеничний кран', base: 'crawler', body: '#00acc1', cab: '#00697a' },
    { id: 'pink', name: 'Рожевий кран на рейках', base: 'rail', body: '#ec407a', cab: '#ad1457' }
  ];
  core.COLORS = [['red', '#e53935'], ['blue', '#1e88e5'], ['green', '#43a047'], ['yellow', '#fbc02d'], ['violet', '#8e24aa']];
  // Спершу найуживаніші.
  core.LETTERS = 'ОАМТНРСІКЛПЕВИДУГБЗ'.split('');
  core.WORDS = [['КІТ', '🐱'], ['ДІМ', '🏠'], ['СИР', '🧀'], ['ЛЕВ', '🦁'], ['ПЕС', '🐶'], ['НІС', '👃'], ['МАМА', '👩'], ['ТАТО', '👨'], ['СОВА', '🦉'], ['ВОДА', '💧'], ['ВОВК', '🐺'], ['СЛОН', '🐘']];
  core.CARGO = ['🍎', '🎁', '🧸', '🥕', '⚽', '🍉', '🌻', '🍩'];

  function rngOf(seed) { let s = (seed + 1) * 48271 % 2147483647; return function () { s = s * 16807 % 2147483647; return s / 2147483647; }; }
  core.rngOf = rngOf;
  function shuffled(list, rng) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  // order, color і word — усі блоки одразу; решта — питання на кожен поверх.
  const KINDS = ['order', 'color', 'letter', 'word', 'count', 'first', 'sum'];
  core.kindAt = function (n) { return n < KINDS.length ? KINDS[n] : KINDS[(n * 3 + 1) % KINDS.length]; };

  function question(kind, n, rng, used) {
    const o = {};
    if (kind === 'letter') {
      o.pool = core.LETTERS.slice(0, Math.min(core.LETTERS.length, 6 + n));
      o.key = pick(o.pool);
    } else if (kind === 'first') {
      const w = core.WORDS.filter(function (x) { return used.indexOf(x[0][0]) < 0; });
      const c = w[Math.floor(rng() * w.length)];
      o.word = c[0]; o.pic = c[1]; o.key = c[0][0];
      o.pool = core.LETTERS.slice(0, 16);
    } else {
      const max = kind === 'count' ? Math.min(9, 4 + Math.floor(n / 4)) : Math.min(10, 5 + Math.floor(n / 6)), from = kind === 'sum' ? 2 : 1;
      o.pool = [];
      for (let i = from; i <= max; i++) o.pool.push(String(i));
      o.key = pick(o.pool);
      o.num = +o.key;
      if (kind === 'sum') {
        if (n > 18 && o.num < 9 && rng() < 0.5) { o.minus = true; o.b = 1 + Math.floor(rng() * Math.min(9 - o.num, 3)); o.a = o.num + o.b; }
        else { o.a = 1 + Math.floor(rng() * (o.num - 1)); o.b = o.num - o.a; }
      } else o.pic = core.CARGO[Math.floor(rng() * core.CARGO.length)];
    }
    return o;
    // Два поверхи з тією самою відповіддю поспіль нудні, а коли вже всі були — можна.
    function pick(pool) { const f = pool.filter(function (x) { return used.indexOf(x) < 0; }), a = f.length ? f : pool; return a[Math.floor(rng() * a.length)]; }
  }

  core.makeLevel = function (n) {
    const rng = rngOf(n), kind = core.kindAt(n);
    const lv = { n: n, kind: kind, theme: core.THEMES[n % core.THEMES.length], crane: core.CRANES[n % core.CRANES.length], mission: core.MISSIONS[n % core.MISSIONS.length], slots: [], cols: 1 };
    // Слово стоїть у ряд, а ракета й маяк широкими не бувають.
    if (kind === 'word' && (lv.mission === 'rocket' || lv.mission === 'lighthouse')) lv.mission = n % 2 ? 'castle' : 'house';
    const floors = Math.min(5, 3 + Math.floor(n / 6)), paint = shuffled(core.COLORS, rng);
    const color = function (i) { return paint[i % paint.length][1]; };
    let id = 0;
    const block = function (text, c) { return { id: id++, key: text, text: text, color: c }; };

    if (kind === 'word') {
      const w = lv.word = core.WORDS[Math.floor(n / 7) % core.WORDS.length];
      lv.cols = w[0].length;
      w[0].split('').forEach(function (l, i) { lv.slots.push({ col: i, row: 0, key: l }); });
      lv.blocks = w[0].split('').map(function (l, i) { return block(l, color(i)); });
      if (n >= 14) lv.blocks.push(block(shuffled(core.LETTERS.slice(0, 12).filter(function (l) { return w[0].indexOf(l) < 0; }), rng)[0], color(4))); // зайва літера
    } else if (kind === 'order') {
      const step = n >= 20 && n % 3 === 0 ? 2 : 1, span = (floors - 1) * step, from = n < 7 ? 1 : 1 + Math.floor(rng() * (10 - span)), back = n >= 10 && n % 2 === 0;
      lv.back = back; lv.step = step;
      for (let i = 0; i < floors; i++) lv.slots.push({ col: 0, row: i, key: String(back ? from + span - i * step : from + i * step) });
      lv.blocks = lv.slots.map(function (s, i) { return block(s.key, color(i)); });
    } else if (kind === 'color') {
      for (let i = 0; i < floors; i++) lv.slots.push({ col: 0, row: i, key: paint[i][0], color: paint[i][1] });
      lv.blocks = lv.slots.map(function (s) { return { id: id++, key: s.key, text: '', color: s.color }; });
    } else {
      const k = n < 4 ? 2 : n < 13 ? 3 : 4, used = [];
      for (let i = 0; i < floors; i++) {
        const q = question(kind, n, rng, used);
        used.push(q.key);
        const wrong = shuffled(q.pool.filter(function (x) { return x !== q.key; }), rng).slice(0, k - 1), tint = shuffled(paint, rng);
        delete q.pool;
        lv.slots.push({ col: 0, row: i, key: q.key, ask: q, pile: shuffled([q.key].concat(wrong), rng).map(function (x, j) { return block(x, tint[j][1]); }) });
      }
    }
    if (lv.blocks) {
      const sorted = lv.blocks;
      lv.blocks = shuffled(sorted, rng);
      if (lv.blocks.every(function (b, i) { return b === sorted[i]; })) lv.blocks.reverse();
    }
    lv.rows = lv.cols > 1 ? 1 : lv.slots.length;
    return lv;
  };

  // Хід будови. Хибний блок просто не лягає — програти нема як.
  core.createRun = function (lv) {
    const r = { placed: [], roof: false, wrong: 0, streak: 0 };
    const roof = { id: -1, key: 'roof', roof: true, text: '', color: '#e57373' };
    const roofSlot = { col: (lv.cols - 1) / 2, row: lv.rows, key: 'roof', roof: true };
    const done = function (s) { return r.placed.some(function (p) { return p.slot === s; }); };
    const free = function (b) { return !r.placed.some(function (p) { return p.block === b; }); };
    // Куди зараз можна ставити: у вежі — наступний поверх, у слові — будь-яке вільне місце.
    r.open = function () {
      const left = lv.slots.filter(function (s) { return !done(s); });
      if (!left.length) return r.roof ? [] : [roofSlot];
      return lv.kind === 'word' ? left : [left[0]];
    };
    r.next = function () { return r.open()[0] || null; };
    r.pile = function () {
      const s = r.next();
      if (!s) return [];
      if (s.roof) return [roof];
      return s.pile || lv.blocks.filter(free);
    };
    r.answer = function () { const s = r.next(); return s ? r.pile().filter(function (b) { return b.key === s.key; })[0] : null; };
    // col — над яким стовпчиком відпустили; без нього — перше вільне місце.
    r.slotAt = function (col) {
      const o = r.open();
      if (col === undefined || col === null) return o[0];
      return o.slice().sort(function (a, b) { return Math.abs(a.col - col) - Math.abs(b.col - col); })[0];
    };
    r.drop = function (block, slot) {
      if (r.open().indexOf(slot) < 0 || r.pile().indexOf(block) < 0) return null;
      if (block.key !== slot.key) { r.wrong++; r.streak++; return 'wrong'; }
      r.streak = 0;
      if (slot.roof) { r.roof = true; return 'roof'; }
      r.placed.push({ block: block, slot: slot });
      return 'ok';
    };
    return r;
  };

  // --- прогрес ---
  core.load = function (str) {
    const p = { level: 0 };
    try {
      const d = JSON.parse(str) || {};
      Object.keys(p).forEach(function (k) { if (typeof d[k] === 'number' && d[k] >= 0 && d[k] < 1e6) p[k] = Math.floor(d[k]); });
    } catch (e) { /* зіпсоване збереження — починаємо спочатку */ }
    return p;
  };
  // Дві вкладки: беремо більше з обох.
  core.merge = function (p, str) {
    const q = core.load(str);
    Object.keys(p).forEach(function (k) { p[k] = Math.max(p[k], q[k]); });
    return p;
  };

  root.core = core;
  if (typeof module !== 'undefined' && module.exports) module.exports = core;
})(typeof window !== 'undefined' ? (window.RG = window.RG || {}) : {});
