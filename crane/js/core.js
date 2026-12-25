// Рівні без фізики й малювання: що будуємо, які числа й літери. Перевіряється в Node.
(function (root) {
  'use strict';
  const core = {};
  core.TYPES = ['tower', 'load', 'smash', 'word', 'bridge', 'sort'];
  core.THEMES = ['day', 'autumn', 'beach', 'night', 'winter', 'candy', 'sunset'];
  core.CRANES = [
    { name: 'Жовтий кран', base: 'tower', body: '#f9a825', cab: '#fb8c00' },
    { name: 'Червоний автокран', base: 'truck', body: '#e53935', cab: '#b71c1c' },
    { name: 'Зелений гусеничний кран', base: 'crawler', body: '#43a047', cab: '#1b5e20' },
    { name: 'Синій кран на рейках', base: 'rail', body: '#1e88e5', cab: '#0d47a1' },
    { name: 'Помаранчевий автокран', base: 'truck', body: '#fb8c00', cab: '#e65100' },
    { name: 'Фіолетовий кран', base: 'tower', body: '#8e24aa', cab: '#5e1675' },
    { name: 'Бірюзовий гусеничний кран', base: 'crawler', body: '#00acc1', cab: '#00697a' },
    { name: 'Рожевий кран на рейках', base: 'rail', body: '#ec407a', cab: '#ad1457' }
  ];
  core.COLORS = ['#e53935', '#1e88e5', '#43a047', '#fbc02d', '#8e24aa', '#fb8c00', '#00acc1'];
  core.WORDS = [
    ['СОВА', '🦉'], ['МАМА', '👩'], ['СЛОН', '🐘'], ['ТАТО', '👨'], ['ВОДА', '💧'], ['ВОВК', '🐺'],
    ['ЛІТАК', '✈️'], ['КАВУН', '🍉'], ['ЛИМОН', '🍋'], ['АКУЛА', '🦈'],
    ['РАКЕТА', '🚀'], ['КОРОВА', '🐄'], ['ДЕРЕВО', '🌳']
  ];
  // Ящики в порту: перша літера → речі, назви яких уже начитано.
  core.PORT = {
    'К': [['КІТ', '🐱'], ['КИТ', '🐳'], ['КАВУН', '🍉'], ['КОРОВА', '🐄']],
    'Л': [['ЛЕВ', '🦁'], ['ЛИС', '🦊'], ['ЛІТАК', '✈️'], ['ЛИМОН', '🍋']],
    'С': [['СИР', '🧀'], ['СОВА', '🦉'], ['СЛОН', '🐘']],
    'Д': [['ДІМ', '🏠'], ['ДЕРЕВО', '🌳']],
    'В': [['ВОДА', '💧'], ['ВОВК', '🐺']]
  };
  core.LETTERS = 'ОАМТНРСІКЛПЕВИДУ'.split('');
  core.UNIT = 0.66; // метрів в одній поділці балки

  function rngOf(seed) { let s = (seed + 1) * 48271 % 2147483647; const f = function () { s = s * 16807 % 2147483647; return s / 2147483647; }; f(); return f; }
  core.rngOf = rngOf;
  const int = function (rng, a, b) { return a + Math.floor(rng() * (b - a + 1)); };
  function shuffled(list, rng) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  const sumOf = function (a) { return a.reduce(function (s, x) { return s + x; }, 0); };

  // Які з чисел list дають рівно need; null — ніяк.
  core.subset = function (list, need) {
    let best = null;
    (function go(i, left, got) {
      if (left === 0) { if (!best || got.length < best.length) best = got; return; }
      if (left < 0 || i >= list.length) return;
      go(i + 1, left - list[i], got.concat(i));
      go(i + 1, left, got);
    })(0, need, []);
    return best;
  };

  // Ряди для вежі: крок і звідки починати. Далі, ніж 50, не йдемо.
  const ROWS = [[1, 11, 40], [2, 2, 24], [10, 10, 10], [5, 5, 20], [-1, 15, 50], [3, 3, 12], [-2, 20, 40], [4, 4, 12], [-5, 40, 50], [1, 25, 43]];

  const MAKE = {
    tower: function (rng, d) {
      const row = ROWS[d % ROWS.length], step = row[0], floors = Math.min(6, 4 + Math.floor(d / 3));
      let seq;
      do {
        let from = int(rng, row[1], row[2]);
        if (step === 5 || step === -5) from = Math.round(from / 5) * 5;
        if (step === 2 || step === 4) from = Math.round(from / 2) * 2;
        seq = Array.from({ length: floors + 2 }, function (_, i) { return from + i * step; });
        if (step === 10) seq = seq.slice(0, 6);
      } while (Math.max.apply(null, seq) > 60 || Math.min.apply(null, seq) < 0);
      const given = seq.slice(0, 2), want = seq.slice(2, 2 + floors), extra = [];
      // Зайві числа — схожі, але не з ряду.
      while (want.length + extra.length < 6) {
        const x = want[int(rng, 0, want.length - 1)] + (Math.abs(step) === 1 ? int(rng, 3, 9) : int(rng, 1, 2) * (rng() < 0.5 ? -1 : 1));
        if (x > 0 && x <= 60 && seq.indexOf(x) < 0 && extra.indexOf(x) < 0) extra.push(x);
      }
      const wide = [2.7, 2.3, 2.5, 2.0, 2.2, 1.9];
      return [{
        given: given, want: want,
        items: want.map(function (x, i) { return { label: String(x), num: x, w: Math.max(1.6, wide[i % 6] - (d > 2 ? (rng() * 0.5) : 0)), h: 1 }; })
          .concat(extra.map(function (x) { return { label: String(x), num: x, w: 2.1, h: 1 }; }))
      }];
    },
    load: function (rng, d) {
      const out = [], tens = d % 3 === 2;
      for (let k = 0; k < (d ? 3 : 2); k++) {
        const pool = tens ? [5, 10, 10, 15, 20] : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], lo = tens ? 25 : Math.min(20, 8 + d * 2 + k * 2), hi = tens ? 50 : Math.min(30, 12 + d * 3 + k * 2);
        let parts, need;
        do { parts = Array.from({ length: d ? 3 : 2 + k % 2 }, function () { return pool[int(rng, 0, pool.length - 1)]; }); need = sumOf(parts); } while (need < lo || need > hi || new Set(parts).size < 2);
        const all = parts.slice();
        while (all.length < 6) { const x = pool[int(rng, 0, pool.length - 1)]; if (x !== need && all.filter(function (y) { return y === x; }).length < 2) all.push(x); }
        out.push({ need: need, items: all.map(function (x) { const s = tens ? 0.9 + x * 0.014 : 0.9 + x * 0.028; return { label: String(x), num: x, w: s, h: s }; }) });
      }
      return out;
    },
    smash: function (rng, d) {
      const out = [], used = {};
      while (out.length < Math.min(6, 4 + Math.floor(d / 2))) {
        const kind = d < 1 ? 'plus' : d < 2 ? ['plus', 'minus'][out.length % 2] : ['plus', 'minus', 'gap', 'next'][out.length % 4];
        const q = { kind: kind };
        if (kind === 'plus') { q.a = int(rng, d ? 5 : 3, 10); q.b = int(rng, 2, 9); q.num = q.a + q.b; q.text = q.a + ' + ' + q.b; }
        else if (kind === 'minus') { q.a = int(rng, 7, d > 3 ? 20 : 10); q.b = int(rng, 2, Math.min(9, q.a - 1)); q.num = q.a - q.b; q.text = q.a + ' − ' + q.b; }
        else if (kind === 'gap') { q.a = int(rng, 3, 10); q.num = int(rng, 2, 9); q.text = q.a + ' + ? = ' + (q.a + q.num); }
        else { const s = [1, 2, 5, 10][int(rng, 0, 3)], f = int(rng, 1, 5) * (s === 1 ? 7 : s); q.num = f + s * 3; q.text = f + ', ' + (f + s) + ', ' + (f + s * 2) + ', ?'; }
        if (used[q.text] || (!d && q.num > 15)) continue;
        used[q.text] = 1;
        const near = shuffled([-3, -2, -1, 1, 2, 3, 10], rng).map(function (x) { return q.num + x; }).filter(function (x) { return x > 0; }).slice(0, d > 1 ? 3 : 2);
        q.cols = shuffled([q.num].concat(near), rng);
        q.items = [];
        out.push(q);
      }
      return out;
    },
    word: function (rng, d, n) {
      const len = d < 1 ? 4 : d < 2 ? 5 : [6, 5, 4][d % 3], list = core.WORDS.filter(function (w) { return w[0].length === len; }), at = d < 1 ? 0 : d;
      return [0, 1].map(function (k) {
        const w = list[(at + k) % list.length], extra = shuffled(core.LETTERS.filter(function (l) { return w[0].indexOf(l) < 0; }), rng).slice(0, 6 - w[0].length);
        return { word: w[0], pic: w[1], open: d < 1 ? 1 : 0, items: w[0].split('').concat(extra).map(function (l) { return { label: l, w: 1.04, h: 1.04 }; }) };
      });
    },
    bridge: function (rng, d) {
      const out = [];
      for (let k = 0; k < 3; k++) {
        const need = Math.min(10, 5 + Math.min(3, d) + k), count = need > 6 && d ? 3 : 2;
        let parts;
        do { parts = []; let left = need; for (let i = 0; i < count - 1; i++) { const x = int(rng, 1, Math.min(6, left - (count - 1 - i))); parts.push(x); left -= x; } parts.push(left); } while (parts.some(function (x) { return x > 6; }) || new Set(parts).size < 2);
        const all = parts.slice();
        while (all.length < 5) { const x = int(rng, 1, 6); if (x !== need && all.filter(function (y) { return y === x; }).length < 2) all.push(x); }
        out.push({ need: need, items: all.map(function (x) { return { label: String(x), num: x, w: x * core.UNIT, h: 0.62 }; }) });
      }
      return out;
    },
    sort: function (rng, d) {
      if (d % 2) { // десятки: 27 їде туди, де двадцять-з-чимось
        return [0, 1].map(function () {
          const tens = shuffled([1, 2, 3, 4], rng).slice(0, 3).sort(), items = [];
          tens.forEach(function (t) { const u = shuffled([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], rng); for (let i = 0; i < 2; i++) items.push({ label: String(t * 10 + u[i]), num: t * 10 + u[i], bin: String(t), w: 1.05, h: 1.05 }); });
          return { tens: true, bins: tens.map(String), items: items };
        });
      }
      return [0, 1].slice(0, d ? 2 : 1).map(function () {
        const ls = shuffled(Object.keys(core.PORT), rng).slice(0, 3), items = [];
        ls.forEach(function (l) { shuffled(core.PORT[l], rng).slice(0, 2).forEach(function (w) { items.push({ label: w[0], pic: w[1], bin: l, w: 1.05, h: 1.05 }); }); });
        return { bins: ls, items: items };
      });
    }
  };

  core.typeAt = function (n) { return core.TYPES[n % core.TYPES.length]; };
  core.makeLevel = function (n) {
    const rng = rngOf(n * 7 + 3), type = core.typeAt(n), d = Math.floor(n / core.TYPES.length);
    const lv = { n: n, type: type, hard: d, theme: core.THEMES[n % core.THEMES.length], crane: core.CRANES[n % core.CRANES.length], tasks: MAKE[type](rng, d, n) };
    lv.tasks.forEach(function (t) {
      const paint = shuffled(core.COLORS, rng);
      t.items.forEach(function (it, i) { it.color = paint[i % paint.length]; });
      t.items = shuffled(t.items, rng);
    });
    return lv;
  };

  // --- прогрес ---
  core.load = function (str) {
    const p = { level: 0, stars: {} };
    try {
      const d = JSON.parse(str) || {};
      if (typeof d.level === 'number' && d.level >= 0 && d.level < 1e6) p.level = Math.floor(d.level);
      Object.keys(d.stars || {}).forEach(function (k) { const s = d.stars[k]; if (/^\d+$/.test(k) && s >= 1 && s <= 3) p.stars[k] = Math.floor(s); });
    } catch (e) { /* зіпсоване збереження — починаємо спочатку */ }
    return p;
  };
  // Дві вкладки: беремо більше з обох.
  core.merge = function (p, str) {
    const q = core.load(str);
    p.level = Math.max(p.level, q.level);
    Object.keys(q.stars).forEach(function (k) { p.stars[k] = Math.max(p.stars[k] || 0, q.stars[k]); });
    return p;
  };

  root.core = core;
  if (typeof module !== 'undefined' && module.exports) module.exports = core;
})(typeof window !== 'undefined' ? (window.RG = window.RG || {}) : {});
