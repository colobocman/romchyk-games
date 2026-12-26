(function (root) {
  'use strict';
  const core = root.core, audio = root.audio, art = root.art, sim = root.sim;
  if (!core || !audio || !art || !sim || !root.music) { if (root.fileLost) root.fileLost(); return; }

  const KEY = 'rd2_progress', SOUND = 'rd_sound', M = 50; // одиниць малюнка в одиниці підземелля
  const PRAISE = ['Молодець!', 'Супер!', 'Чудово!', 'Так тримати!', 'Оце так!', 'Клас!', 'Фантастика!', 'Точно в ціль!'];
  // soil — ґрунт згори й знизу, rim — край ходу, cave — темрява в ході, rock — скеля внизу.
  const THEMES = {
    earth: { sky: ['#5bb5f5', '#dff4ff'], hill: '#a5d6a7', grass: '#66bb3f', soil: ['#b9793f', '#8a5228'], rim: '#5f3518', cave: ['#3d2414', '#2a180d'], rock: '#78838f', decor: ['🌳', '🌻', '🌲', '🌷'] },
    sand: { sky: ['#3fb8f0', '#d5f5ff'], hill: '#ffe0a3', grass: '#f2d27a', soil: ['#e6b768', '#c48a3f'], rim: '#96632a', cave: ['#5d3d1c', '#432a12'], rock: '#9a7f6b', decor: ['🌴', '🌵', '🐚', '🌴'] },
    forest: { sky: ['#6cc5a9', '#e6fff2'], hill: '#7fbf8e', grass: '#3f9b4b', soil: ['#8d6a4a', '#5f452f'], rim: '#3f2c1c', cave: ['#2b2018', '#1c140e'], rock: '#6b7a73', decor: ['🌲', '🍄', '🌲', '🌿'] },
    snow: { sky: ['#8ec5ea', '#f0f9ff'], hill: '#cfe6f3', grass: '#f7fcff', soil: ['#a9c4d6', '#7596ae'], rim: '#4b6b84', cave: ['#263f54', '#1a2d3d'], rock: '#6f86a0', decor: ['🌲', '⛄', '🎄', '🌲'], snow: true },
    clay: { sky: ['#f7b267', '#fff0d0'], hill: '#e0a458', grass: '#c98b3c', soil: ['#c9603c', '#95381f'], rim: '#6b2413', cave: ['#45180d', '#2e0f08'], rock: '#8a7770', decor: ['🍁', '🎃', '🌳', '🍄'] },
    candy: { sky: ['#ff9ec7', '#fff0f7'], hill: '#ffc9de', grass: '#b9ecae', soil: ['#d98ab5', '#a85a8c'], rim: '#7a3763', cave: ['#4d1f40', '#35132b'], rock: '#9a86b8', decor: ['🍭', '🧁', '🍩', '🍦'] },
    moon: { sky: ['#141d47', '#46579c'], hill: '#5a628a', grass: '#b8bccb', soil: ['#8389a3', '#5b607c'], rim: '#3c4059', cave: ['#20233a', '#14162a'], rock: '#4c5270', decor: ['🚀', '🛸', '⭐', '🛰️'], dark: true }
  };
  const GOLD = ['#ffd000', '#fff3a0', '#ff9500'], PARTY = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#ff8fab'], WATER = ['#4fc3f7', '#b3e5fc', '#29b6f6'];
  const ICON = { word: '', collect: '⚖️', order: '💎', sum: '➕', garden: '💧', sort: '🐱' };

  const canvas = document.getElementById('game'), ctx = canvas.getContext('2d');
  const sheet = function () { return document.createElement('canvas'); };
  // back — небо й темрява ходів; soil — земля, з якої палець вирізає ходи; over — ціла земля, коли вона заростає.
  const back = sheet(), soil = sheet(), rimC = sheet(), over = sheet(), stone = sheet();
  const $ = function (id) { return document.getElementById(id); };
  let store = null;
  try { store = window.localStorage; } catch (e) { /* приватний режим */ }
  const read = function (k) { try { return store.getItem(k); } catch (e) { return null; } };
  const write = function (k, v) { try { store.setItem(k, v); } catch (e) { /* без збереження */ } };

  const progress = core.load(read(KEY));
  let state = 'menu'; // menu, play, win, museum
  let t = 0, stateT = 0, lv = null, s = null, m = null, theme = THEMES.earth, scr = null, view = null, taskNo = 0, updateReady = false;
  let told = false; // «Я допоможу!» вже сказано
  let trouble = 0; // скільки разів не вийшло: 1 — рука показує хід, 1.5 — земля копається сама
  let bits = [], floats = [], shake = 0, finger = null, helped = false, asked = false, helps = 0, wrongs = 0, auto = null, digSound = 0, spin = 0, fin = null, won = 0;
  let scroll = 0, drag = null, dragged = false, fresh = -1, healing = false;
  const clamp = function (x, a, b) { return Math.max(a, Math.min(b, x)); };

  function setState(q) { state = q; stateT = 0; document.body.className = q === 'menu' ? '' : 'playing'; buttons(); }
  function buttons() {
    $('next').hidden = !(state === 'museum' && stateT > (fresh >= 0 ? 1.8 : 0.2) || state === 'win' && stateT > 1.8);
    $('museum').hidden = state !== 'play' || !!fin;
    $('next').classList.toggle('side', state === 'museum'); // лежачи кнопка не затуляє кімнат
  }

  // --- екран: підземелля займає весь екран, зайве місце — небо ---
  function resize() {
    const w = window.innerWidth, h = window.innerHeight, dpr = Math.min(window.devicePixelRatio || 1, 2), old = scr;
    scr = { w: w, h: h, dpr: dpr };
    if (old && old.w === w && old.h === h && old.dpr === dpr) return;
    [canvas, back, soil, rimC, over, stone].forEach(function (c) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); });
    if (!s) { if (state === 'museum') paintBack(); return; }
    // Телефон повернули: якщо вже копали, лишаємо той самий план, лише менший; новий буде з наступного завдання.
    const size = core.size(w / h);
    if (size.tall !== m.tall && !fin && !s.moved && s.phase !== 'full' && s.phase !== 'out') startTask(taskNo); else { fit(); paintAll(); }
  }
  function fit() {
    const u = Math.min(scr.w / m.w, scr.h / m.h);
    view = { u: u, x: (scr.w - m.w * u) / 2, y: scr.h - m.h * u };
  }
  const toWorld = function (e) { return [(e.clientX - view.x) / view.u, (e.clientY - view.y) / view.u]; };
  const put = function (g) { const k = view.u / M * scr.dpr; g.setTransform(k, 0, 0, k, view.x * scr.dpr, view.y * scr.dpr); };
  const L = function () { return -view.x / view.u * M - 5; }, W = function () { return scr.w / view.u * M + 10; }; // ліва межа й ширина екрана в малюнку

  function paintBack() {
    const g = back.getContext('2d'), rng = core.rngOf((lv ? lv.n : 5) + 300);
    art.use(g); g.setTransform(scr.dpr, 0, 0, scr.dpr, 0, 0);
    const land = s ? view.y + m.sky * view.u : scr.h * 0.26;
    const sky = g.createLinearGradient(0, 0, 0, land);
    sky.addColorStop(0, theme.sky[0]); sky.addColorStop(1, theme.sky[1]);
    g.fillStyle = sky; g.fillRect(0, 0, scr.w, scr.h);
    if (theme.dark) for (let i = 0; i < 40; i++) art.dot(rng() * scr.w, rng() * land, 0.8 + rng() * 1.3, 'rgba(255,255,255,' + (0.4 + rng() * 0.6) + ')');
    g.fillStyle = theme.hill; g.beginPath(); g.moveTo(0, land + 9);
    for (let x = 0; x <= scr.w + 20; x += 12) g.lineTo(x, land - 20 - Math.sin(x * 0.02 + 1) * 9 - Math.sin(x * 0.007) * 9);
    g.lineTo(scr.w + 20, land + 9); g.fill();
    const cave = g.createLinearGradient(0, land, 0, scr.h);
    cave.addColorStop(0, theme.cave[0]); cave.addColorStop(1, theme.cave[1]);
    g.fillStyle = cave; g.fillRect(0, land, scr.w, scr.h);
    art.use(ctx);
  }
  // Ґрунт: шари, камінці, корінці. Схованки одразу вирізані.
  function paintSoil() {
    const g = soil.getContext('2d'), h = rimC.getContext('2d'), o = over.getContext('2d'), top = m.sky * M, low = (m.deep + 0.12) * M, l = L(), w = W(), rng = core.rngOf(lv.n * 9 + taskNo + 40);
    [h, g, o].forEach(function (c) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, canvas.width, canvas.height); });
    put(g); put(h); art.use(g);
    h.fillStyle = theme.rim; h.fillRect(l, top, w, low - top);
    const f = g.createLinearGradient(0, top, 0, low);
    f.addColorStop(0, theme.soil[0]); f.addColorStop(1, theme.soil[1]);
    g.fillStyle = f; g.fillRect(l, top, w, low - top);
    for (let q = 0; q < 4; q++) { // хвилясті шари
      const y0 = top + (low - top) * (0.2 + q * 0.21), a = rng() * 6;
      g.fillStyle = q % 2 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.07)'; g.beginPath(); g.moveTo(l, y0);
      for (let x = 0; x <= w; x += 20) g.lineTo(l + x, y0 + Math.sin(x * 0.012 + a) * 14);
      for (let x = w; x >= 0; x -= 20) g.lineTo(l + x, y0 + 38 + Math.sin(x * 0.015 + a) * 12);
      g.fill();
    }
    for (let i = 0; i < w * (low - top) / 5200; i++) art.dot(l + rng() * w, top + 18 + rng() * (low - top - 26), 2 + rng() * 5, i % 3 ? 'rgba(0,0,0,.12)' : 'rgba(255,255,255,.16)');
    cut(h, 6); cut(g, 0);
    o.drawImage(rimC, 0, 0); o.drawImage(soil, 0, 0);
    art.use(ctx);
  }
  function hole(g, p, less) {
    const x = (p.x - p.w / 2) * M + less, y = (p.y - p.h / 2) * M + less, w = p.w * M - less * 2, h = p.h * M - less * 2, r = 0.45 * M;
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fill();
  }
  function cut(g, less) { g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; m.pockets.forEach(function (p) { hole(g, p, less); }); g.globalCompositeOperation = 'source-over'; }
  let strokes = []; // усе прокопане: після зміни розміру екрана малюємо ходи наново
  function carved(x0, y0, x1, y1, r) { strokes.push([x0, y0, x1, y1, r]); drawCut(x0, y0, x1, y1, r); }
  function drawCut(x0, y0, x1, y1, r) {
    [[soil, r * 2], [rimC, r * 2 - 0.22]].forEach(function (q) {
      const g = q[0].getContext('2d');
      put(g); g.globalCompositeOperation = 'destination-out'; g.lineCap = 'round'; g.lineWidth = q[1] * M; g.strokeStyle = '#000';
      g.beginPath(); g.moveTo(x0 * M, y0 * M); g.lineTo(x1 * M + 0.01, y1 * M); g.stroke(); g.globalCompositeOperation = 'source-over';
    });
  }
  // Скеля з отворами й гаражі під нею.
  function paintStone() {
    const g = stone.getContext('2d'), l = L(), w = W(), d = m.deep * M;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height); put(g);
    const up = function (x) { return core.ridge(m, x); };
    const f = g.createLinearGradient(0, d - 60, 0, d + 20);
    f.addColorStop(0, theme.rock); f.addColorStop(1, '#4a525c');
    g.fillStyle = f; g.beginPath(); g.moveTo(l, d + 17.5);
    for (let x = l; x <= l + w; x += 6) g.lineTo(x, d - up(x / M) * M);
    g.lineTo(l + w, d + 17.5); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 4; g.beginPath();
    for (let x = l; x <= l + w; x += 6) { if (x === l) g.moveTo(x, d - up(x / M) * M + 2); else g.lineTo(x, d - up(x / M) * M + 2); } g.stroke();
    g.globalCompositeOperation = 'destination-out';
    m.holes.forEach(function (h) { if (!h.shut) g.fillRect((h.x - h.w / 2) * M, d - 6, h.w * M, 40); });
    g.globalCompositeOperation = 'source-over';
    art.use(g);
    m.holes.forEach(function (h) { const a = (h.x - h.w / 2) * M, b = (h.x + h.w / 2) * M; if (h.shut) { for (let i = 0; i < 6; i++) art.box(a + i * (b - a) / 6, d - 2, (b - a) / 6 - 1, 19, 2, i % 2 ? '#ffca28' : '#37474f'); } else { art.box(a - 7, d - 4, 7, 22, 2, '#ffca28'); art.box(b, d - 4, 7, 22, 2, '#ffca28'); } });
    art.use(ctx);
  }
  function paintAll() { paintBack(); paintSoil(); strokes.forEach(function (q) { drawCut.apply(null, q); }); paintStone(); }

  function spark(x, y, n, colors, power, r) {
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = (1.2 + Math.random() * 4.4) * (power || 1); bits.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5, life: 0.4 + Math.random() * 0.6, c: colors[i % colors.length], r: (r || 4) + Math.random() * 4 }); }
    if (bits.length > 260) bits.splice(0, bits.length - 260);
  }
  // Кажемо лише те, що начитано.
  function say(parts, queue) {
    const V = root.voiceData, list = [].concat(parts), have = V ? list.filter(function (k) { return V[k]; }) : list;
    if (have.length) audio.speak(have, queue);
  }
  // Перша фраза, яку вже начитано; остання — запасна, вона є завжди.
  function pick() { const V = root.voiceData || {}, a = Array.from(arguments); return a.filter(function (k) { return V[k]; })[0] || a[a.length - 1]; }
  const wordKey = function (w) { return w[0] + w.slice(1).toLowerCase() + '!'; };
  const learned = function (kind, id) { if (fin) return; if (helped) helps++; if (root.stats && !helped) root.stats.answer(kind, id, !wrongs); };

  // --- рівень ---
  function openLevel(n) {
    if (updateReady) { location.reload(); return; }
    lv = core.makeLevel(n, progress.ease);
    theme = THEMES[lv.theme];
    helps = 0; won = 0; fresh = -1; fin = null; lv.misses = 0;
    audio.playMusic(['mountains', 'rails', 'city', 'sea'][n % 4]);
    startTask(0);
    audio.sfx('honk');
    say(pick('Копай тунель!', 'Поїхали!'));
    setState('play');
  }
  // Мешканці землі: на гру не впливають, лише відгукуються, коли поруч копають.
  let folk = [], mole = null, folkSound = 0;
  function stir(x, y) {
    folk.forEach(function (z) {
      if (z.k > 0 || t - (z.at || -9) < 2.5 || Math.hypot(z.x - x, z.y - y) > 1.5 || s.soilAt(z.x, z.y) < 0.05) return;
      z.k = 1; z.at = t;
      if (t - folkSound > 1.2 && !audio.isSpeaking()) { folkSound = t; audio.sfx(z.kind === 'worm' ? 'pop' : 'tick'); }
      if (!fin && (!mole || t - mole.at > 9)) mole = { x: z.x, at: t };
    });
  }
  function build(q, seed) {
    m = core.makeMap(q, core.size(scr.w / scr.h), seed, fin ? fin.q.hard : lv.hard);
    strokes = []; trouble = 0; told = false;
    s = sim.create(q, m); s.onCarve = carved;
    for (let i = 0; i < 70 && q.type !== 'find'; i++) { s.step(1 / 60); if (s.phase !== 'in') break; if (i < 40) s.trucks.forEach(function (z) { z.dx = -m.w - 3; z.state = 'in'; }); s.phaseT = 0; } // кульки вляглися ще до показу
    bits = []; floats = []; finger = null; auto = null; helped = asked = false; wrongs = 0; healing = false;
    folk = core.critters(m, q.type, seed); mole = null;
    fit(); paintAll();
  }
  function startTask(i) { taskNo = i; build(lv.tasks[i], lv.n * 10 + i); }
  const task = function () { return fin ? fin.q : lv.tasks[taskNo]; };
  function ask(queue) {
    const q = task();
    if (fin) say({ gift: pick('Закоти подарунки у вантажівку!', 'Подарунок!'), feed: 'Нагодуй звірят!', grow: pick('Полий насінинку!', 'Ого, що там усередині?'), drive: pick('Збери всі деталі!', 'Збудуй!') }[q.type] || (q.stones ? pick('Розбий камінці!', 'Ого, що там усередині?') : 'Ого, що там усередині?'), queue);
    else if (q.type === 'word') say([wordKey(q.word), 'Якої літери бракує?'], queue);
    else if (q.type === 'collect') say([pick('Набери рівно стільки кульок!', 'Навантаж рівно стільки!'), q.need + '!'], queue);
    else if (q.type === 'order') say(q.word ? [wordKey(q.word), 'Склади слово!'] : q.back ? 'Від більшого до меншого!' : 'Від меншого до більшого!', queue);
    else if (q.type === 'garden') say('Полий квіти!', queue);
    else if (q.type === 'sort') say('Яка перша літера?', queue);
    else if (q.next) say('Яка цифра йде далі?', queue);
    else { const V = root.voiceData; say(!q.say || V && q.say.some(function (k) { return !V[k]; }) ? 'Порахуй...' : ['Скільки буде'].concat(q.say), queue); } // питання звучить цілим або ніяк
  }
  const cheer = function () { return PRAISE[(lv.n * 3 + taskNo + s.misses) % 8]; };

  function onEvent(e) {
    const q = task();
    if (e.type === 'go') { if (!fin) ask(taskNo === 0); }
    else if (e.type === 'dig' || e.type === 'drill') {
      stir(e.x, e.y);
      if (t - digSound > 0.09) { digSound = t; audio.sfx(e.type === 'dig' ? 'dig' : 'chug'); spark(e.x, e.y, 3, [theme.soil[0], theme.soil[1], theme.rim], 0.7); }
    } else if (e.type === 'rock') { audio.sfx('clank'); spark(e.rock.x, e.rock.y, 8, GOLD); }
    else if (e.type === 'crack') { audio.sfx('crash'); spark(e.rock.x, e.rock.y, 26, ['#8d99a6', '#cfd8dc', '#5b6772'], 1.3); shake = 0.3; }
    else if (e.type === 'in' && fin) { audio.sfx('gift'); audio.star(e.count); say(e.count + '!'); spark(e.truck.x, m.deep + 0.6, 24, PARTY); }
    else if (e.type === 'in') { audio.sfx('tick'); if (q.type === 'collect') { if (e.count <= q.need) { if (e.count === q.need || !audio.isSpeaking()) say(e.count + '!'); floats.push({ x: e.truck.x, y: m.deep - 0.4, text: String(e.count), t: 0 }); } } else if (e.count === 1) { audio.sfx('ding'); if (!fin) say(q.type === 'sum' ? q.answer + '!' : e.truck.label); } }
    else if (e.type === 'wrong') { trouble += 0.5; wrongs++; lv.misses++; finger = auto = null; audio.sfx('wrong'); healing = true; say(q.type === 'collect' ? 'Подумай ще!' : ['Ой, спробуй ще!', 'Подумай ще!', 'Майже! Спробуй ще раз!'][lv.misses % 3]); }
    else if (e.type === 'over') { trouble += 0.5; wrongs++; lv.misses++; finger = auto = null; audio.sfx('wrong'); healing = true; say('Забагато!'); }
    else if (e.type === 'again') { ask(true); asked = false; }
    else if (e.type === 'rescue') { trouble++; finger = auto = null; told = trouble >= 1.5; say(told ? 'Я допоможу!' : 'Спробуємо ще раз!'); }
    else if (e.type === 'mend') { healing = true; finger = auto = null; audio.sfx('place'); }
    else if (e.type === 'sorted') { audio.sfx('gift'); const p = m.pockets.filter(function (z) { return z.key === e.truck.label; })[0]; say([cheer(), wordKey(p.word)]); spark(e.truck.x, m.deep + 0.6, 24, PARTY); rejoice(e.truck); learned('letter', e.truck.label); }
    else if (e.type === 'shut') { paintStone(); if (!e.truck.joy) audio.sfx('honk'); }
    else if (e.type === 'drop' && q.type === 'feed') { audio.sfx('tick'); spark(e.pot.x, m.deep + 0.5, 5, GOLD, 0.7); }
    else if (e.type === 'drop') { if (Math.random() < 0.6) audio.sfx('drip'); spark(e.pot.x, m.deep + 0.7, 2, WATER, 0.6); }
    else if (e.type === 'bloom') { audio.sfx('gift'); say(e.n + '!'); spark(e.pot.x, m.deep + 0.6, 26, PARTY); paintStone(); }
    else if (e.type === 'mark') { audio.sfx('ding'); say(fin ? s.next + '!' : q.word ? e.gem.label : e.gem.label + '!'); spark(e.gem.x, e.gem.y, 10, GOLD); learned(q.word ? 'letter' : 'number', e.gem.label); wrongs = 0; helped = false; }
    else if (e.type === 'gem') { audio.star(Math.min(6, e.n)); spark(e.gem.x, e.gem.y, 18, GOLD); shake = 0.12; }
    else if (e.type === 'notyet') { wrongs++; lv.misses++; audio.sfx('boing'); say(q.word ? 'Подумай ще!' : 'Що далі?'); }
    else if (e.type === 'pop') { if (Math.random() < 0.4) audio.sfx('pop'); spark(e.ball.x, e.ball.y, 4, q.needs && !q.show ? WATER : PARTY, 0.7); }
    else if (e.type === 'good') {
      finger = auto = null;
      audio.sfx('gift'); shake = 0.15;
      const said = q.type === 'word' ? [wordKey(q.word)] : q.type === 'order' && q.word ? [wordKey(q.word)] : [];
      if (q.type === 'sort') { const z = m.pockets.filter(function (p) { return s.trucks.some(function (x) { return x.state === 'ok' && x.label === p.key; }); })[0]; if (z) said.push(wordKey(z.word)); }
      say([cheer()].concat(said));
      if (q.type === 'order' && q.word && root.stats) root.stats.word(q.word);
      if (q.type === 'word') { learned('letter', q.answer); if (root.stats) root.stats.word(q.word); }
      else if (q.type === 'sum') learned('math', q.full); else if (q.type === 'collect') learned('math', '= ' + q.need);
      else if (q.type === 'sort') { const z = s.trucks.filter(function (x) { return x.state === 'ok'; })[0]; if (z) learned('letter', z.label); }
      s.trucks.forEach(function (z) { if (z.count && !z.joy) { spark(z.x, m.deep + 0.6, 24, PARTY, 1.3); rejoice(z); } });
    } else if (e.type === 'leave') { audio.sfx(s.trucks.length ? 'chug' : 'ding'); if (s.trucks.length) say('Поїхали!', true); }
    else if (e.type === 'find') { audio.sfx('gift'); audio.star(e.n); say(e.n + '!'); spark(e.find.x, e.find.y, 24, GOLD, 1.2); if (e.n === s.finds.length) { fin.end = 0.001; finger = auto = null; } }
    else if (e.type === 'done') { if (fin) win(); else if (taskNo < lv.tasks.length - 1) startTask(taskNo + 1); else startFinale(); }
  }
  // Завдання на фініші: у кожної місії своє (core.finale), а нагорода — скарб для музею.
  function startFinale() {
    fin = { end: 0, q: core.finale(lv) };
    build(fin.q, lv.n * 10 + 7);
    buttons();
    if (fin.q.type !== 'find') return;
    // Дві знахідки обабіч печери, одна над нею.
    const rng = core.rngOf(lv.n + 77), y0 = m.sky + 1.2, side = (m.w / 2 - 2.2) / 2, spots = [0, 1, 2].map(function (i) { return { x: i === 1 ? m.w / 2 + (rng() - 0.5) * 2 : i ? m.w - Math.max(1.1, side * (0.7 + rng() * 0.6)) : Math.max(1.1, side * (0.7 + rng() * 0.6)), y: y0 + rng() * ((i === 1 ? m.deep - 3.5 : m.deep - 1.3) - y0) }; });
    s.startFind(spots);
    folk = core.critters(m, 'find', lv.n, spots);
    ask();
  }
  function win() {
    core.merge(progress, read(KEY));
    const stars = lv.misses < 1 ? 3 : lv.misses < 4 ? 2 : 1;
    fresh = lv.n >= progress.level ? lv.n : -1;
    if (fresh >= 0) core.adapt(progress, stars, helps);
    progress.level = Math.max(progress.level, lv.n + 1);
    progress.stars[lv.n] = Math.max(progress.stars[lv.n] || 0, stars);
    write(KEY, JSON.stringify(progress));
    if (root.stats) root.stats.level(lv.car.name);
    won = stars;
    audio.sfx('win');
    say(['Сюрприз!', ['Це було чудово!', 'Ти справжній герой!', 'Справжній майстер!'][lv.n % 3]]);
    setState('win');
  }
  function openMuseum() {
    if (updateReady) { location.reload(); return; }
    s = null; m = null; lv = null; fin = null; finger = auto = null; bits = []; floats = [];
    theme = THEMES.earth; view = null; paintBack();
    scroll = Math.max(0, progress.level - (fresh >= 0 ? 1 : 0)); dragged = false;
    audio.playMusic('city');
    setState('museum');
    if (fresh >= 0) { audio.sfx('gift'); say('Краса!'); }
  }

  // --- палець ---
  function down(e) {
    audio.wake(); e.preventDefault();
    if (state === 'museum') { drag = { x: e.clientX, s: scroll, id: e.pointerId, far: 0 }; return; }
    if (state === 'win') { spark(Math.random() * m.w, m.h * 0.3, 26, PARTY, 1.4); audio.star(1 + Math.floor(Math.random() * 6)); return; }
    if (state !== 'play' || finger || !s) return;
    const p = toWorld(e);
    stir(p[0], p[1]);
    if (trouble >= 1.5 && s.phase === 'play') { spark(p[0], p[1], 6, GOLD); return; } // хід уже копається сам
    auto = null;
    if (p[1] < m.sky - 0.2) { ask(); return; } // дотик по дошці — питання ще раз
    m.rocks.forEach(function (r) { r.touch = false; }); // кожен дотик — новий удар
    finger = { id: e.pointerId, x: p[0], y: p[1] };
    s.dig(p[0], p[1], p[0], p[1]);
  }
  function move(e) {
    if (drag && e.pointerId === drag.id) { drag.far = Math.max(drag.far, Math.abs(e.clientX - drag.x)); if (drag.far < 12) return; dragged = true; scroll = clamp(drag.s - (e.clientX - drag.x) / roomW(), -0.3, progress.level + 1.3); return; }
    if (!finger || e.pointerId !== finger.id || !s) return;
    (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]).forEach(function (q) {
      if (!finger) return;
      const p = toWorld(q);
      if (Math.hypot(p[0] - finger.x, p[1] - finger.y) < 0.06) return;
      s.dig(finger.x, finger.y, p[0], p[1]);
      finger.x = p[0]; finger.y = p[1];
    });
  }
  function up(e) {
    if (drag && e.pointerId === drag.id) { const d = drag; drag = null; if (d.far < 12 && e.type === 'pointerup') tapMuseum(e); return; }
    if (finger && e.pointerId === finger.id) finger = null;
  }

  // --- час ---
  function update(dt) {
    t += dt; stateT += dt; spin += dt;
    bits.forEach(function (b) { b.life -= dt; b.vy += 10 * dt; b.x += b.vx * dt; b.y += b.vy * dt; });
    bits = bits.filter(function (b) { return b.life > 0; });
    floats.forEach(function (f) { f.t += dt; }); floats = floats.filter(function (f) { return f.t < 1; });
    shake = Math.max(0, shake - dt);
    folk.forEach(function (z) { if (z.k > 0) z.k -= dt / (z.kind === 'worm' ? 1.8 : 0.9); });
    if (state === 'museum' || state === 'win') buttons();
    if (state === 'museum' && fresh >= 0 && !drag && !dragged && stateT > 1.6) scroll += (progress.level - scroll) * Math.min(1, dt * 3);
    if (!s) return;
    const evs = s.step(dt);
    for (let i = 0; i < evs.length; i++) { onEvent(evs[i]); if (!s) return; }
    if (healing && s.phase === 'play') { healing = false; strokes = []; paintSoil(); paintStone(); }
    if (state === 'win') { if (stateT < 4 && Math.floor(stateT * 3) !== Math.floor((stateT - dt) * 3)) spark(m.w * (0.2 + Math.random() * 0.6), m.h * (0.2 + Math.random() * 0.3), 18, PARTY, 1.3); return; }
    if (fin && fin.end && state === 'play') { if ((fin.end += dt) > 1.5) win(); return; }
    if (state !== 'play' || finger || s.phase !== 'play' && s.phase !== 'find') return;
    if (audio.isSpeaking() && !auto && !trouble) s.idle = Math.min(s.idle, 0.5); // думати починаємо, коли завдання дослухано
    if (auto) { // земля копається сама там, де щойно вела рука
      const p = auto.path[auto.i], dx = p[0] - auto.x, dy = p[1] - auto.y, l = Math.hypot(dx, dy), st = dt * 5, x = l < st ? p[0] : auto.x + dx / l * st, y = l < st ? p[1] : auto.y + dy / l * st;
      s.dig(auto.x, auto.y, x, y); auto.x = x; auto.y = y;
      if (l < st && ++auto.i >= auto.path.length) auto = null;
      return;
    }
    if (!asked && s.idle > 7) { asked = true; ask(); }
    if (s.idle > (trouble >= 1.5 && s.phase === 'play' ? 1.6 : 20)) { const a = s.answer(); if (a) { helped = true; if (!told) say('Я допоможу!'); told = trouble >= 1.5; auto = { path: a, i: 1, x: a[0][0], y: a[0][1] }; } }
  }

  // --- малювання ---
  function drawBoard() {
    const q = task();
    if (state === 'win' || q.type === 'find') return;
    const y = (m.sky / 2 + 0.02) * M - (m.tall ? 8 : 4), h = m.tall ? 78 : 66, left = L() + 14, room = Math.min(W() - 24 - 128 / view.u * M, 420), ok = s.phase === 'full' || s.phase === 'out';
    const cells = function (list, pic) { // клітинки: порожня чекає, наступна блимає
      const n = list.length, a = Math.min(50, (room - (pic ? 84 : 26)) / n), w = n * a + (pic ? 84 : 26), x = left + w / 2;
      art.board(x, y, w, h);
      if (pic) art.pic(pic, left + 38, y + 3, h * 0.66);
      list.forEach(function (v, i) {
        const cx = left + (pic ? 74 : 13) + (i + 0.5) * a, now = v.now && !ok;
        art.box(cx - a / 2 + 2, y - a / 2 + 2, a - 4, a - 4, 8, v.on ? (v.hot ? '#c8f7c5' : '#eef3f8') : '#fff8e1', now ? '#fb8c00' : v.on ? '#cfd8dc' : '#e0c890', now ? 3 + Math.sin(t * 5) : 2);
        art.text(v.on ? v.s : now ? '?' : '', cx, y + 2, a * (v.s.length > 1 ? 0.55 : 0.74), v.on ? '#1d3557' : '#fb8c00');
      });
    };
    const plain = function (str, color, pic) {
      const size = Math.min(46, 46 * (room - 40 - (pic ? 50 : 0)) / Math.max(1, art.width(str, 46))), w = art.width(str, size) + 40 + (pic ? 50 : 0), x = left + w / 2;
      art.board(x, y, w, h); if (pic) art.pic(pic, left + 42, y + 2, 40);
      art.text(str, x + (pic ? 25 : 0), y + 3, size, color);
    };
    if (fin) { if (q.type !== 'grow') { const n = q.type === 'gift' ? s.trucks[0].count : q.type === 'feed' ? s.pots.filter(function (p) { return p.got >= p.need; }).length : m.gems.filter(function (g) { return g.got; }).length; plain(Math.min(n, 3) + ' з 3', '#1d3557', q.type === 'feed' ? lv.find[1] : q.show); } else plain(Math.floor(s.pots[0].got / 2) + ' з ' + s.pots[0].need / 2, '#1d3557', '💧'); }
    else if (q.type === 'word') cells(q.word.split('').map(function (l, i) { return { s: l, on: i !== q.at || ok, now: i === q.at, hot: i === q.at }; }), q.pic);
    else if (q.type === 'order') cells(q.items.map(function (l, i) { return { s: l, on: i < s.next, now: i === s.next, hot: true }; }), q.pic);
    else if (q.type === 'sum') plain(ok ? q.full : q.kind === 'gap' || q.next ? q.text : q.text + ' = ?', ok ? '#2e9b3c' : '#1d3557');
    else if (q.type === 'collect') {
      const p = s.parts.map(function (i) { return q.pockets[i]; }), sum = p.reduce(function (a, b) { return a + b; }, 0), done = sum === q.need && p.length > 1;
      plain(p.concat(done || sum > q.need ? [] : Array(Math.max(1, q.count - p.length)).fill('?')).join(' + ') + ' = ' + (sum > q.need ? sum : q.need), ok || done ? '#2e9b3c' : sum > q.need ? '#d32f2f' : '#1d3557');
    } else if (q.type === 'garden') { const n = s.pots.filter(function (p) { return p.got >= p.need; }).length; plain(n + ' з ' + s.pots.length, '#1d3557', '💧'); }
    else if (q.type === 'sort') { const now = s.trucks.filter(function (z) { return z.state === 'wait'; }); const z = m.pockets.filter(function (p) { return now.some(function (k) { return k.label === p.key; }); }); plain((z.length ? z : m.pockets).map(function (p) { return p.pic; }).join(' ') + ' → ' + (ok ? '👍' : '?'), '#1d3557'); }
  }
  function drawBalls(test) {
    const q = task();
    s.balls.forEach(function (b) {
      if (b.mode === 'pop' || b.mode === 'rain' || !test(b)) return;
      const z = s.trucks[b.truck], x = (b.x + (z ? z.dx : 0)) * M, y = b.y * M - (z ? hopOf(z) : 0), r = b.r * M;
      if (q.show) { ctx.save(); ctx.translate(x, y); ctx.rotate(b.a); art.pic(q.show, 0, 0, r * 2.05); ctx.restore(); return; }
      if (q.needs) { art.dot(x, y, r * 1.45, 'rgba(79,195,247,.5)'); art.dot(x, y, r, '#29b6f6'); art.dot(x - 2.5, y - 3, r * 0.3, 'rgba(255,255,255,.85)'); return; }
      const p = m.pockets[b.pocket];
      art.ball(x, y, r + 0.5, p.pic ? core.COLORS[b.pocket] : q.type === 'collect' ? core.COLORS[(b.pocket + lv.n) % 6] : core.COLORS[b.id % 6], p.pic, b.a);
    });
  }
  function drawTruck(z, front) {
    if (z.dx > m.w + 6) return;
    const q = task(), look = [0, -0.9];
    ctx.save(); ctx.translate((z.x + z.dx) * M + (z.no ? Math.sin(t * 38) * 5 : 0), m.road * M - hopOf(z));
    if (!front) art.truckBack(carOf(z.i), z.w);
    else art.truckFront(carOf(z.i), z.w, z.label, { spin: z.dx * 2.6, look: z.no ? [Math.sin(t * 30), 0] : look, part: q.type === 'collect' ? z.count / q.need : q.type === 'sort' ? z.count / 5 : z.count / (q.goal || sim.NEED), sad: z.no > 0, happy: z.count > 0, t: t });
    ctx.restore();
  }
  // Головна машина рівня попереду, решта — із гаража: щоб було видно, що їх кілька різних.
  const DRIVERS = ['🐶', '🐱', '🐻', '🐰', '🦊', '🐵', '🐼', '🐯', '🐸'];
  const hopOf = function (z) { const k = z.joy ? s.t - z.joy : 9; return k < 0.7 ? Math.abs(Math.sin(k / 0.7 * Math.PI * 2)) * (k < 0.35 ? 20 : 10) : 0; };
  // Вантажівка повна: стрибок, гудок, фари, кілька кульок-іскор — і поїхала, нікого не затримує.
  function rejoice(z) {
    z.joy = s.t; audio.sfx('honk');
    for (let i = 0; i < 6; i++) bits.push({ x: z.x + (i - 2.5) * 0.3, y: m.road - 1.3, vx: (i - 2.5) * 0.9, vy: -6 - Math.random() * 2, life: 1, c: core.COLORS[i], r: 9 });
  }
  function carOf(i) { return core.CARS[(lv.n + i * 4) % core.CARS.length]; }
  function drawLand() {
    const l = L(), w = W(), y = m.sky * M, seed = core.rngOf(lv.n + 900);
    ctx.fillStyle = theme.grass; ctx.beginPath(); ctx.moveTo(l, y + 9);
    for (let x = 0; x <= w; x += 9) ctx.lineTo(l + x, y - 7 + (Math.round(x / 9) % 2 ? -6 : 3));
    for (let x = w; x >= 0; x -= 14) ctx.lineTo(l + x, y + 9 + Math.sin(x * 0.09) * 4);
    ctx.fill();
    for (let x = l + 40 + seed() * 60, i = Math.floor(seed() * 4); x < l + w - 20; x += 120 + seed() * 150, i += 1 + Math.floor(seed() * 2)) { const z = 26 + seed() * seed() * 44; if (x > boardEnd + 20 && !(fin && !s.drill && Math.abs(x - m.w * 0.84 * M) < 80)) art.pic(theme.decor[i % 4], x, y - z * 0.45 - 2, z); }
  }
  let boardEnd = 0;
  function hand(x, y) { ctx.font = '62px system-ui'; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillStyle = '#000'; ctx.fillText('👆', x - 24, y); }
  let hintPath = null, hintAt = 0;
  function hint() {
    if (state !== 'play' || finger || auto || s.phase !== 'play' && s.phase !== 'find') { hintPath = null; return; }
    // Перші рівні вчать руку, далі рука чекає: відповідь спершу шукає дитина.
    const first = taskNo === 0 && (lv.n < 6 && !s.moved || lv.n === 0) || fin && lv.n < 12 && !s.moved || lv.n < 6 && s.misses === 0 && s.moved && s.idle > 5 && (lv.type === 'garden' || lv.type === 'collect');
    if (s.idle < (trouble >= 1 && s.phase === 'play' ? 0.6 : first ? 1.2 : 11)) { hintPath = null; return; }
    if (!hintPath || t - hintAt > 4) { hintPath = s.answer(); hintAt = t; }
    if (!hintPath) return;
    if (!first) helped = true;
    let len = 0; const seg = [];
    for (let i = 1; i < hintPath.length; i++) { const d = Math.hypot(hintPath[i][0] - hintPath[i - 1][0], hintPath[i][1] - hintPath[i - 1][1]); seg.push(d); len += d; }
    ctx.setLineDash([2, 15]); ctx.globalAlpha = 0.8; art.line(hintPath.map(function (p) { return [p[0] * M, p[1] * M]; }), '#fff', 7); ctx.setLineDash([]); ctx.globalAlpha = 1;
    let go = Math.min(1, ((t - hintAt) % 4) / 2.8) * len, i = 0;
    while (i < seg.length - 1 && go > seg[i]) go -= seg[i++];
    const a = hintPath[i], b = hintPath[i + 1], k = Math.min(1, go / (seg[i] || 1));
    hand((a[0] + (b[0] - a[0]) * k) * M, (a[1] + (b[1] - a[1]) * k) * M);
  }
  // Ще сховані знахідки лежать під ґрунтом, знайдені летять нагору й на фініші складаються докупи.
  function drawFinds(got) {
    s.finds.forEach(function (z, i) {
      if (!z.got !== !got) return;
      const f = lv.find[0], x = z.x * M, y = z.y * M;
      if (!got) { art.dot(x, y, 40, 'rgba(255,214,0,.35)'); art.pic(f, x, y, 58); return; }
      const k = clamp((s.t - z.got) / 0.5, 0, 1), e = k * k * (3 - 2 * k), all = fin && fin.end ? clamp((fin.end - 0.6) / 0.7, 0, 1) : 0;
      const tx = (m.w / 2 + (i - 1) * 1.7 * (1 - all)) * M, ty = (m.sky - 0.9 + all * (m.deep - 1.4 - m.sky + 0.9)) * M;
      art.pic(f, x + (tx - x) * e, y + (ty - y) * e, 56 + 16 * Math.sin(k * Math.PI));
    });
  }
  function drawScene() {
    const q = task(), W0 = canvas.width, H0 = canvas.height, l = L(), w = W();
    const sheetOn = function (c, a) { ctx.save(); ctx.setTransform(1, 0, 0, 1, jx, jy); if (a !== undefined) ctx.globalAlpha = a; ctx.drawImage(c, 0, 0, W0, H0); ctx.restore(); };
    const jx = shake ? (Math.random() - 0.5) * shake * 22 : 0, jy = shake ? (Math.random() - 0.5) * shake * 22 : 0;
    // гараж: тепле світло й дорога
    ctx.fillStyle = '#5d4a3a'; ctx.fillRect(l, m.deep * M, w, m.h * M);
    m.holes.forEach(function (h) { const f = ctx.createRadialGradient(h.x * M, m.road * M - 40, 10, h.x * M, m.road * M - 40, 120); f.addColorStop(0, 'rgba(255,224,130,.5)'); f.addColorStop(1, 'rgba(255,224,130,0)'); ctx.fillStyle = f; ctx.fillRect(h.x * M - 130, m.deep * M, 260, 100); });
    ctx.fillStyle = '#4b5058'; ctx.fillRect(l, m.road * M - 5, w, (m.h - m.road) * M + 60); ctx.fillStyle = '#ffd93b'; for (let x = l; x < l + w; x += 56) ctx.fillRect(x, m.road * M + 6, 28, 4);
    s.trucks.forEach(function (z) { drawTruck(z, false); });
    drawBalls(function (b) { return b.truck >= 0; });
    s.trucks.forEach(function (z) { drawTruck(z, true); });
    const pots = function (grown) { if (s.pots) s.pots.forEach(function (p) { if (!p.grown === grown) return; ctx.save(); ctx.translate(p.x * M, m.road * M); if (q.type === 'feed') art.guest(p, t); else if (q.type === 'grow') art.bed(p); else art.pot(p, p.grown * (1 + 0.1 * Math.sin(p.grown * 3.14)), t); ctx.restore(); }); };
    pots(false);
    if (s.finds) { ctx.save(); ctx.translate(m.w / 2 * M + Math.min(0, s.t * 9 - 9) * M, m.road * M); art.truckBack(lv.car, 2.1); art.truckFront(lv.car, 2.1, '', { spin: s.t < 1 ? s.t * 20 : 0, look: [Math.sin(t), -0.9], part: 0, happy: s.found > 0, t: t }); ctx.restore(); drawFinds(false); }
    sheetOn(rimC); sheetOn(soil);
    if (healing && s.heal > 0) sheetOn(over, s.heal);
    folk.forEach(function (z) { if (s.soilAt(z.x, z.y) > 0.05) art.critter(z, t, Math.max(0, z.k || 0)); });
    sheetOn(stone);
    s.trucks.forEach(function (z) { if (!z.joy || z.dx > m.w + 6) return; const k = s.t - z.joy; ctx.save(); ctx.translate((z.x + z.dx) * M, m.road * M - hopOf(z)); art.joy(carOf(z.i), z.w, DRIVERS[(lv.n + z.i * 4) % DRIVERS.length], clamp(k * 5, 0, 1), k < 0.9 && k * 3 % 1 < 0.6, t); ctx.restore(); });
    pots(true); // квітка розцвітає поверх зачиненого отвору
    m.rocks.forEach(function (r) { if (!r.broken) art.rock(r, t); });
    if (q.type === 'drive') m.gems.forEach(function (g, i) { if (!g.got) art.buried(q.show, g.x * M, g.y * M, t + i * 0.7); });
    if (q.type === 'order') m.gems.forEach(function (g, i) { if (!g.got) art.gem(g, core.COLORS[(i + lv.n) % 6], t, false); });
    if (q.stones) s.finds.forEach(function (z, i) { if (!z.got) art.twinkle(z.x * M, z.y * M, 58, t + i); });
    if (fin && !s.drill) art.mole(m.w * 0.84 * M, m.sky * M, t, s.found || 0);
    if (s.finds && state !== 'win') { const c = m.pockets[0], n = s.finds.filter(function (z) { return z.got; }).length; art.den(lv.type, lv.find, c.x * M, (c.y + c.h / 2) * M, n, t, fin.end); }
    drawBalls(function (b) { return b.truck < 0; });
    drawLand();
    if (mole && !fin && t - mole.at < 2) { const k = t - mole.at; art.mole(clamp(mole.x * M, boardEnd + 45, m.w * M - 45), m.sky * M, t, 0, clamp(Math.min(k * 5, (2 - k) * 5), 0, 1)); }
    if (q.type === 'grow') art.giant(s.pots[0], m.road * M, (m.road - m.sky) * M, t, m.w * M);
    m.pockets.forEach(function (p) { const y = p.y - p.h / 2 - 0.28; if (p.pic) art.plate(p.x * M, y * M, '', p.pic); else if (p.label) art.plate(p.x * M, y * M, p.label); });
    drawBoard();
    if (s.drill) {
      if (s.drill.path.length > 1) { ctx.setLineDash([3, 14]); art.line([[s.drill.x * M, s.drill.y * M]].concat(s.drill.path.map(function (p) { return [p[0] * M, p[1] * M]; })), 'rgba(255,255,255,.55)', 5); ctx.setLineDash([]); }
      art.drill(lv.car, s.drill.x * M, s.drill.y * M, s.drill.a, s.drill.spin, t, s.drill.busy);
    }
    if (s.finds) { s.finds.forEach(function (z, i) { if (z.got || state === 'win') return; if (z.rock || s.soilAt(z.x, z.y) < 0) return; art.buried(lv.find[0], z.x * M, z.y * M, t + i * 0.7); }); }
    bits.forEach(function (b) { ctx.globalAlpha = Math.min(1, b.life * 2.5); art.dot(b.x * M, b.y * M, b.r, b.c); }); ctx.globalAlpha = 1;
    floats.forEach(function (f) { ctx.globalAlpha = 1 - f.t * f.t; art.text(f.text, f.x * M, (f.y - f.t * 1.2) * M, 56, '#fff', '#1d6fb8'); }); ctx.globalAlpha = 1;
    if (s.finds && state !== 'win') drawFinds(true);
    hint();
  }
  function drawWin() {
    const flat = scr.w > scr.h, cx = scr.w / 2, z = Math.min(scr.w, scr.h) / (flat ? 450 : 400), cy = scr.h * (flat ? 0.34 : 0.4), k = clamp(stateT / 0.5, 0, 1), p = k < 1 ? k * (1.25 - 0.25 * k) : 1 + Math.sin(stateT * 4) * 0.03;
    ctx.fillStyle = 'rgba(20,12,6,.45)'; ctx.fillRect(0, 0, scr.w, scr.h);
    ctx.save(); ctx.translate(cx, cy);
    ctx.save(); ctx.rotate(t * 0.3); for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); art.poly([[0, 0], [-22 * z, -190 * z * k], [22 * z, -190 * z * k]], 'rgba(255,224,130,.28)'); } ctx.restore();
    art.dot(0, 0, 100 * z * p, '#fff8e1'); art.pic(lv.find[1], 0, 6 * z, 130 * z * p);
    for (let i = 0; i < 3; i++) { const a = clamp((stateT - 0.5 - i * 0.25) * 4, 0, 1); art.star((i - 1) * 62 * z, 132 * z, 27 * z * (0.4 + 0.6 * a)); ctx.fillStyle = i < won && a ? '#ffd000' : 'rgba(255,255,255,.35)'; ctx.fill(); }
    ctx.restore();
  }

  // --- музей: підземні кімнати, у кожній — знайдений скарб ---
  const roomW = function () { return Math.min(scr.h * 0.62, scr.w * 0.62, 330); };
  function roomX(i) { return scr.w / 2 + (i - scroll) * roomW(); }
  function drawMuseum() {
    const w = roomW(), z = w / 300, land = scr.h * 0.26, top = land + (scr.h - land) * (scr.h > scr.w ? 0.24 : 0.12), h = Math.min(w * 0.98, (scr.h - top) * 0.72);
    const f = ctx.createLinearGradient(0, land, 0, scr.h); f.addColorStop(0, theme.soil[0]); f.addColorStop(1, theme.soil[1]);
    ctx.fillStyle = f; ctx.fillRect(0, land, scr.w, scr.h);
    ctx.fillStyle = theme.grass; ctx.fillRect(0, land - 6, scr.w, 16);
    for (let i = 0; i < 60; i++) { const x = ((i * 137.5 - scroll * w) % (scr.w + 40) + scr.w + 40) % (scr.w + 40) - 20; art.dot(x, land + 26 + (i * 71.3) % (scr.h - land - 26), 2 + i % 4, i % 3 ? 'rgba(0,0,0,.12)' : 'rgba(255,255,255,.15)'); }
    ctx.fillStyle = theme.cave[0]; ctx.fillRect(0, top + h - 62 * z, scr.w, 50 * z); // коридор
    const from = Math.max(0, Math.floor(scroll - scr.w / w / 2 - 1)), to = Math.min(progress.level + 2, Math.ceil(scroll + scr.w / w / 2 + 1));
    for (let i = from; i <= to; i++) {
      const x = roomX(i), a = w * 0.44, now = i === progress.level;
      art.box(x - a, top, a * 2, h, 40 * z, theme.rim); art.box(x - a + 7, top + 7, a * 2 - 14, h - 14, 34 * z, i > progress.level ? '#3a2616' : now ? '#7a4a22' : ['#5c6bc0', '#26a69a', '#ec407a', '#ffa726', '#66bb6a', '#ab47bc'][i % 6]);
      if (i < progress.level) {
        const hop = i === fresh ? Math.abs(Math.sin(t * 5)) * 16 * z : Math.sin(t * 2 + i) * 3 * z;
        art.poly([[x - 20 * z, top + 12], [x + 20 * z, top + 12], [x + 95 * z, top + h - 34 * z], [x - 95 * z, top + h - 34 * z]], 'rgba(255,255,255,.2)');
        art.box(x - 62 * z, top + h - 66 * z, 124 * z, 32 * z, 8 * z, '#fff8e1', '#c79a5b', 3);
        art.pic(core.findAt(i)[1], x, top + h - 118 * z - hop, 104 * z);
        const st = progress.stars[i] || 1;
        for (let q = 0; q < 3; q++) { art.star(x + (q - 1) * 30 * z, top + h - 50 * z, 13 * z); ctx.fillStyle = q < st ? '#ffb300' : 'rgba(0,0,0,.18)'; ctx.fill(); }
        art.text(String(i + 1), x - a + 34 * z, top + 36 * z, 26 * z, '#fff');
      } else if (now) { // тут чекає наступна машина
        const car = core.CARS[i % core.CARS.length], b = 1 + Math.sin(t * 5) * 0.03, k = z * 1.25 * b;
        ctx.save(); ctx.translate(x - 22 * z, top + h - 38 * z); ctx.scale(k, k); art.truckBack(car, 2.1); art.truckFront(car, 2.1, String(i + 1), { spin: 0, look: [0.3, 0], part: 0, t: t, happy: true }); ctx.restore();
        art.dot(x, top + 62 * z, 36 * z, 'rgba(255,255,255,.92)'); if (core.typeAt(i) === 'word') art.text('А', x, top + 64 * z, 46 * z, '#e53935'); else art.pic(ICON[core.typeAt(i)], x, top + 64 * z, 42 * z);
      } else art.text('?', x, top + h * 0.48, 80 * z, 'rgba(255,255,255,.35)');
    }
    const S = Math.min(1, scr.w / 390); let sum = 0; Object.keys(progress.stars).forEach(function (k) { sum += progress.stars[k]; });
    art.text('Мій музей', scr.w / 2, land * 0.42, Math.min(38, land * 0.42) * S, '#fff', '#1d6fb8');
    if (sum) art.text('⭐ ' + sum, scr.w / 2, land * 0.42 + Math.min(38, land * 0.42) * 0.95, Math.min(22, land * 0.24), '#fff', '#1d6fb8');
  }
  function tapMuseum(e) {
    const i = Math.round((e.clientX - scr.w / 2) / roomW() + scroll);
    if (i >= 0 && i <= progress.level && e.clientY > scr.h * 0.26 && Math.abs(e.clientX - roomX(i)) < roomW() * 0.44) openLevel(i); else audio.sfx('pop');
  }

  function draw() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (state === 'menu') return;
    ctx.drawImage(back, 0, 0, canvas.width, canvas.height);
    if (state !== 'museum' && s) {
      put(ctx);
      if (!s.finds) { const q = task(), n = q.word && q.type !== 'sort' ? q.word.length : 0; boardEnd = L() + (n ? n * 50 + 110 : 330); } else boardEnd = -1e9;
      drawScene();
    }
    ctx.setTransform(scr.dpr, 0, 0, scr.dpr, 0, 0);
    if (theme.snow && s) for (let i = 0; i < 24; i++) { const y = (i * 71.3 + t * (16 + i % 5 * 5)) % (view.y + m.sky * view.u); art.dot((i * 137.5 + Math.sin(t + i) * 12) % scr.w, y, 1.4 + i % 3 * 0.7, '#fff'); }
    if (state === 'museum') drawMuseum();
    if (state === 'win') { drawWin(); put(ctx); bits.forEach(function (b) { ctx.globalAlpha = Math.min(1, b.life * 2.5); art.dot(b.x * M, b.y * M, b.r, b.c); }); ctx.globalAlpha = 1; }
  }

  // --- запуск ---
  let last = 0;
  function frame(now) {
    window.requestAnimationFrame(frame); // першим: один збій кадру не зупиняє гру
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    if (scr.w !== window.innerWidth || scr.h !== window.innerHeight) resize(); // iPhone після повороту повідомляє розмір із запізненням
    if (!document.hidden && !(root.stats && root.stats.isOpen && root.stats.isOpen())) {
      // Повільний телефон: фізика йде рівними кроками, картинка — як устигає.
      if (state !== 'menu') { const n = dt > 0.025 ? 2 : 1; for (let i = 0; i < n; i++) update(dt / n); draw(); }
    }
  }
  function sound() { $('sound').textContent = audio.isMuted() ? '🔇' : '🔊'; }
  audio.setMuted(read(SOUND) === '0');
  sound();
  $('sound').addEventListener('click', function () { audio.init(); audio.setMuted(!audio.isMuted()); write(SOUND, audio.isMuted() ? '0' : '1'); sound(); });
  $('museum').addEventListener('click', function () { fresh = -1; openMuseum(); });
  $('next').addEventListener('click', function () { if (state === 'win') openMuseum(); else openLevel(progress.level); });
  $('play').addEventListener('click', function () { audio.init(); $('menu').hidden = true; if (progress.level) { fresh = -1; openMuseum(); } else openLevel(0); });
  $('level').textContent = progress.level ? 'рівень ' + (progress.level + 1) : '';
  canvas.addEventListener('pointerdown', function (e) { try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* штучна подія */ } down(e); });
  canvas.addEventListener('pointermove', move);
  ['pointerup', 'pointercancel'].forEach(function (n) { canvas.addEventListener(n, up); });
  // iPhone зараховує дотик лише тоді, коли палець відпустили: самого pointerdown замало, щоб повернути звук після дзвінка.
  ['pointerdown', 'pointerup', 'touchend'].forEach(function (n) { window.addEventListener(n, function () { audio.wake(); }, true); });
  ['touchstart', 'touchmove'].forEach(function (n) { canvas.addEventListener(n, function (e) { e.preventDefault(); }, { passive: false }); });
  ['gesturestart', 'contextmenu'].forEach(function (n) { document.addEventListener(n, function (e) { e.preventDefault(); }); });
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', function () {
    audio.setHidden(document.hidden);
    if (document.hidden) { finger = null; drag = null; } else if (state === 'play') ask(); // нагадуємо завдання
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
  window.requestAnimationFrame(frame);
  // Для перевірок: що зараз відбувається на екрані.
  root.main = { update: update, draw: draw, peek: function () { return { state: state, lv: lv, s: s, m: m, view: view, scr: scr, progress: progress, fin: fin, taskNo: taskNo }; } };
})(window.RG = window.RG || {});
