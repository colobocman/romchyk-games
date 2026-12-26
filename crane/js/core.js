// Рівні без фізики й малювання: що будуємо, які числа й літери. Перевіряється в Node.
(function (root) {
  'use strict';
  const core = {};
  core.TYPES = ['tower', 'load', 'smash', 'word', 'puzzle', 'bridge', 'sort', 'stack'];
  core.THEMES = ['day', 'autumn', 'beach', 'night', 'winter', 'candy', 'sunset', 'space', 'jungle'];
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
  // Слова на 3–4 букви, відомі дитині; по два на рівень, від найрідніших. РОМЧИК довший, зате без зайвих літер і з підказками.
  core.WORDS = [
    ['ТАТО', '👨'], ['МАМА', '👩'], ['БАБА', '👵'], ['РОМЧИК', '👦'], ['КІТ', '🐱'], ['ДІМ', '🏠'], ['СОВА', '🦉'], ['ЛЕВ', '🦁'],
    ['РИБА', '🐟'], ['СИР', '🧀'], ['ВОДА', '💧'], ['ПЕС', '🐶'], ['ЖАБА', '🐸'], ['НІС', '👃'], ['СЛОН', '🐘'], ['ЛИС', '🦊'],
    ['КОЗА', '🐐'], ['ЗУБ', '🦷'], ['ВОВК', '🐺'], ['МЕД', '🍯'], ['ГРИБ', '🍄'], ['КИТ', '🐳'], ['РУКА', '✋'], ['РАК', '🦀'],
    ['ТОРТ', '🎂'], ['СІК', '🧃'], ['МИША', '🐭'], ['ОКО', '👁️'], ['ЇЖАК', '🦔'], ['ХЛІБ', '🍞']
  ];
  // Ящики в порту: перша літера → короткі знайомі слова. Спершу ті, що вже начитані.
  core.PORT = {
    'К': [['КІТ', '🐱'], ['КИТ', '🐳'], ['КОЗА', '🐐']],
    'Л': [['ЛЕВ', '🦁'], ['ЛИС', '🦊']],
    'С': [['СИР', '🧀'], ['СОВА', '🦉'], ['СЛОН', '🐘']],
    'В': [['ВОДА', '💧'], ['ВОВК', '🐺']],
    'М': [['МАМА', '👩'], ['МИША', '🐭'], ['МЕД', '🍯']],
    'Т': [['ТАТО', '👨'], ['ТОРТ', '🎂']],
    'Р': [['РИБА', '🐟'], ['РАК', '🦀']]
  };
  core.HEAVY = ['🐘', '🐻', '🦁', '🐮', '🐷', '🦛'];
  core.GIFTS = ['🌳', '🌷', '⛲', '🐶', '🐱', '🎈', '🚗', '🍦', '⚽', '🌈', '🦋', '🐰', '🎠', '🦖', '🚀', '🪁'];
  // Картинки з фігур: [фігура, x, y, ширина, висота, колір] у метрах, від задньої до передньої.
  const R = 'rect', O = 'round', V = 'tri';
  core.PICTURES = [
    { name: 'ДІМ', move: 'hop', face: [0, 1.25], parts: [[R, 0.95, 2.75, 0.5, 1.1, '#78909c'], [R, 0, 0.95, 2.8, 1.9, '#ffd54f'], [V, 0, 2.6, 3.4, 1.4, '#e53935'], [R, -0.8, 0.6, 0.7, 1.2, '#6d4c41'], [O, 0.8, 1.05, 0.8, 0.8, '#4fc3f7']] },
    { name: 'РАКЕТА', move: 'fly', face: [0, 1.75], parts: [[V, -0.95, 0.95, 1.1, 1.1, '#fb8c00'], [V, 0.95, 0.95, 1.1, 1.1, '#fb8c00'], [R, 0, 1.75, 1.5, 2.5, '#eceff1'], [V, 0, 3.65, 1.5, 1.3, '#e53935'], [O, 0, 2.45, 0.75, 0.75, '#4fc3f7']] },
    { name: 'МАШИНКА', move: 'drive', face: [0.55, 1.9], parts: [[R, 0.3, 1.95, 2, 1, '#4fc3f7'], [R, 0, 1.05, 4, 0.95, '#e53935'], [O, -1.15, 0.5, 1, 1, '#37474f'], [O, 1.15, 0.5, 1, 1, '#37474f']] },
    { name: 'СНІГОВИК', move: 'hop', face: [0, 3.35], parts: [[O, 0, 0.95, 1.9, 1.9, '#ffffff'], [O, 0, 2.3, 1.45, 1.45, '#f1f8ff'], [O, 0, 3.35, 1.05, 1.05, '#ffffff'], [R, 0, 4.1, 0.9, 0.65, '#5e35b1'], [V, 0, 2.3, 0.6, 0.6, '#fb8c00']] },
    { name: 'РОБОТ', move: 'hop', face: [0, 3.55], parts: [[R, 0, 3.5, 1.4, 1.1, '#ffb300'], [R, 0, 2.05, 2, 1.7, '#78909c'], [R, -0.55, 0.6, 0.6, 1.2, '#455a64'], [R, 0.55, 0.6, 0.6, 1.2, '#455a64'], [O, 0, 2.05, 0.8, 0.8, '#66bb6a'], [V, 0, 4.4, 0.8, 0.7, '#e53935']] },
    { name: 'КОРАБЛИК', move: 'drive', face: [0.5, 1.7], parts: [[R, -0.75, 2.65, 0.5, 1.1, '#e53935'], [R, -0.1, 1.65, 2.2, 1, '#ffffff'], [R, 0, 0.6, 4.2, 1.1, '#1e88e5'], [V, 1.45, 1.75, 1.0, 1.15, '#ffb300'], [O, -0.6, 1.65, 0.6, 0.6, '#4fc3f7']] },
    { name: 'ЗАМОК', move: 'hop', face: [0, 1.75], parts: [[R, -1.5, 1.3, 1, 2.6, '#b39ddb'], [R, 1.5, 1.3, 1, 2.6, '#b39ddb'], [R, 0, 1.05, 2, 2.1, '#d1c4e9'], [V, -1.5, 3.2, 1.3, 1.2, '#ec407a'], [V, 1.5, 3.2, 1.3, 1.2, '#ec407a'], [O, 0, 0.55, 0.9, 0.9, '#6d4c41']] },
    { name: 'КІТ', move: 'hop', face: [0, 2.5], parts: [[R, 1.05, 1.35, 0.35, 1.5, '#ef6c00'], [V, -0.5, 3.3, 0.65, 0.75, '#ef6c00'], [V, 0.5, 3.3, 0.65, 0.75, '#ef6c00'], [O, 0, 0.95, 1.9, 1.9, '#ffa726'], [O, 0, 2.5, 1.5, 1.5, '#ffb74d']] },
    { name: 'ДЕРЕВО', move: 'hop', face: [0, 1.75], parts: [[R, 0, 0.5, 0.7, 1, '#8d6e63'], [V, 0, 1.65, 3, 1.4, '#2e7d32'], [V, 0, 2.6, 2.3, 1.2, '#43a047'], [V, 0, 3.4, 1.6, 1, '#66bb6a'], [O, 0, 4.1, 0.6, 0.6, '#ffd600']] },
    { name: 'ЛІТАК', move: 'drive', face: [1.35, 1.3], parts: [[V, -1.6, 2.2, 0.8, 1, '#e53935'], [V, -0.1, 2.2, 1.5, 1, '#fb8c00'], [O, 0, 0.4, 0.75, 0.75, '#37474f'], [R, 0, 1.25, 3.9, 1.1, '#64b5f6'], [O, -0.7, 1.3, 0.5, 0.5, '#fff9c4'], [O, 0.2, 1.3, 0.5, 0.5, '#fff9c4']] },
    { name: 'РИБА', move: 'hop', face: [0.8, 2.1], parts: [[V, -1.3, 1.8, 1.3, 1.5, '#fb8c00'], [V, 0.3, 3.2, 1, 0.8, '#fb8c00'], [O, 0.3, 1.8, 2.3, 2.3, '#ffca28'], [O, -0.2, 1.4, 0.6, 0.6, '#ff8a65'], [O, 2, 3.4, 0.45, 0.45, '#b3e5fc']] },
    { name: 'ПОТЯГ', move: 'drive', face: [-1.3, 2.1], parts: [[R, 1.2, 2.35, 0.5, 0.9, '#37474f'], [R, 0.5, 1.35, 2.4, 1.1, '#43a047'], [R, -1.3, 1.7, 1.3, 1.9, '#e53935'], [V, -1.3, 2.95, 1.7, 0.6, '#ffca28'], [O, -1.2, 0.45, 0.9, 0.9, '#37474f'], [O, 1, 0.45, 0.9, 0.9, '#37474f']] },
    { name: 'ГРИБ', move: 'hop', face: [0, 1], parts: [[R, 0, 0.85, 1.1, 1.7, '#fff3e0'], [V, 0, 2.5, 3.6, 1.8, '#e53935'], [O, -0.6, 2.05, 0.5, 0.5, '#ffffff'], [O, 0.6, 2.05, 0.5, 0.5, '#ffffff'], [O, 0, 2.7, 0.4, 0.4, '#ffffff']] },
    { name: 'КАЧКА', move: 'drive', face: [0.75, 2.55], parts: [[R, 1.6, 2.25, 0.7, 0.35, '#fb8c00'], [O, -0.2, 1.05, 2.1, 2.1, '#ffd54f'], [O, 0.75, 2.45, 1.25, 1.25, '#ffe082'], [V, 0.75, 3.4, 0.9, 0.75, '#1e88e5'], [V, -0.5, 1.15, 1, 0.8, '#ffb300']] },
    { name: 'ТОРТ', move: 'hop', face: [0, 0.6], parts: [[R, 0, 0.6, 3.3, 1.2, '#f48fb1'], [R, 0, 1.7, 2.4, 1, '#fff3e0'], [R, 0, 2.65, 1.5, 0.9, '#ce93d8'], [R, 0, 3.5, 0.3, 0.8, '#4fc3f7'], [O, 0, 4.1, 0.45, 0.45, '#ffb300']] }
  ];
  core.STACKS = ['plain', 'cake', 'wind', 'burger', 'twin', 'zoo', 'boat'];
  core.LANDMARKS = ['🎡', '🏰', '🗽', '🎢', '🗼', '🏟️', '🎪', '🌋', '🕌', '⛩️']; // велика пам'ятка за кожен добудований район
  core.GUESTS = ['🦋', '🐦', '🛸', '🦜', '🚁', '🐝', '🦄', '🛩️', '🦉', '🐉', '🐞', '🦅', '🐧', '🦇', '🐙', '🦩', '🐢', '🦕', '👽', '🐬', '🦚', '🐳', '🎅', '🧚'];
  // Що ще з'являється в місті, коли добудовано 2, 3, 4… райони: [хто, вишина, швидкість, розмір].
  core.EXTRAS = [['🎈', 250, 9, 90], ['🚂', 26, 38, 84], ['🦒', 52, 12, 130], ['🌈', 215, 0, 250], ['🐘', 40, 10, 110], ['🚁', 285, 30, 80], ['🦖', 60, 14, 140], ['🚀', 300, 22, 90]]; // хто пролітає над будовою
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

  // Ряди для вежі: крок і звідки починати. Росте потроху; за двадцять заходимо зрідка.
  const ROWS = [[1, 3, 4], [1, 5, 5], [-1, 9, 10], [2, 2, 2], [1, 9, 12], [-1, 13, 16], [10, 10, 10], [2, 1, 4], [1, 14, 18], [5, 5, 5], [-2, 14, 16], [1, 17, 21], [-1, 18, 22], [3, 3, 3]];
  const rowAt = function (d) { return ROWS[d < ROWS.length ? d : 3 + (d - 3) % (ROWS.length - 3)]; };

  // Доданки: count чисел від 1 до top із сумою need, не всі однакові.
  function split(rng, need, count, top) {
    let p;
    do { p = []; let left = need; for (let i = 0; i < count - 1; i++) { const x = int(rng, 1, Math.max(1, Math.min(top, left - (count - 1 - i)))); p.push(x); left -= x; } p.push(left); }
    while (p.some(function (x) { return x > top || x < 1; }) || new Set(p).size < 2);
    return p;
  }
  // Доданки й зайві числа. Якщо треба три, двома не обійтись.
  function pieces(rng, need, count, top, total) {
    let all;
    do {
      all = split(rng, need, count, top);
      while (all.length < total) { const x = int(rng, 1, top); if (x !== need && all.filter(function (y) { return y === x; }).length < 2) all.push(x); }
    } while (core.subset(all, need).length !== count);
    return all;
  }
  // Приклади до десяти: спершу два числа, потім три.
  function sumTask(rng, kind, d) {
    const top = d < 1 ? 6 : d < 2 ? 8 : 10, q = { kind: kind };
    if (kind === 'plus') { q.num = int(rng, d < 1 ? 3 : 5, top); q.a = int(rng, 1, q.num - 1); q.b = q.num - q.a; q.text = q.a + ' + ' + q.b; q.say = [q.a + ' плюс', q.b + '?']; }
    else if (kind === 'minus') { q.a = int(rng, 4, top); q.b = int(rng, 1, Math.min(q.a - 1, d < 3 ? 3 : 6)); q.num = q.a - q.b; q.text = q.a + ' − ' + q.b; q.say = [q.a + ' мінус', q.b + '?']; }
    else if (kind === 'gap') { const sum = int(rng, 5, top); q.num = int(rng, 1, sum - 1); q.a = sum - q.num; q.text = q.a + ' + ? = ' + sum; }
    else if (kind === 'plus3') { q.num = int(rng, 5, top); const p = split(rng, q.num, 3, 6); q.text = p.join(' + '); q.say = [p[0] + ' плюс', p[1] + ' плюс', p[2] + '?']; }
    else if (kind === 'mix3') { const a = int(rng, 2, 6), b = int(rng, 1, 9 - a); q.num = int(rng, 1, a + b - 1); const c = a + b - q.num; q.text = a + ' + ' + b + ' − ' + c; if (b > 1) q.say = [a + ' плюс', b + ' мінус', c + '?']; }
    else { const r = [[1, 3, 7], [2, 2, 2], [-1, 7, 10], [1, 8, 12], [-1, 12, 15], [2, 1, 3], [2, 4, 4]][d % 7], f = int(rng, r[1], r[2]); q.num = f + r[0] * 3; q.text = [f, f + r[0], f + r[0] * 2, '?'].join(', '); }
    return q;
  }
  // Візерунок на вагонах: перші чотири вже стоять, треба продовжити.
  function pattern(rng, d) {
    const form = [[0, 1], [0, 1], [0, 0, 1], [0, 1, 2], [0, 1, 1], [0, 1, 2]][d < 6 ? d : 2 + d % 4], set = shuffled(shuffled([['🍎', '🍌', '🍇', '🍐'], ['🚗', '🚌', '🚒', '🚜'], ['🐶', '🐱', '🐸', '🐷'], ['⭐', '🌙', '❤️', '🍀']], rng)[0], rng);
    const row = Array.from({ length: 6 }, function (_, i) { return set[form[i % form.length]]; }), want = row.slice(4), extra = set.filter(function (p) { return row.indexOf(p) >= 0 && want.indexOf(p) < 0; }).concat(set.filter(function (p) { return row.indexOf(p) < 0; })).slice(0, 2);
    return { row: row, given: 4, items: want.concat(extra).map(function (p) { return { label: p, pic: p, w: 1.04, h: 1.04 }; }) };
  }
  const SMASH = [['plus'], ['plus', 'minus'], ['plus', 'minus', 'gap', 'next'], ['minus', 'plus', 'plus3', 'gap'], ['plus3', 'minus', 'next', 'plus3'], ['gap', 'plus3', 'mix3', 'minus'], ['plus3', 'mix3', 'next', 'gap']];

  // d — складність, k — котрий раз ця місія (від нього залежить, які саме слова й ваги чи вантажівка).
  const MAKE = {
    tower: function (rng, d) {
      const row = rowAt(d), step = row[0], floors = Math.min(5, 4 + Math.floor(d / 4)), from = int(rng, row[1], row[2]);
      const seq = Array.from({ length: Math.min(floors, step === 10 ? 3 : step === 5 ? 4 : 5) + 2 }, function (_, i) { return from + i * step; }).filter(function (x) { return x > 0; });
      const given = seq.slice(0, 2), want = seq.slice(2), extra = [], max = Math.max.apply(null, seq);
      // Зайві числа — схожі, але не з ряду.
      for (let i = 0; want.length + extra.length < Math.min(6, want.length + (d ? 2 : 1)); i++) {
        const x = want[int(rng, 0, want.length - 1)] + int(rng, 1, i > 20 ? 9 : 4) * (rng() < 0.5 ? -1 : 1);
        if (x > 0 && x <= (d < 2 ? Math.max(10, max) : Math.max(10, step === 10 ? max : max + 3)) && seq.indexOf(x) < 0 && extra.indexOf(x) < 0) extra.push(x);
      }
      const wide = [2.7, 2.3, 2.5, 2.0, 2.2, 1.9];
      return [{
        given: given, want: want,
        items: want.map(function (x, i) { return { label: String(x), num: x, w: Math.max(1.6, wide[i % 6] - (d > 2 ? (rng() * 0.5) : 0)), h: 1 }; })
          .concat(extra.map(function (x) { return { label: String(x), num: x, w: 2.1, h: 1 }; }))
      }];
    },
    load: function (rng, d, k) {
      const PLAN = [[[5, 2], [6, 2]], [[6, 2], [7, 2], [8, 2]], [[8, 2], [9, 2], [7, 3]], [[10, 2], [8, 3], [9, 3]]];
      const tens = d > 6 && k % 8 === 2, plan = tens ? [[15, 2], [20, 2], [20, 3]] : PLAN[d] || [[int(rng, 7, 10), 2], [int(rng, 7, 10), 3], [int(rng, 8, 10), 3]];
      return plan.map(function (p, i) {
        const all = tens ? [[5, 10, 5, 20], [10, 10, 5, 15], [10, 5, 5, 3]][i] : pieces(rng, p[0], p[1], p[0] - 1, d ? 5 : 4);
        return { need: p[0], count: tens ? core.subset(all, p[0]).length : p[1], pic: core.HEAVY[(k + i) % core.HEAVY.length], items: all.map(function (x) { const s = tens ? 0.9 + x * 0.014 : 0.9 + x * 0.03; return { label: String(x), num: x, w: s, h: s }; }) };
      });
    },
    smash: function (rng, d, k) {
      const out = [], used = {}, kinds = SMASH[d < SMASH.length ? d : 4 + d % 3];
      while (out.length < Math.min(5, 4 + Math.floor(d / 4))) {
        const q = sumTask(rng, kinds[out.length % kinds.length], d);
        if (used[q.text]) continue;
        used[q.text] = 1;
        const near = shuffled([-3, -2, -1, 1, 2, 3], rng).map(function (x) { return q.num + x; }).filter(function (x) { return x > 0 && (x <= 10 || q.kind === 'next'); }).slice(0, d > 3 ? 3 : 2);
        q.cols = shuffled([q.num].concat(near), rng);
        q.items = [];
        out.push(q);
      }
      out.push({ kind: 'free', cols: [], items: [], text: '' }); // наостанок — просто трощити
      return out;
    },
    word: function (rng, d, k) {
      const words = [0, 1].map(function (i) {
        const w = core.WORDS[(k * 2 + i) % core.WORDS.length], long = w[0].length > 4;
        const extra = shuffled(core.LETTERS.filter(function (l) { return w[0].indexOf(l) < 0; }), rng).slice(0, long ? 0 : Math.min(6 - w[0].length, d ? 2 : 1));
        return { word: w[0], pic: w[1], open: long ? 6 : d < 1 ? 2 - i : d < 3 ? 1 : 0, items: w[0].split('').concat(extra).map(function (l) { return { label: l, w: 1.04, h: 1.04 }; }) };
      });
      return k ? words.concat(pattern(rng, d)) : words;
    },
    bridge: function (rng, d) {
      const plan = [[[4, 2], [5, 2], [6, 2]], [[5, 2], [7, 2], [6, 2]], [[7, 2], [8, 2], [6, 3]], [[8, 2], [7, 3], [9, 3]]][d] || [[int(rng, 7, 9), 2], [int(rng, 7, 10), 3], [int(rng, 8, 10), 3]];
      return plan.map(function (p) {
        const all = pieces(rng, p[0], p[1], Math.min(6, p[0] - 1), d ? 5 : 4);
        return { need: p[0], count: p[1], items: all.map(function (x) { return { label: String(x), num: x, w: x * core.UNIT, h: 0.62 }; }) };
      });
    },
    sort: function (rng, d, k) {
      // Другий захід удвічі коротший, щоб не набридло.
      if (k % 2) return [0, 1].map(function (r) { // приклад їде до своєї відповіді
        const bins = shuffled((d < 2 ? [3, 4, 5, 6] : [4, 5, 6, 7, 8, 9, 10]), rng).slice(0, 3).sort(function (a, b) { return a - b; }), items = [];
        bins.forEach(function (sum) {
          const seen = {};
          while (Object.keys(seen).length < 2 - r) {
            const minus = d > 2 && Object.keys(seen).length === 1 - r && sum < 9, a = minus ? int(rng, sum + 1, 9) : int(rng, 1, sum - 1), b = Math.abs(sum - a), text = a + (minus ? '−' : '+') + b;
            if (seen[text] || (minus && b > 5)) continue;
            seen[text] = 1; items.push({ label: text, say: [a + (minus ? ' мінус' : ' плюс'), b + '?'], bin: String(sum), w: 1.14, h: 1.05 });
          }
        });
        return { sums: true, bins: bins.map(String), items: items };
      });
      const early = ['К', 'Л', 'С', 'В'];
      return [0, 1].slice(0, d ? 2 : 1).map(function (r) {
        const ls = shuffled(d < 2 ? early : Object.keys(core.PORT), rng).slice(0, 3), items = [];
        ls.forEach(function (l) { (d < 2 ? core.PORT[l] : shuffled(core.PORT[l], rng)).slice(0, 2 - r).forEach(function (w) { items.push({ label: w[0], pic: w[1], bin: l, w: 1.05, h: 1.05 }); }); });
        return { bins: ls, items: items };
      });
    },
    puzzle: function (rng, d, k) {
      return (k ? [0, 1] : [0]).map(function (i) {
        const p = core.PICTURES[(k ? k * 2 - 1 + i : 0) % core.PICTURES.length];
        const parts = p.parts.map(function (q, z) { return { shape: q[0], x: q[1], y: q[2], w: q[3], h: q[4], color: q[5], z: z, key: q[0] + q[3] + 'x' + q[4] }; });
        return { name: p.name, move: p.move, face: p.face, parts: parts, items: parts.map(function (q) { return { label: '', shape: q.shape, key: q.key, w: q.w, h: q.h, color: q.color, z: q.z }; }) };
      });
    },
    // Блоки гойдаються на гаку: торкнись — упаде. Скільки поверхів, стільки й лічимо.
stack: function (rng, d, k) {
      const look = core.STACKS[k ? 1 + (k - 1) % (core.STACKS.length - 1) : 0], n = { plain: 6, cake: 6, wind: 7, burger: 7, twin: 8, zoo: 8, boat: 7 }[look];
      const BURGER = [['bun', '#ffb74d'], ['salad', '#7cb342'], ['patty', '#795548'], ['cheese', '#ffca28'], ['tomato', '#e53935'], ['salad', '#7cb342'], ['top', '#ffb74d']], ZOO = shuffled(['🐻', '🐰', '🐶', '🐱', '🐼', '🦊', '🐸', '🐵'], rng);
      return [{
        look: look, floors: n, speed: 1.15 + Math.min(d, 5) * 0.08, crown: { plain: '🚩', cake: '🍓', wind: '🪁', burger: '😋', twin: '🌈', zoo: '👑', boat: '⚓' }[look],
        items: Array.from({ length: n }, function (_, i) {
          const it = { label: String(i + 1), num: i + 1, w: 2.5, h: 1 };
          if (look === 'cake') { it.look = 'cake'; it.w = 3 - i * 0.27; it.color = ['#f48fb1', '#fff3e0', '#a1887f'][i % 3]; }
          if (look === 'burger') { it.look = BURGER[i][0]; it.color = BURGER[i][1]; it.h = i === 6 ? 1 : i ? 0.6 : 0.8; it.w = 2.7; }
          if (look === 'zoo') { it.pic = ZOO[i]; it.look = 'zoo'; it.w = 2; }
          if (look === 'twin') it.w = 2.1;
          return it;
        })
      }];
    }
  };

  core.craneAt = function (n) { return core.CRANES[(n + Math.floor(n / core.TYPES.length) * 3) % core.CRANES.length]; };
  core.typeAt = function (n) { return core.TYPES[n % core.TYPES.length]; };
  // ease — на скільки кіл дати легше, якщо дитині важко.
  core.makeLevel = function (n, ease) {
    const rng = rngOf(n * 7 + 3), type = core.typeAt(n), k = Math.floor(n / core.TYPES.length), d = Math.max(0, k - (ease || 0));
    const lv = { n: n, type: type, hard: d, theme: core.THEMES[n % core.THEMES.length], crane: core.craneAt(n), scale: type === 'load' && k % 2 === 1, tasks: MAKE[type](rng, d, k) };
    lv.tasks.forEach(function (t) {
      const paint = shuffled(core.COLORS, rng);
      t.items.forEach(function (it, i) { it.color = it.color || paint[i % paint.length]; });
      if (type !== 'stack') t.items = shuffled(t.items, rng);
    });
    return lv;
  };

  // --- прогрес ---
  core.load = function (str) {
    const p = { level: 0, ease: 0, stars: {}, gifts: {}, guests: [], night: false };
    try {
      const d = JSON.parse(str) || {};
      if (typeof d.level === 'number' && d.level >= 0 && d.level < 1e6) p.level = Math.floor(d.level);
      if (d.ease >= 1 && d.ease <= 3) p.ease = Math.floor(d.ease);
      if (Array.isArray(d.guests)) p.guests = core.GUESTS.filter(function (g) { return d.guests.indexOf(g) >= 0; });
      p.night = d.night === true;
      Object.keys(d.gifts || {}).forEach(function (k) { if (/^\d+$/.test(k) && core.GIFTS.indexOf(d.gifts[k]) >= 0) p.gifts[k] = d.gifts[k]; });
      Object.keys(d.stars || {}).forEach(function (k) { const s = d.stars[k]; if (/^\d+$/.test(k) && s >= 1 && s <= 3) p.stars[k] = Math.floor(s); });
    } catch (e) { /* зіпсоване збереження — починаємо спочатку */ }
    return p;
  };
  // Дві вкладки: беремо більше з обох.
  core.merge = function (p, str) {
    const q = core.load(str);
    p.level = Math.max(p.level, q.level);
    Object.keys(q.stars).forEach(function (k) { p.stars[k] = Math.max(p.stars[k] || 0, q.stars[k]); });
    p.guests = core.GUESTS.filter(function (g) { return p.guests.indexOf(g) >= 0 || q.guests.indexOf(g) >= 0; });
    Object.keys(q.gifts).forEach(function (k) { p.gifts[k] = p.gifts[k] || q.gifts[k]; });
    return p;
  };
  // Важко — далі на коло легше, легко — повертаємось.
  core.adapt = function (p, stars, helps) {
    const k = Math.floor(p.level / core.TYPES.length);
    p.ease = Math.max(0, Math.min(3, k, p.ease + (stars < 2 || helps > 3 ? 1 : stars > 2 && helps < 2 ? -1 : 0)));
  };
  core.giftsFor = function (n) { return shuffled(core.GIFTS, rngOf(n * 13 + 5)).slice(0, 3); };

  root.core = core;
  if (typeof module !== 'undefined' && module.exports) module.exports = core;
})(typeof window !== 'undefined' ? (window.RG = window.RG || {}) : {});
