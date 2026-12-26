// Рівні без фізики й малювання: завдання, слова, числа й план підземелля. Перевіряється в Node.
(function (root) {
  'use strict';
  const core = {};
  core.TYPES = ['word', 'collect', 'order', 'sum', 'garden', 'sort'];
  core.THEMES = ['earth', 'sand', 'forest', 'snow', 'clay', 'candy', 'moon'];
  // Щорівня інша машина: вона забирає кульки, а в печері сама прориває хід.
  core.CARS = [
    { name: 'Синій самоскид', body: '#1e88e5', dark: '#0d47a1', cab: 'square' },
    { name: 'Червона вантажівка', body: '#e53935', dark: '#8e1b1b', cab: 'round' },
    { name: 'Зелений монстр-трак', body: '#43a047', dark: '#1b5e20', cab: 'nose', big: true },
    { name: 'Помаранчевий самоскид', body: '#fb8c00', dark: '#b65300', cab: 'square', lamp: true },
    { name: 'Фіолетова ракетовантажівка', body: '#8e24aa', dark: '#4a126b', cab: 'round', jet: true },
    { name: 'Жовтий кар’єрний велетень', body: '#fbc02d', dark: '#a97400', cab: 'high', big: true },
    { name: 'Бірюзовий фургон', body: '#00acc1', dark: '#00626e', cab: 'nose' },
    { name: 'Рожева вантажівка з бантом', body: '#ec407a', dark: '#94174a', cab: 'round', bow: true },
    { name: 'Динозавровоз', body: '#7cb342', dark: '#3d6b16', cab: 'square', spikes: true, big: true }
  ];
  core.COLORS = ['#e53935', '#1e88e5', '#43a047', '#fbc02d', '#8e24aa', '#fb8c00'];
  // Слова на 3–4 букви, відомі дитині, від найрідніших. РОМЧИК довший, тож у ньому бракує лише однієї літери.
  core.WORDS = [
    ['ТАТО', '👨'], ['МАМА', '👩'], ['БАБА', '👵'], ['РОМЧИК', '👦'], ['КІТ', '🐱'], ['ДІМ', '🏠'], ['СОВА', '🦉'], ['ЛЕВ', '🦁'],
    ['РИБА', '🐟'], ['СИР', '🧀'], ['ВОДА', '💧'], ['ПЕС', '🐶'], ['ЖАБА', '🐸'], ['НІС', '👃'], ['СЛОН', '🐘'], ['ЛИС', '🦊'],
    ['КОЗА', '🐐'], ['ЗУБ', '🦷'], ['ВОВК', '🐺'], ['МЕД', '🍯'], ['ГРИБ', '🍄'], ['КИТ', '🐳'], ['РУКА', '✋'], ['РАК', '🦀'],
    ['ТОРТ', '🎂'], ['СІК', '🧃'], ['МИША', '🐭'], ['ОКО', '👁️'], ['ЇЖАК', '🦔'], ['ХЛІБ', '🍞']
  ];
  core.FIRST = {
    'К': [['КІТ', '🐱'], ['КИТ', '🐳'], ['КОЗА', '🐐']], 'Л': [['ЛЕВ', '🦁'], ['ЛИС', '🦊']], 'С': [['СИР', '🧀'], ['СОВА', '🦉'], ['СЛОН', '🐘']],
    'В': [['ВОВК', '🐺'], ['ВОДА', '💧']], 'М': [['МАМА', '👩'], ['МИША', '🐭'], ['МЕД', '🍯']], 'Т': [['ТАТО', '👨'], ['ТОРТ', '🎂']], 'Р': [['РИБА', '🐟'], ['РАК', '🦀']]
  };
  core.LETTERS = 'ОАМТНРСІКЛПЕВИДУ'.split('');
  // Скарби на фініші: три знахідки складаються в одну. Для кожної місії свої.
  core.FINDS = {
    word: [['🎁', '🧸'], ['🎁', '🪀'], ['🎁', '🎺'], ['🎁', '⚽'], ['🎁', '🎨'], ['🎁', '🎸'], ['🎁', '🛴'], ['🎁', '🎠']],
    collect: [['🥕', '🐰'], ['🍯', '🐻'], ['🧀', '🐭'], ['🍌', '🐵'], ['🍎', '🦔'], ['🐟', '🐱'], ['🌽', '🐔'], ['🎋', '🐼']],
    order: [['🦴', '🦖'], ['🥚', '🐉'], ['🦴', '🦕'], ['🥚', '🐢'], ['🦴', '🐶'], ['🥚', '🦜'], ['🐚', '🐙'], ['🥚', '🐧']],
    sum: [['🔑', '👑'], ['💎', '🏰'], ['⭐', '🦄'], ['🔑', '🏆'], ['💎', '💍'], ['⭐', '🌈'], ['🔑', '🚪'], ['💎', '🔮']],
    garden: [['🌱', '🌳'], ['🌱', '🍓'], ['🌱', '🌵'], ['🌱', '🍉'], ['🌱', '🌴'], ['🌱', '🎃'], ['🌱', '🍇'], ['🌱', '🍄']],
    sort: [['⚙️', '🤖'], ['🔧', '🚀'], ['⚙️', '🚁'], ['🔧', '🚂'], ['⚙️', '🛸'], ['🔧', '🚜'], ['⚙️', '⛵'], ['🔧', '🏎️']]
  };
  core.START = 0.72; // де на траві стоїть машинка з буром (частка ширини)
  core.R = 0.64; // такий хід лишає палець

  function rngOf(seed) { let s = (seed + 1) * 48271 % 2147483647; const f = function () { s = s * 16807 % 2147483647; return s / 2147483647; }; f(); return f; }
  core.rngOf = rngOf;
  const int = function (rng, a, b) { return a + Math.floor(rng() * (b - a + 1)); };
  function shuffled(list, rng) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  // Які з чисел list дають рівно need, маючи вже взяті have; null — ніяк.
  core.subset = function (list, need, have) {
    let best = null;
    (function go(i, left, got) {
      if (left === 0 && (have || []).every(function (h) { return got.indexOf(h) >= 0; })) { if (!best || got.length < best.length) best = got; return; }
      if (left <= 0 || i >= list.length) return;
      go(i + 1, left - list[i], got.concat(i));
      go(i + 1, left, got);
    })(0, need, []);
    return best;
  };
  function split(rng, need, count, top) {
    let p;
    do { p = []; let left = need; for (let i = 0; i < count - 1; i++) { const x = int(rng, 1, Math.max(1, Math.min(top, left - (count - 1 - i)))); p.push(x); left -= x; } p.push(left); }
    while (p.some(function (x) { return x > top || x < 1; }) || new Set(p).size < 2);
    return p;
  }
  // Приклади до десяти: спершу два числа, потім три.
  function sumTask(rng, kind, d) {
    const top = d < 1 ? 5 : d < 2 ? 8 : 10, q = { type: 'sum', kind: kind };
    let num;
    if (kind === 'plus') { num = int(rng, d < 1 ? 2 : 4, top); const a = int(rng, 1, num - 1), b = num - a; q.text = a + ' + ' + b; q.say = [a + ' плюс', b + '?']; }
    else if (kind === 'minus') { const a = int(rng, d < 1 ? 3 : 4, top), b = int(rng, 1, Math.min(a - 1, d < 3 ? 3 : 6)); num = a - b; q.text = a + ' − ' + b; q.say = [a + ' мінус', b + '?']; }
    else if (kind === 'gap') { const sum = int(rng, 4, top); num = int(rng, 1, sum - 1); q.text = (sum - num) + ' + ? = ' + sum; }
    else if (kind === 'plus3') { num = int(rng, 4, top); const p = split(rng, num, 3, 6); q.text = p.join(' + '); q.say = [p[0] + ' плюс', p[1] + ' плюс', p[2] + '?']; }
    else if (kind === 'mix3') { const a = int(rng, 2, 6), b = int(rng, 1, 9 - a); num = int(rng, 1, a + b - 1); const c = a + b - num; q.text = a + ' + ' + b + ' − ' + c; if (b > 1) q.say = [a + ' плюс', b + ' мінус', c + '?']; }
    else { const r = [[1, 1, 6], [2, 1, 3], [-1, 6, 10], [1, 6, 9], [2, 2, 4], [5, 5, 5]][d % 6], f = int(rng, r[1], r[2]); num = f + r[0] * 3; q.text = [f, f + r[0], f + r[0] * 2, '?'].join(', '); q.next = true; }
    q.full = q.next ? q.text.replace('?', num) : kind === 'gap' ? q.text.replace('?', num) : q.text + ' = ' + num;
    q.answer = String(num);
    const near = shuffled([-3, -2, -1, 1, 2, 3], rng).map(function (x) { return num + x; }).filter(function (x) { return x > 0 && (x <= 10 || q.next); });
    q.trucks = shuffled([num].concat(near.slice(0, d < 1 ? 1 : 2)), rng).map(String);
    return q;
  }
  const SUMS = [['plus', 'plus', 'minus'], ['plus', 'minus', 'plus'], ['plus', 'minus', 'next'], ['plus3', 'minus', 'gap'], ['plus3', 'next', 'minus'], ['gap', 'plus3', 'mix3'], ['mix3', 'next', 'plus3']];

  // d — складність, k — котрий раз ця місія.
  const MAKE = {
    // Якої літери бракує: кульки мають потрапити до вантажівки з нею.
    word: function (rng, d, k) {
      return [0, 1, 2].map(function (i) {
        const w = core.WORDS[(k * 3 + i) % core.WORDS.length], at = w[0].length > 4 ? int(rng, 1, 2) : d < 1 ? [0, 0, 2][i] : int(rng, 0, w[0].length - 1), l = w[0][at];
        const fits = function (x) { const v = w[0].slice(0, at) + x + w[0].slice(at + 1); return core.WORDS.every(function (q) { return q[0] !== v; }); };
        const twin = { 'І': 'И', 'И': 'І' }[l]; // КІТ і КИТ, ЛІС і ЛИС не плутаємо
        const other = shuffled(core.LETTERS, rng).filter(function (x) { return x !== twin && w[0].indexOf(x) < 0 && fits(x); });
        return { type: 'word', word: w[0], pic: w[1], at: at, answer: l, trucks: shuffled([l].concat(other.slice(0, d < 1 ? 1 : 2)), rng) };
      });
    },
    // Набери рівно стільки: у кожній схованці своє число кульок.
    collect: function (rng, d) {
      const plan = [[[3, 2], [4, 2], [5, 2]], [[5, 2], [6, 2], [7, 2]], [[7, 2], [8, 2], [6, 3]], [[8, 2], [7, 3], [9, 3]]][d] || [[int(rng, 7, 9), 2], [int(rng, 7, 10), 3], [int(rng, 8, 10), 3]];
      return plan.map(function (p) {
        const total = d < 1 ? 3 : 4;
        let all;
        do {
          all = split(rng, p[0], p[1], Math.min(6, p[0] - 1));
          while (all.length < total) { const x = int(rng, 1, Math.min(6, p[0] + 1)); if (x !== p[0] && all.filter(function (y) { return y === x; }).length < 2) all.push(x); }
        } while (core.subset(all, p[0]).length !== p[1]);
        return { type: 'collect', need: p[0], count: p[1], pockets: shuffled(all, rng), trucks: [String(p[0])] };
      });
    },
    // Машинка риє хід за пальцем і збирає кристали по порядку.
    order: function (rng, d, k) {
      const rows = [[1, 1, 1, 4], [1, 1, 3, 5], [2, 2, 2, 5], [-1, 6, 9, 5], [1, 4, 6, 6], [2, 1, 1, 5], [-1, 8, 10, 6], [5, 5, 5, 4], [-2, 10, 10, 5], [1, 7, 9, 6]];
      const row = function (i) { const r = rows[i < rows.length ? i : 2 + (i - 2) % (rows.length - 2)], f = int(rng, r[1], r[2]); return { type: 'order', back: r[0] < 0, items: Array.from({ length: r[3] }, function (_, q) { return String(f + r[0] * q); }) }; };
      const w = core.WORDS[(k * 2) % core.WORDS.length], v = core.WORDS[(k * 2 + 1) % core.WORDS.length], word = function (x) { return { type: 'order', word: x[0], pic: x[1], items: x[0].split('') }; };
      return d ? [word(w), row(d), word(v)] : [row(0), word(w)];
    },
    sum: function (rng, d) {
      const used = {}, kinds = SUMS[d < SUMS.length ? d : 3 + d % 4], out = [];
      while (out.length < 3) { const q = sumTask(rng, kinds[out.length], d); if (used[q.text]) continue; used[q.text] = 1; out.push(q); }
      return out;
    },
    // Вода сама тече вниз: полий усі квіти. На табличці видно, скільки ще треба крапель.
    garden: function (rng, d) {
      const n = d < 1 ? [2, 3] : [3, 3];
      return n.map(function (c, i) { return { type: 'garden', needs: Array.from({ length: c }, function () { return int(rng, 4 + Math.min(2, d), 7 + Math.min(3, d)); }), flowers: shuffled(['🌻', '🌷', '🌹', '🌺', '🌼', '🌸'], rng).slice(0, c), i: i }; });
    },
    // Картинка їде до своєї першої літери.
    sort: function (rng, d) {
      return [2, d < 2 ? 2 : 3].map(function (c, r) {
        const ls = shuffled(d < 1 ? (r ? ['К', 'В'] : ['М', 'Т']) : Object.keys(core.FIRST), rng).slice(0, c);
        return { type: 'sort', trucks: ls, pockets: shuffled(ls, rng).map(function (l) { const w = d < 2 ? core.FIRST[l][0] : core.FIRST[l][int(rng, 0, core.FIRST[l].length - 1)]; return { key: l, word: w[0], pic: w[1] }; }) };
      });
    }
  };

  core.typeAt = function (n) { return core.TYPES[n % core.TYPES.length]; };
  core.findAt = function (n) { const a = core.FINDS[core.typeAt(n)]; return a[Math.floor(n / 6) % a.length]; };
  // ease — на скільки кіл дати легше, якщо дитині важко.
  core.makeLevel = function (n, ease) {
    const rng = rngOf(n * 7 + 3), type = core.typeAt(n), k = Math.floor(n / core.TYPES.length), d = Math.max(0, k - (ease || 0));
    return { n: n, type: type, hard: d, theme: core.THEMES[n % core.THEMES.length], car: core.CARS[n % core.CARS.length], find: core.findAt(n), tasks: MAKE[type](rng, d, k) };
  };

  // Фініш рівня: для кожної місії своє діло, тож шість рівнів поспіль завершуються по-різному.
  core.finale = function (lv) {
    const f = lv.find, d = Math.min(2, lv.hard);
    return Object.assign({ hard: d }, {
      word: { type: 'gift', trucks: [''], answer: '', goal: 3, show: f[0] }, // три подарунки котяться до вантажівки
      collect: { type: 'feed', needs: [3, 3, 3], flowers: [f[1], f[1], f[1]], show: f[0] }, // погодуй трьох голодних звірят
      order: { type: 'find' }, // розкопай три знахідки
      sum: { type: 'find', stones: true }, // розбий каміння, у якому сховано скарб
      garden: { type: 'grow', needs: [20], flowers: [f[1]] }, // одна насінина виростає велетнем
      sort: { type: 'drive', items: ['*', '*', '*'], show: f[0] } // машинка з буром збирає деталі
    }[lv.type]);
  };

  // --- план підземелля: y росте вниз, одиниця — приблизно ширина двох кульок ---
  core.size = function (aspect) { // aspect = ширина / висота екрана
    return aspect < 1 ? { w: 10, h: Math.max(12.8, Math.min(18, 10 / aspect)), sky: 2.5, tall: true } : { w: Math.max(12.6, Math.min(20.5, 9.2 * aspect)), h: 9.2, sky: 1.95, tall: false };
  };
  const dist = function (a, b, c, d) { return Math.hypot(a - c, b - d); };
  // Відстань до заокругленої схованки (мінус — усередині).
  core.pocketGap = function (p, x, y) { const c = 0.45, dx = Math.abs(x - p.x) - p.w / 2 + c, dy = Math.abs(y - p.y) - p.h / 2 + c; return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - c; };
  // Наскільки скеля здіймається між отворами, щоб кульки скочувались до них.
  core.ridge = function (m, x) {
    if (!m.holes.length) return 0;
    let edge = 1e9;
    m.holes.forEach(function (h) { edge = Math.min(edge, Math.abs(x - h.x) - h.w / 2); });
    return Math.min(1.2, Math.max(0, edge) * (m.tall ? 0.45 : 0.32));
  };
  // Скеля внизу з отворами над вантажівками: додатне — камінь.
  core.bedAt = function (m, x, y) {
    let edge = 1e9;
    m.holes.forEach(function (h) { if (!h.shut) edge = Math.min(edge, Math.abs(x - h.x) - h.w / 2); });
    return Math.min(y - m.deep + core.ridge(m, x), edge); // стінки отвору йдуть аж до кузова, щоб кулька не зависла на розі
  };

  // Хід від (sx, sy) до отвору hole: лише вниз або косо, повз камені й чужі схованки. null — не пройти.
  const G = 0.25;
  core.route = function (m, sx, sy, hole, skip) {
    const nx = Math.round(m.w / G), y0 = Math.round(sy / G), y1 = Math.round((m.deep + 0.1) / G), cost = [], from = [];
    const free = function (x, y) {
      if (x < core.R || x > m.w - core.R) return false;
      if (m.rocks.some(function (r) { return !r.broken && dist(x, y, r.x, r.y) < r.r + core.R + 0.04; })) return false;
      if (m.pockets.some(function (p, i) { return i !== skip && core.pocketGap(p, x, y) < core.R + 0.12; })) return false;
      return core.bedAt(m, x, y) < -0.4;
    };
    if (y1 <= y0) return Math.abs(sx - hole.x) < hole.w / 2 ? [[sx, sy], [hole.x, m.deep + 0.2]] : null;
    const s = Math.max(0, Math.min(nx, Math.round(sx / G)));
    cost[0] = []; from[0] = []; cost[0][s] = 0;
    for (let j = 1; j <= y1 - y0; j++) {
      cost[j] = []; from[j] = [];
      for (let i = 0; i <= nx; i++) {
        const y = (y0 + j) * G;
        let best = 1e9, b = -1;
        if (!free(i * G, y)) continue;
        for (let q = -3; q <= 3; q++) { const c = cost[j - 1][i + q]; if (c === undefined || (Math.abs(q) > 1 && !free((i + q / 2) * G, y - G / 2))) continue; const v = c + Math.hypot(q, 1) + (from[j - 1][i + q] !== undefined && from[j - 1][i + q] - (i + q) !== q ? 0.05 : 0); if (v < best) { best = v; b = i + q; } }
        if (b >= 0) { cost[j][i] = best; from[j][i] = b; }
      }
    }
    let i = -1, best = 1e9;
    const last = cost.length - 1;
    for (let x = 0; x <= nx; x++) if (Math.abs(x * G - hole.x) < hole.w / 2 - 0.4 && cost[last][x] !== undefined && cost[last][x] + Math.abs(x * G - hole.x) < best) { best = cost[last][x] + Math.abs(x * G - hole.x); i = x; }
    if (i < 0) return null;
    const out = [];
    for (let j = last; j >= 0; j--) { out.unshift([i * G, (y0 + j) * G]); i = from[j][i]; }
    out[0] = [sx, sy];
    // Згладжуємо сходинки, щоб рука вела рівно.
    for (let r = 0; r < 3; r++) for (let q = 1; q < out.length - 1; q++) { const x = (out[q - 1][0] + out[q][0] * 2 + out[q + 1][0]) / 4; if (free(x, out[q][1])) out[q][0] = x; }
    out.push([out[out.length - 1][0], m.deep + 0.3]);
    return out;
  };

  // Де схованки, камені, отвори й кристали для завдання q.
  core.makeMap = function (q, size, seed, d) {
    const rng = rngOf(seed * 31 + 17), w = size.w, h = size.h, tall = size.tall, road = h - 0.35, deep = q.type === 'order' || q.type === 'drive' ? h - 0.5 : road - 1.95, top = size.sky;
    const wide = q.type === 'garden' ? 1.6 : q.type === 'grow' ? 2.6 : 2.1;
    const n = q.trucks ? q.trucks.length : q.needs ? q.needs.length : 0, gap = Math.min(w / Math.max(1, n), 5.6);
    let m = null;
    for (let go = 0; go < 90; go++) {
      m = { w: w, h: h, tall: tall, sky: top, deep: deep, road: road, holes: [], pockets: [], rocks: [], gems: [] };
      const shift = n === 1 ? (rng() - 0.5) * (w - 5) : 0;
      for (let i = 0; i < n; i++) m.holes.push({ x: w / 2 + shift + (i - (n - 1) / 2) * gap - (q.trucks ? 0.42 : 0), w: wide, label: q.trucks ? q.trucks[i] : String(q.needs[i]) });
      const p1 = top + 1.35;
      if (q.type === 'word' || q.type === 'sum') m.pockets.push({ x: 2.2 + rng() * (w - 4.4), y: p1 - 0.1, w: 3.3, h: 1.25, n: 12, r: 0.27 });
      else if (q.type === 'gift') [0, 1, 2].forEach(function (i) { m.pockets.push(tall ? { x: i === 1 ? w / 2 + (rng() - 0.5) * 2 : i ? w - 1.7 : 1.7, y: p1 + 0.2 + (i === 1 ? 2.6 : rng() * 0.8), w: 1.8, h: 1.6, n: 1, r: 0.5 } : { x: w * (i + 0.5) / 3 + (rng() - 0.5) * 1.5, y: p1 + 0.1 + rng() * 0.6, w: 1.8, h: 1.6, n: 1, r: 0.5 }); });
      else if (q.type === 'feed') m.pockets.push({ x: w / 2 + (rng() - 0.5) * (w - 7), y: p1 - 0.05, w: 4.4, h: 1.5, n: 12, r: 0.3 });
      else if (q.type === 'grow') m.pockets.push({ x: (rng() < 0.5 ? 0.27 : 0.73) * w, y: p1 - 0.05, w: 4.2, h: 1.3, n: 44, r: 0.17 });
      else if (q.type === 'garden') m.pockets.push({ x: w / 2 + (rng() - 0.5) * (w - 7), y: p1 - 0.05, w: 4.2, h: 1.3, n: 44, r: 0.17 });
      else if (q.type === 'collect') q.pockets.forEach(function (c, i) {
        const cols = tall ? 2 : q.pockets.length, row = Math.floor(i / cols), inRow = Math.min(cols, q.pockets.length - row * cols);
        m.pockets.push({ x: (i % cols + 0.5) * w / inRow + (rng() - 0.5) * 0.6, y: p1 + row * 2.75 + (tall ? 0.1 : rng() * 0.35), w: Math.max(1.5, Math.ceil(c / 2) * 0.64 + 0.5), h: 1.45, n: c, r: 0.3, label: String(c) });
      });
      else if (q.type === 'sort') (go < 50 ? q.pockets : q.pockets.slice().sort(function (a, b) { return q.trucks.indexOf(a.key) - q.trucks.indexOf(b.key); })).forEach(function (c, i) { const s = Math.min(5, w / q.pockets.length); m.pockets.push({ x: w / 2 + (i - (q.pockets.length - 1) / 2) * s, y: p1, w: Math.min(2.6, s - 0.7), h: 1.45, n: 7, r: 0.27, key: c.key, pic: c.pic, word: c.word }); });
      else if (q.type === 'find') m.pockets.push({ x: w / 2, y: deep - 1.45, w: 4.4, h: 2, n: 0, r: 0.27 }); // печера, де чекають на знахідки
      else { // кристали: не тісно й не під самою травою
        const list = shuffled(q.items || [], rng), y0 = top + 1.3, y1 = deep - 0.6;
        for (let i = 0; i < list.length; i++) for (let t = 0; t < 60; t++) {
          const x = 1.1 + rng() * (w - 2.2), y = y0 + rng() * (y1 - y0);
          if (m.gems.every(function (g) { return dist(g.x, g.y, x, y) > (tall ? 2.7 : 2.6); }) && Math.hypot(x - w * core.START, y - top) > 2) { m.gems.push({ x: x, y: y, label: list[i] }); break; }
        }
        if (m.gems.length < list.length) continue;
      }
      const rocks = q.type === 'find' ? 0 : Math.max(0, Math.min(tall ? 5 : 4, d + (q.type === 'collect' ? -1 : q.type === 'garden' ? 1 : 0)) - Math.floor(go / 14));
      for (let i = 0, t = 0; i < rocks && t < 80; t++) {
        const r = { r: 0.5 + rng() * 0.32, x: 1 + rng() * (w - 2), y: top + 2.9 + rng() * (deep - top - 4) };
        if (m.rocks.some(function (o) { return dist(o.x, o.y, r.x, r.y) < o.r + r.r + 1.5; }) || m.pockets.some(function (p) { return core.pocketGap(p, r.x, r.y) < r.r + 0.35; }) || m.gems.some(function (g) { return dist(g.x, g.y, r.x, r.y) < r.r + 1.35; })) continue;
        r.a = rng() * 6; r.hp = 3; m.rocks.push(r); i++;
      }
      if (n && !m.pockets.every(function (p, i) { return m.holes.every(function (o) { return (q.type === 'sort' && o.label !== p.key) || core.route(m, p.x, p.y + p.h / 2 - 0.4, o, i); }); })) continue;
      // Кожне завдання має хотіти думки: відповідь не завжди просто внизу.
      if (n > 1 && q.answer && go < 40 && d > 0) { const o = m.holes[q.trucks.indexOf(q.answer)]; if (Math.abs(o.x - m.pockets[0].x) < 1.2) continue; }
      m.tries = go;
      return m;
    }
    m.failed = true;
    return m;
  };

  // Мешканці землі: лише малюнки там, де їм вільно. busy — інші місця, яких не займати: {x, y}.
  core.critters = function (m, type, seed, busy) {
    const rng = rngOf(seed * 13 + 5), out = [], gems = type === 'order' || type === 'drive' || type === 'find';
    const kinds = ['worm'].concat(shuffled(['shell', 'snail', 'root'].concat(gems ? [] : 'crystal'), rng)), n = m.tall ? 4 : 3; // кристал не плутаємо з тими, які треба збирати
    for (let t = 0; t < 120 && out.length < n; t++) {
      const x = 0.9 + rng() * (m.w - 1.8), y = m.sky + 1 + rng() * (m.deep - m.sky - 1.6);
      if (core.bedAt(m, x, y) > -0.6 || m.pockets.some(function (p) { return core.pocketGap(p, x, y) < 0.8 || (p.label || p.pic) && Math.abs(x - p.x) < 1.1 && y < p.y && y > p.y - 2; })) continue;
      if (m.rocks.some(function (r) { return dist(r.x, r.y, x, y) < r.r + 0.8; }) || m.gems.concat(busy || []).some(function (g) { return dist(g.x, g.y, x, y) < 1.6; }) || out.some(function (o) { return dist(o.x, o.y, x, y) < 2.6; })) continue;
      out.push({ kind: kinds[out.length], x: x, y: y, a: (rng() - 0.5) * 0.7 });
    }
    return out;
  };

  // --- прогрес ---
  core.load = function (str) {
    const p = { level: 0, ease: 0, stars: {} };
    try {
      const d = JSON.parse(str) || {};
      if (typeof d.level === 'number' && d.level >= 0 && d.level < 1e6) p.level = Math.floor(d.level);
      if (d.ease >= 1 && d.ease <= 3) p.ease = Math.floor(d.ease);
      Object.keys(d.stars || {}).forEach(function (k) { const s = d.stars[k]; if (/^\d+$/.test(k) && s >= 1 && s <= 3) p.stars[k] = Math.floor(s); });
    } catch (e) { /* зіпсоване збереження — починаємо спочатку */ }
    return p;
  };
  core.merge = function (p, str) { // дві вкладки: беремо більше з обох
    const q = core.load(str);
    p.level = Math.max(p.level, q.level);
    Object.keys(q.stars).forEach(function (k) { p.stars[k] = Math.max(p.stars[k] || 0, q.stars[k]); });
    return p;
  };
  // Важко — далі на коло легше, легко — повертаємось.
  core.adapt = function (p, stars, helps) {
    const k = Math.floor(p.level / core.TYPES.length);
    p.ease = Math.max(0, Math.min(3, k, p.ease + (stars < 2 || helps > 1 ? 1 : stars > 2 && helps < 1 ? -1 : 0)));
  };

  root.core = core;
  if (typeof module !== 'undefined' && module.exports) module.exports = core;
})(typeof window !== 'undefined' ? (window.RG = window.RG || {}) : {});
